import type { INestApplication } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DemoResetService } from "../src/demo/demo-reset.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { createTestApp, TEST_PASSWORD } from "./create-app.js";

// El reinicio de la demo borra la base y carga los datos de ejemplo,
// igual que `npm run db:seed`.
describe("Reinicio de la demo (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  // Los ids no cambian entre reinicios: los carritos guardados en el
  // navegador y el catálogo en caché de la web siguen sirviendo.
  const snapshot = async () => ({
    users: await prisma.user.findMany({ select: { id: true, email: true } }),
    categories: await prisma.category.findMany({
      select: { id: true, slug: true },
      orderBy: { position: "asc" },
    }),
    products: await prisma.product.findMany({
      select: { id: true, slug: true, name: true },
      orderBy: { slug: "asc" },
    }),
    variants: await prisma.variant.findMany({
      select: { id: true, sku: true, stock: true, priceCents: true },
      orderBy: { sku: "asc" },
    }),
    images: await prisma.productImage.findMany({
      select: { id: true, productId: true },
      orderBy: { id: "asc" },
    }),
    orders: await prisma.order.findMany({
      select: { number: true, customerName: true, status: true },
      orderBy: { number: "asc" },
    }),
  });

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it("deja los mismos datos e ids, aunque las visitas hayan cambiado cosas", async () => {
    const before = await snapshot();
    expect(before.products).toHaveLength(13);
    expect(before.orders[0].number).toBe(1001);

    await prisma.variant.updateMany({ data: { stock: 0 } });
    await prisma.productImage.deleteMany();
    await prisma.product.updateMany({ data: { name: "Cambiado" } });
    await app.get(DemoResetService).reset("prueba");
    expect(await snapshot()).toEqual(before);
  });

  it("al arrancar, recarga solo si los datos son de otro día", async () => {
    // Como en la demo publicada, con DEMO_RESET=true.
    const demo = new DemoResetService(prisma, {
      get: (key: string, fallback?: string) =>
        key === "DEMO_RESET" ? "true" : fallback,
    } as ConfigService);
    const reset = vi.spyOn(demo, "reset");

    await demo.onApplicationBootstrap();
    expect(reset).not.toHaveBeenCalled();

    await prisma.user.updateMany({
      data: { createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
    });
    await demo.onApplicationBootstrap();
    expect(reset).toHaveBeenCalledWith("datos de otro día al arrancar");
    expect(await prisma.user.count()).toBe(1);
  });

  it("deja entrar con la cuenta de prueba y ver las fotos", async () => {
    await app.get(DemoResetService).reset("prueba");
    const server = app.getHttpServer();
    await request(server)
      .post("/auth/login")
      .send({ email: "admin@cafealtura.pe", password: TEST_PASSWORD })
      .expect(200);
    const image = await prisma.productImage.findFirstOrThrow({
      select: { id: true },
    });
    await request(server).get(`/images/${image.id}`).expect(200);
  });
});
