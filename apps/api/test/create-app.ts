import type { INestApplication } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import { config } from "dotenv";
import type { App } from "supertest/types.js";
import { AppModule } from "../src/app.module.js";
import { StripeService } from "../src/checkout/stripe.service.js";
import { loadDemoData } from "../src/demo/demo-data.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { configureApp } from "../src/setup.js";

config({ path: [".env", "../../.env"], quiet: true });

// La misma contraseña que usa el seed: después de correr los tests, el
// usuario de prueba de la base local sigue entrando como siempre.
/** Con este secreto los tests firman los webhooks, como lo haría Stripe. */
export const TEST_WEBHOOK_SECRET = "whsec_secreto_de_los_tests";

// Claves de prueba fijas: los tests nunca usan las del .env ni llaman a
// Stripe (la creación de sesiones se simula en cada test).
const stripeTestConfig = {
  get: (key: string) =>
    ({
      STRIPE_SECRET_KEY: "sk_test_de_los_tests",
      STRIPE_WEBHOOK_SECRET: TEST_WEBHOOK_SECRET,
    })[key],
} as ConfigService;

export const TEST_PASSWORD = process.env.SEED_PASSWORD ?? "altura-demo-2026";

/**
 * La misma app que en producción, con la base de datos del .env. Antes de
 * cada archivo de tests se vuelven a cargar los datos de ejemplo, así cada
 * uno empieza igual.
 */
export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(StripeService)
    .useValue(new StripeService(stripeTestConfig))
    .compile();
  const app: INestApplication<App> = moduleRef.createNestApplication({
    rawBody: true,
  });
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  await prisma.$transaction((tx) => loadDemoData(tx, TEST_PASSWORD), {
    timeout: 60_000,
  });
  return { app, prisma };
}

/** El cuerpo de una respuesta de supertest, con el tipo que se espera. */
export const bodyOf = <T>(response: { body: unknown }) => response.body as T;

export interface Mensaje {
  message: string | string[];
}
