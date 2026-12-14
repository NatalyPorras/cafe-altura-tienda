import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DashboardController } from "./admin/dashboard.controller.js";
import { DashboardService } from "./admin/dashboard.service.js";
import { OrdersController } from "./admin/orders.controller.js";
import { OrdersService } from "./admin/orders.service.js";
import { ProductsAdminController } from "./admin/products.controller.js";
import { ProductsAdminService } from "./admin/products.service.js";
import { AuthController, AuthService } from "./auth/auth.controller.js";
import { AuthGuard } from "./auth/auth.guard.js";
import { CatalogController } from "./catalog/catalog.controller.js";
import { CatalogService } from "./catalog/catalog.service.js";
import { CheckoutController } from "./checkout/checkout.controller.js";
import { CheckoutService } from "./checkout/checkout.service.js";
import { DemoPaymentService } from "./checkout/demo-payment.service.js";
import { OrderPaymentService } from "./checkout/order-payment.service.js";
import { StripeService } from "./checkout/stripe.service.js";
import { StripeWebhookService } from "./checkout/stripe-webhook.service.js";
import { DemoResetService } from "./demo/demo-reset.service.js";
import { HealthController } from "./health/health.controller.js";
import { MailService } from "./mail/mail.service.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({
  imports: [
    // El .env está en la raíz del monorepo; uno en apps/api tiene prioridad.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env", "../../.env"],
    }),
    PrismaModule,
    // Tareas programadas: el reinicio diario de la demo.
    ScheduleModule.forRoot(),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>("JWT_SECRET"),
        signOptions: { expiresIn: "12h" },
      }),
    }),
    // 120 peticiones por minuto por IP; el login y el checkout tienen
    // límites menores. En los tests no se limita.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      skipIf: () => process.env.NODE_ENV === "test",
      errorMessage:
        "Hiciste demasiados intentos. Espera un minuto y vuelve a probar.",
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    CatalogController,
    CheckoutController,
    OrdersController,
    ProductsAdminController,
    DashboardController,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    AuthService,
    CatalogService,
    CheckoutService,
    StripeService,
    DemoPaymentService,
    OrderPaymentService,
    StripeWebhookService,
    MailService,
    OrdersService,
    ProductsAdminService,
    DashboardService,
    DemoResetService,
  ],
})
export class AppModule {}
