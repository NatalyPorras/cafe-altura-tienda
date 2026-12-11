import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type Stripe from "stripe";
import { webOrigins } from "../common/web-origins.js";
import { Prisma } from "../generated/prisma/client.js";
import { MailService } from "../mail/mail.service.js";
import { orderPaidEmail } from "../mail/order-emails.js";
import { PrismaService } from "../prisma/prisma.service.js";

export type WebhookResult =
  "paid" | "already-paid" | "expired" | "duplicate" | "ignored";

/**
 * Procesa los avisos de Stripe. Stripe puede mandar el mismo evento más de
 * una vez, y en cualquier orden: cada evento se guarda (StripeEvent) y se
 * procesa una sola vez, y el pedido solo pasa de PENDING a PAID una vez,
 * así el stock nunca baja dos veces.
 */
@Injectable()
export class StripeWebhookService {
  private readonly logger = new Logger(StripeWebhookService.name);
  private readonly webUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.webUrl = webOrigins(config.get<string>("WEB_URL"))[0];
  }

  async handle(event: Stripe.Event): Promise<WebhookResult> {
    const seen = await this.prisma.stripeEvent.findUnique({
      where: { id: event.id },
    });
    if (seen) return "duplicate";

    let paidOrderId: string | undefined;
    let result: WebhookResult;
    try {
      result = await this.prisma.$transaction(async (tx) => {
        await tx.stripeEvent.create({
          data: { id: event.id, type: event.type },
        });

        switch (event.type) {
          case "checkout.session.completed":
          case "checkout.session.async_payment_succeeded": {
            const session = event.data.object;
            // Con pagos diferidos, "completed" llega antes que el dinero.
            if (session.payment_status === "unpaid") return "ignored";
            const orderId = await this.markPaid(tx, session);
            if (!orderId) return "already-paid";
            paidOrderId = orderId;
            return "paid";
          }
          case "checkout.session.expired": {
            const expired = await tx.order.updateMany({
              where: {
                stripeSessionId: event.data.object.id,
                status: "PENDING",
              },
              data: { status: "CANCELLED" },
            });
            return expired.count > 0 ? "expired" : "ignored";
          }
          default:
            return "ignored";
        }
      });
    } catch (error) {
      // Otro aviso con el mismo id ganó la carrera: ya está procesado.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return "duplicate";
      }
      throw error;
    }

    if (paidOrderId) await this.sendPaidEmail(paidOrderId);
    return result;
  }

  /** Marca el pedido como pagado y baja el stock; undefined si ya lo estaba. */
  private async markPaid(
    tx: Prisma.TransactionClient,
    session: Stripe.Checkout.Session,
  ) {
    const order = await tx.order.findUnique({
      where: { stripeSessionId: session.id },
      include: { items: { select: { variantId: true, quantity: true } } },
    });
    if (!order) {
      this.logger.warn(`Llegó el pago de una sesión sin pedido: ${session.id}`);
      return undefined;
    }

    // Solo una vez: si dos avisos llegan juntos, uno solo cambia el estado.
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: { in: ["PENDING", "CANCELLED"] } },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (updated.count === 0) return undefined;

    if (
      session.amount_total !== null &&
      session.amount_total !== order.totalCents
    ) {
      this.logger.warn(
        `El pedido ${order.number} cobró ${session.amount_total} y esperaba ${order.totalCents}.`,
      );
    }

    for (const item of order.items) {
      // Si otra compra se llevó las últimas unidades mientras se pagaba, el
      // stock queda en 0 (no negativo) y el panel lo muestra para reponer.
      const lowered = await tx.$executeRaw`
        UPDATE "Variant"
        SET "stock" = GREATEST("stock" - ${item.quantity}, 0), "updatedAt" = now()
        WHERE "id" = ${item.variantId} AND "stock" < ${item.quantity}`;
      if (lowered > 0) {
        this.logger.warn(
          `Pedido ${order.number}: se vendió más stock del que había (variante ${item.variantId}).`,
        );
        continue;
      }
      await tx.variant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    }
    return order.id;
  }

  private async sendPaidEmail(orderId: string) {
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: { orderBy: { id: "asc" } } },
    });
    this.mail.sendInBackground(orderPaidEmail(order, this.webUrl));
  }
}
