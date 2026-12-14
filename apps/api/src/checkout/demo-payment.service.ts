import { randomBytes } from "node:crypto";
import { Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../prisma/prisma.service.js";
import { OrderPaymentService } from "./order-payment.service.js";
import { DEMO_SESSION_PREFIX } from "./payment-kind.js";
import { StripeService } from "./stripe.service.js";

/**
 * Pago simulado para la demo publicada: recorre la compra completa sin una
 * cuenta de Stripe y sin pedir una tarjeta. Solo funciona con
 * DEMO_PAYMENTS=true y sin clave de Stripe: si hay clave, siempre cobra Stripe.
 */
@Injectable()
export class DemoPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stripe: StripeService,
    private readonly payments: OrderPaymentService,
    private readonly config: ConfigService,
  ) {}

  get enabled() {
    return (
      !this.stripe.configured &&
      this.config.get<string>("DEMO_PAYMENTS") === "true"
    );
  }

  /** Hace de id de sesión: solo quien hizo el pedido lo conoce. */
  newSessionId() {
    return `${DEMO_SESSION_PREFIX}${randomBytes(24).toString("base64url")}`;
  }

  /** Confirma el pago. Repetirlo no baja el stock ni manda el correo otra vez. */
  async pay(orderId: string, sessionId: string) {
    const order =
      this.enabled && sessionId.startsWith(DEMO_SESSION_PREFIX)
        ? await this.prisma.order.findFirst({
            where: { id: orderId, stripeSessionId: sessionId },
            select: { totalCents: true },
          })
        : null;
    if (!order) throw new NotFoundException("No encontramos ese pedido.");

    const paidId = await this.prisma.$transaction((tx) =>
      this.payments.markPaid(tx, sessionId, order.totalCents),
    );
    if (paidId) await this.payments.sendPaidEmail(paidId);
    return { paid: true };
  }
}
