import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { config } from "dotenv";
import type { App } from "supertest/types.js";
import { AppModule } from "../src/app.module.js";
import { loadDemoData } from "../src/demo/demo-data.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { configureApp } from "../src/setup.js";

config({ path: [".env", "../../.env"], quiet: true });

// La misma contraseña que usa el seed: después de correr los tests, el
// usuario de prueba de la base local sigue entrando como siempre.
export const TEST_PASSWORD = process.env.SEED_PASSWORD ?? "altura-demo-2026";

/**
 * La misma app que en producción, con la base de datos del .env. Antes de
 * cada archivo de tests se vuelven a cargar los datos de ejemplo, así cada
 * uno empieza igual.
 */
export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = moduleRef.createNestApplication();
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
