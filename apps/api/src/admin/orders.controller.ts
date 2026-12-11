import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { idParam } from "../catalog/catalog.schemas.js";
import {
  type ChangeStatusInput,
  changeStatusSchema,
  type ListOrdersQuery,
  listOrdersSchema,
} from "./orders.schemas.js";
import { OrdersService } from "./orders.service.js";

/** Pedidos para el panel: solo con sesión de administración. */
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** GET /orders?status=PAID&q=1042&page=2 */
  @Get()
  list(@Query({ schema: listOrdersSchema }) query: ListOrdersQuery) {
    return this.orders.list(query);
  }

  @Get(":id")
  detail(@Param("id", { schema: idParam }) id: string) {
    return this.orders.detail(id);
  }

  @Patch(":id/status")
  changeStatus(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: changeStatusSchema }) body: ChangeStatusInput,
  ) {
    return this.orders.changeStatus(id, body);
  }
}
