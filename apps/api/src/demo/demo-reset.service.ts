import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron } from "@nestjs/schedule";
import { limaDay } from "../common/lima.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { loadDemoData } from "./demo-data.js";

/**
 * En la demo publicada (DEMO_RESET=true) los datos vuelven a los de ejemplo
 * cada madrugada: el resumen siempre tiene ventas recientes y se borra lo que
 * hayan cambiado las visitas. Al arrancar también los carga si la base está
 * vacía (primer despliegue) o si son de otro día: un servidor que estuvo
 * dormido a las 4:00 no corrió el reinicio.
 */
@Injectable()
export class DemoResetService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get enabled() {
    return this.config.get<string>("DEMO_RESET") === "true";
  }

  async onApplicationBootstrap() {
    if (!this.enabled) return;
    // Cada carga vuelve a crear los usuarios: su fecha dice cuándo fue la última.
    const last = await this.prisma.user.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (!last) {
      await this.reset("base vacía al arrancar");
    } else if (limaDay(last.createdAt) < limaDay(new Date())) {
      await this.reset("datos de otro día al arrancar");
    }
  }

  // 4:00 a. m. en Lima, cuando casi nadie compra.
  @Cron("0 4 * * *", { name: "demo-reset", timeZone: "America/Lima" })
  async nightly() {
    if (this.enabled) await this.reset("reinicio diario");
  }

  async reset(reason: string) {
    const password = this.config.get<string>(
      "SEED_PASSWORD",
      "altura-demo-2026",
    );
    const summary = await this.prisma.$transaction(
      (tx) => loadDemoData(tx, password),
      { timeout: 60_000 },
    );
    this.logger.log(
      `Datos de la demo cargados (${reason}): ${summary.products} productos y ${summary.orders} pedidos.`,
    );
  }
}
