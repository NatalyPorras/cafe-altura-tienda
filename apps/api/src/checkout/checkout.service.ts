import {
  BadGatewayException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type Stripe from "stripe";
import { orderTotals } from "../common/pricing.js";
import { webOrigins } from "../common/web-origins.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { CheckoutInput } from "./checkout.schemas.js";
import { DemoPaymentService } from "./demo-payment.service.js";
import { paymentKind } from "./payment-kind.js";
import { StripeService } from "./stripe.service.js";

/** Stripe no acepta sesiones que venzan antes de 30 minutos. */
const SESSION_MINUTES = 30;

export interface UnavailableItem {
  variantId: string;
  /** Cuántas quedan: 0 si se agotó o ya no se vende. */
  available: number;
}

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);
  private readonly webUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
    private readonly demo: DemoPaymentService,
    config: ConfigService,
  ) {
    this.webUrl = webOrigins(config.get<string>("WEB_URL"))[0];
  }

  /** Qué pago está activo, para que la web explique lo que va a pasar. */
  mode(): "stripe" | "demo" | "off" {
    if (this.stripe.configured) return "stripe";
    return this.demo.enabled ? "demo" : "off";
  }

  /**
   * Crea el pedido (pendiente) y la sesión de pago. El precio sale de la
   * base de datos, nunca del navegador. El stock se revisa aquí, pero baja
   * recién cuando se confirma el pago.
   */
  async create({ customer, items }: CheckoutInput) {
    const demo = this.demo.enabled;
    if (!demo) this.stripe.assertConfigured();

    // El mismo producto dos veces en el carrito cuenta como una sola línea.
    const quantities = new Map<string, number>();
    for (const item of items) {
      quantities.set(
        item.variantId,
        (quantities.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    const variants = await this.prisma.variant.findMany({
      where: {
        id: { in: [...quantities.keys()] },
        active: true,
        product: { active: true },
      },
      include: { product: { select: { name: true } } },
    });
    const byId = new Map(variants.map((variant) => [variant.id, variant]));

    const unavailable: UnavailableItem[] = [];
    for (const [variantId, quantity] of quantities) {
      const variant = byId.get(variantId);
      if (!variant || variant.stock < quantity) {
        unavailable.push({ variantId, available: variant?.stock ?? 0 });
      }
    }
    if (unavailable.length > 0) {
      const one =
        unavailable.length === 1 && byId.get(unavailable[0].variantId);
      throw new ConflictException({
        message: one
          ? one.stock === 0
            ? `«${one.product.name} · ${one.name}» se agotó.`
            : `Solo quedan ${one.stock} de «${one.product.name} · ${one.name}».`
          : "Algunos productos de tu carrito ya no tienen stock suficiente.",
        unavailable,
      });
    }

    const lines = [...quantities].map(([variantId, quantity]) => {
      const variant = byId.get(variantId)!;
      return {
        variantId,
        quantity,
        productName: variant.product.name,
        variantName: variant.name,
        unitPriceCents: variant.priceCents,
      };
    });
    const totals = orderTotals(lines);

    const order = await this.prisma.order.create({
      data: {
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        address: customer.address,
        district: customer.district,
        city: customer.city,
        reference: customer.reference,
        ...totals,
        items: { create: lines },
      },
    });

    if (demo) {
      const sessionId = this.demo.newSessionId();
      await this.prisma.order.update({
        where: { id: order.id },
        data: { stripeSessionId: sessionId },
      });
      return {
        orderId: order.id,
        number: order.number,
        url: `${this.webUrl}/pago-demo/${order.id}?session_id=${sessionId}`,
      };
    }

    let session: Stripe.Checkout.Session;
    try {
      session = await this.stripe.createCheckoutSession(
        {
          mode: "payment",
          locale: "es",
          customer_email: customer.email,
          client_reference_id: order.id,
          metadata: { orderId: order.id, orderNumber: String(order.number) },
          line_items: lines.map((line) => ({
            quantity: line.quantity,
            price_data: {
              currency: "pen",
              unit_amount: line.unitPriceCents,
              product_data: {
                name: `${line.productName} · ${line.variantName}`,
              },
            },
          })),
          shipping_options: [
            {
              shipping_rate_data: {
                type: "fixed_amount",
                display_name:
                  totals.shippingCents === 0
                    ? "Envío gratis"
                    : "Envío a todo el Perú",
                fixed_amount: { amount: totals.shippingCents, currency: "pen" },
                delivery_estimate: {
                  minimum: { unit: "business_day", value: 1 },
                  maximum: { unit: "business_day", value: 3 },
                },
              },
            },
          ],
          expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
          success_url: `${this.webUrl}/pedido/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${this.webUrl}/carrito?pago=cancelado`,
        },
        // Si la petición se repite, Stripe devuelve la misma sesión.
        `checkout-${order.id}`,
      );
    } catch (error) {
      await this.prisma.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });
      if (error instanceof HttpException) throw error;
      this.logger.error(
        `Stripe no creó la sesión del pedido ${order.number}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new BadGatewayException(
        "No pudimos abrir el pago. Intenta de nuevo en un momento.",
      );
    }

    await this.prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });
    return { orderId: order.id, number: order.number, url: session.url };
  }

  /**
   * Lo que ve el cliente al volver del pago. Pide el id de la sesión de
   * pago además del pedido: solo quien pagó lo conoce.
   */
  async confirmation(orderId: string, sessionId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          orderBy: { id: "asc" },
          select: {
            productName: true,
            variantName: true,
            quantity: true,
            unitPriceCents: true,
          },
        },
      },
    });
    if (!order || order.stripeSessionId !== sessionId) {
      throw new NotFoundException("No encontramos ese pedido.");
    }
    return {
      number: order.number,
      status: order.status,
      payment: paymentKind(order.stripeSessionId),
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      address: order.address,
      district: order.district,
      city: order.city,
      reference: order.reference,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents,
      totalCents: order.totalCents,
      paidAt: order.paidAt,
      items: order.items,
    };
  }
}
