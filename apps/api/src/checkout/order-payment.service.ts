import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { webOrigins } from "../common/web-origins.js";
import type { Prisma } from "../generated/prisma/client.js";
import { MailService } from "../mail/mail.service.js";
import { orderPaidEmail } from "../mail/order-emails.js";
import { PrismaService } from "../prisma/prisma.service.js";

/**
 * Lo que pasa cuando un pedido se paga, sin importar quién lo confirme: el
 * webhook de Stripe o el pago de demostración.
 */
@Injectable()
export class OrderPaymentService {
  private readonly logger = new Logger(OrderPaymentService.name);
  private readonly webUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.webUrl = webOrigins(config.get<string>("WEB_URL"))[0];
  }

  /**
   * Marca el pedido como pagado y baja el stock. Devuelve su id, o undefined
   * si ya estaba pagado o no existe.
   */
  async markPaid(
    tx: Prisma.TransactionClient,
    sessionId: string,
    amountTotal: number | null,
  ) {
    const order = await tx.order.findUnique({
      where: { stripeSessionId: sessionId },
      include: { items: { select: { variantId: true, quantity: true } } },
    });
    if (!order) {
      this.logger.warn(`Llegó el pago de una sesión sin pedido: ${sessionId}`);
      return undefined;
    }

    // Solo una vez: si dos avisos llegan juntos, uno solo cambia el estado.
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: { in: ["PENDING", "CANCELLED"] } },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (updated.count === 0) return undefined;

    if (amountTotal !== null && amountTotal !== order.totalCents) {
      this.logger.warn(
        `El pedido ${order.number} cobró ${amountTotal} y esperaba ${order.totalCents}.`,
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

  async sendPaidEmail(orderId: string) {
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: { orderBy: { id: "asc" } } },
    });
    this.mail.sendInBackground(orderPaidEmail(order, this.webUrl));
  }
}
