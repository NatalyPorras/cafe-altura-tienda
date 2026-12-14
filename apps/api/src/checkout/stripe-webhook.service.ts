import { Injectable } from "@nestjs/common";
import type Stripe from "stripe";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { OrderPaymentService } from "./order-payment.service.js";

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: OrderPaymentService,
  ) {}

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
            const orderId = await this.payments.markPaid(
              tx,
              session.id,
              session.amount_total,
            );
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

    if (paidOrderId) await this.payments.sendPaidEmail(paidOrderId);
    return result;
  }
}
