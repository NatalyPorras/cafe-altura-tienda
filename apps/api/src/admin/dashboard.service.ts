import { Injectable } from "@nestjs/common";
import { limaDay, limaDayStart, limaMonthStarts } from "../common/lima.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { FULFILMENT_STATUSES } from "./orders.schemas.js";
import { LOW_STOCK } from "./products.service.js";

/** Días que muestra el gráfico de ventas. */
const CHART_DAYS = 14;

const paid = { status: { in: [...FULFILMENT_STATUSES] } };

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(now = new Date()) {
    const months = limaMonthStarts(now);
    const today = limaDay(now);
    const chartStart = limaDayStart(
      limaDay(new Date(now.getTime() - (CHART_DAYS - 1) * 86_400_000)),
    );

    const [
      month,
      previousMonth,
      toPrepare,
      shipped,
      awaitingPayment,
      lowStock,
      recent,
      chartOrders,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { ...paid, paidAt: { gte: months.current } },
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      this.prisma.order.aggregate({
        where: {
          ...paid,
          paidAt: { gte: months.previous, lt: months.current },
        },
        _sum: { totalCents: true },
        _count: { _all: true },
      }),
      this.prisma.order.count({
        where: { status: { in: ["PAID", "PREPARING"] } },
      }),
      this.prisma.order.count({ where: { status: "SHIPPED" } }),
      this.prisma.order.count({ where: { status: "PENDING" } }),
      this.prisma.variant.findMany({
        where: {
          active: true,
          product: { active: true },
          stock: { lte: LOW_STOCK },
        },
        orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          product: { select: { id: true, name: true } },
        },
      }),
      this.prisma.order.findMany({
        where: paid,
        orderBy: { paidAt: "desc" },
        take: 6,
        select: {
          id: true,
          number: true,
          customerName: true,
          totalCents: true,
          status: true,
          paidAt: true,
        },
      }),
      this.prisma.order.findMany({
        where: { ...paid, paidAt: { gte: chartStart } },
        select: { paidAt: true, totalCents: true },
      }),
    ]);

    // Un día por barra, también los días sin ventas.
    const days = Array.from({ length: CHART_DAYS }, (_, i) =>
      limaDay(new Date(chartStart.getTime() + (i + 0.5) * 86_400_000)),
    );
    const byDay = new Map(
      days.map((day) => [day, { salesCents: 0, orders: 0 }]),
    );
    for (const order of chartOrders) {
      const entry = byDay.get(limaDay(order.paidAt!));
      if (!entry) continue;
      entry.salesCents += order.totalCents;
      entry.orders += 1;
    }

    const salesCents = month._sum.totalCents ?? 0;
    const orders = month._count._all;
    return {
      today,
      month: {
        salesCents,
        orders,
        averageCents: orders ? Math.round(salesCents / orders) : 0,
        previousSalesCents: previousMonth._sum.totalCents ?? 0,
        previousOrders: previousMonth._count._all,
      },
      toPrepare,
      shipped,
      awaitingPayment,
      lowStockThreshold: LOW_STOCK,
      lowStock: lowStock.map(({ product, ...variant }) => ({
        ...variant,
        productId: product.id,
        productName: product.name,
      })),
      recentOrders: recent,
      dailySales: days.map((day) => ({ day, ...byDay.get(day)! })),
    };
  }
}
