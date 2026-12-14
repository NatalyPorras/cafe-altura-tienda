import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import request from "supertest";
import type { App } from "supertest/types.js";
import { StripeService } from "../src/checkout/stripe.service.js";
import { MailService } from "../src/mail/mail.service.js";
import type { PrismaService } from "../src/prisma/prisma.service.js";
import { bodyOf, createTestApp } from "./create-app.js";

interface Checkout {
  orderId: string;
  number: number;
  url: string;
}

const customer = {
  name: "Lucía Ramos",
  email: "lucia@example.com",
  phone: "987 654 321",
  address: "Av. Arequipa 1234",
  district: "Miraflores",
  city: "Lima",
};

describe("Pago de demostración (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let stripeConfigured = false;
  let demoPayments = "true";
  const sendMail = vi.fn(() => Promise.resolve());
  const api = () => request(app.getHttpServer());

  const jaen = () =>
    prisma.variant.findUniqueOrThrow({ where: { sku: "CA-JAE-250-F" } });

  const buy = async () => {
    const body = bodyOf<Checkout>(
      await api()
        .post("/checkout")
        .send({
          customer,
          items: [{ variantId: (await jaen()).id, quantity: 2 }],
        })
        .expect(201),
    );
    return {
      ...body,
      sessionId: new URL(body.url).searchParams.get("session_id")!,
    };
  };
  const pay = (orderId: string, sessionId: string) =>
    api()
      .post(`/checkout/orders/${orderId}/demo-payment`)
      .send({ session_id: sessionId });

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    vi.spyOn(app.get(StripeService), "configured", "get").mockImplementation(
      () => stripeConfigured,
    );
    vi.spyOn(app.get(ConfigService), "get").mockImplementation(
      (key: string, fallback?: unknown) =>
        key === "DEMO_PAYMENTS" ? demoPayments : (process.env[key] ?? fallback),
    );
    vi.spyOn(app.get(MailService), "send").mockImplementation(sendMail);
  });

  beforeEach(() => {
    stripeConfigured = false;
    demoPayments = "true";
    sendMail.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  it("recorre la compra: pendiente, pagado una sola vez y con el stock al día", async () => {
    const antes = (await jaen()).stock;
    const { orderId, number, url, sessionId } = await buy();
    expect(new URL(url).pathname).toBe(`/pago-demo/${orderId}`);
    expect(sessionId).toMatch(/^demo_[\w-]{32}$/);

    const consulta = () =>
      api()
        .get(`/checkout/orders/${orderId}`)
        .query({ session_id: sessionId })
        .expect(200);
    expect((await consulta()).body).toMatchObject({
      status: "PENDING",
      payment: "demo",
    });
    expect((await jaen()).stock).toBe(antes);

    // Dos clics seguidos: el pedido se paga una vez.
    await Promise.all([
      pay(orderId, sessionId).expect(200),
      pay(orderId, sessionId).expect(200),
    ]);
    expect((await consulta()).body).toMatchObject({ number, status: "PAID" });
    expect((await jaen()).stock).toBe(antes - 2);
    await vi.waitFor(() => expect(sendMail).toHaveBeenCalledTimes(1));
  });

  it("no paga un pedido sin su id de sesión", async () => {
    const { orderId } = await buy();
    const otro = await buy();
    await pay(orderId, "demo_inventado").expect(404);
    await pay(orderId, otro.sessionId).expect(404);
    await pay(orderId, "").expect(400);
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe("PENDING");
  });

  it("con Stripe configurado el pago de demostración no existe", async () => {
    const { orderId, sessionId } = await buy();
    stripeConfigured = true;
    await api().get("/checkout/mode").expect(200, { mode: "stripe" });
    await pay(orderId, sessionId).expect(404);
  });

  it("nunca confirma un pedido que se paga con Stripe", async () => {
    const { orderId } = await buy();
    await prisma.order.update({
      where: { id: orderId },
      data: { stripeSessionId: "cs_test_real" },
    });
    await pay(orderId, "cs_test_real").expect(404);
  });

  it("sin DEMO_PAYMENTS y sin Stripe no hay pagos", async () => {
    await api().get("/checkout/mode").expect(200, { mode: "demo" });
    demoPayments = "";
    await api().get("/checkout/mode").expect(200, { mode: "off" });
  });
});
