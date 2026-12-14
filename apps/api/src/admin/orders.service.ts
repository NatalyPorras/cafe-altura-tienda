import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { webOrigins } from "../common/web-origins.js";
import type { OrderStatus, Prisma } from "../generated/prisma/client.js";
import { MailService } from "../mail/mail.service.js";
import { orderShippedEmail } from "../mail/order-emails.js";
import { paymentKind } from "../checkout/payment-kind.js";
import { PrismaService } from "../prisma/prisma.service.js";
import {
  type ChangeStatusInput,
  FULFILMENT_STATUSES,
  type ListOrdersQuery,
  ORDER_STATUSES,
} from "./orders.schemas.js";

export const ORDERS_PAGE_SIZE = 20;

const isFulfilment = (status: OrderStatus) =>
  (FULFILMENT_STATUSES as readonly OrderStatus[]).includes(status);

@Injectable()
export class OrdersService {
  private readonly webUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.webUrl = webOrigins(config.get<string>("WEB_URL"))[0];
  }

  /** Pedidos del más nuevo al más antiguo, con cuántos hay en cada estado. */
  async list({ status, q, page }: ListOrdersQuery) {
    const search = q ? this.searchWhere(q) : {};
    const where: Prisma.OrderWhereInput = { ...search, status };

    const [orders, total, grouped] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * ORDERS_PAGE_SIZE,
        take: ORDERS_PAGE_SIZE,
        select: {
          id: true,
          number: true,
          customerName: true,
          customerEmail: true,
          district: true,
          city: true,
          totalCents: true,
          status: true,
          createdAt: true,
          paidAt: true,
          _count: { select: { items: true } },
          items: { select: { quantity: true } },
        },
      }),
      this.prisma.order.count({ where }),
      this.prisma.order.groupBy({
        by: ["status"],
        where: search,
        _count: { _all: true },
      }),
    ]);

    const counts = Object.fromEntries(
      ORDER_STATUSES.map((s) => [
        s,
        grouped.find((g) => g.status === s)?._count._all ?? 0,
      ]),
    ) as Record<OrderStatus, number>;

    return {
      items: orders.map(({ _count, items, ...order }) => ({
        ...order,
        units: items.reduce((sum, item) => sum + item.quantity, 0),
        lines: _count.items,
      })),
      total,
      page,
      pageSize: ORDERS_PAGE_SIZE,
      counts,
    };
  }

  /** Un número de pedido, o parte del nombre o del correo del cliente. */
  private searchWhere(q: string): Prisma.OrderWhereInput {
    const number = /^#?\d{1,9}$/.test(q) ? Number(q.replace("#", "")) : null;
    return {
      OR: [
        ...(number ? [{ number }] : []),
        { customerName: { contains: q, mode: "insensitive" } },
        { customerEmail: { contains: q, mode: "insensitive" } },
      ],
    };
  }

  async detail(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { id: "asc" },
          include: {
            variant: {
              select: {
                sku: true,
                product: { select: { id: true, slug: true } },
              },
            },
          },
        },
      },
    });
    if (!order) throw new NotFoundException("No encontramos ese pedido.");

    const { stripeSessionId, items, ...rest } = order;
    return {
      ...rest,
      payment: paymentKind(stripeSessionId),
      items: items.map(({ variant, ...item }) => ({
        ...item,
        sku: variant.sku,
        productId: variant.product.id,
        productSlug: variant.product.slug,
      })),
    };
  }

  /**
   * Avanza (o corrige) el estado de un pedido pagado. Los pedidos sin pagar
   * o cancelados los maneja Stripe. Al pasar a enviado, avisa al cliente.
   */
  async changeStatus(id: string, { status }: ChangeStatusInput) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException("No encontramos ese pedido.");
    if (!isFulfilment(order.status)) {
      throw new ConflictException(
        order.status === "PENDING"
          ? "Este pedido todavía no está pagado. Cambia solo cuando Stripe confirme el pago."
          : "Este pedido está cancelado: el pago no se completó.",
      );
    }
    if (order.status === status) return this.detail(id);

    // Solo si nadie lo cambió mientras tanto.
    const updated = await this.prisma.order.updateMany({
      where: { id, status: order.status },
      data: { status },
    });
    if (updated.count === 0) {
      throw new ConflictException(
        "Alguien más cambió este pedido. Recarga para ver su estado actual.",
      );
    }

    if (status === "SHIPPED") {
      this.mail.sendInBackground(orderShippedEmail(order, this.webUrl));
    }
    return this.detail(id);
  }
}
