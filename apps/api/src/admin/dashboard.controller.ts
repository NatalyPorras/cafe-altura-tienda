import { Controller, Get } from "@nestjs/common";
import { DashboardService } from "./dashboard.service.js";

@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  /** Ventas del mes, pedidos por preparar y productos con poco stock. */
  @Get("summary")
  summary() {
    return this.dashboard.summary();
  }
}
