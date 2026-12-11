import {
  type INestApplication,
  ServiceUnavailableException,
} from "@nestjs/common";
import Stripe from "stripe";
import request from "supertest";
import type { App } from "supertest/types.js";
import { StripeService } from "../src/checkout/stripe.service.js";
import { MailService } from "../src/mail/mail.service.js";
import type { PrismaService } from "../src/prisma/prisma.service.js";
import {
  bodyOf,
  createTestApp,
  type Mensaje,
  TEST_WEBHOOK_SECRET,
} from "./create-app.js";

interface Checkout {
  orderId: string;
  number: number;
  url: string;
}

interface Conflicto {
  message: string;
  unavailable: { variantId: string; available: number }[];
}

const customer = {
  name: "Lucía Ramos",
  email: "Lucia@Example.com",
  phone: "987 654 321",
  address: "Av. Arequipa 1234",
  district: "Miraflores",
  city: "Lima",
};

// Necesita la base de datos local encendida (npm run db:local). Stripe no se
// llama: la sesión de pago se simula y los webhooks se firman aquí mismo con
// el secreto de prueba, igual que lo haría Stripe.
describe("Checkout y webhook de Stripe (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const api = () => request(app.getHttpServer());
  let createSession: ReturnType<typeof vi.fn>;
  let sendMail: ReturnType<typeof vi.fn>;
  let sessionCount = 0;

  const variant = (sku: string) =>
    prisma.variant.findUniqueOrThrow({ where: { sku } });

  const sendEvent = (
    type: string,
    object: object,
    id = `evt_${type}_${Date.now()}_${Math.random()}`,
  ) => {
    const payload = JSON.stringify({
      id,
      object: "event",
      type,
      data: { object: { object: "checkout.session", ...object } },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: TEST_WEBHOOK_SECRET,
    });
    return api()
      .post("/webhooks/stripe")
      .set("Content-Type", "application/json")
      .set("Stripe-Signature", signature)
      .send(payload);
  };

  /** Un pedido de 2 Jaén 250 g fino (S/ 36) y 1 molino (S/ 129). */
  const buy = async () => {
    const jaen = await variant("CA-JAE-250-F");
    const molino = await variant("CA-ACC-MOL");
    return bodyOf<Checkout>(
      await api()
        .post("/checkout")
        .send({
          customer,
          items: [
            { variantId: jaen.id, quantity: 2 },
            { variantId: molino.id, quantity: 1 },
          ],
        })
        .expect(201),
    );
  };

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    createSession = vi.fn(() => {
      sessionCount += 1;
      const id = `cs_test_${sessionCount}`;
      return Promise.resolve({
        id,
        url: `https://checkout.stripe.com/c/pay/${id}`,
      });
    });
    vi.spyOn(
      app.get(StripeService),
      "createCheckoutSession",
    ).mockImplementation(createSession as never);
    sendMail = vi.fn(() => Promise.resolve());
    vi.spyOn(app.get(MailService), "send").mockImplementation(
      sendMail as never,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it("crea el pedido con los precios de la base, no los del navegador", async () => {
    const jaen = await variant("CA-JAE-250-F");
    const body = bodyOf<unknown>(
      await api()
        .post("/checkout")
        .send({
          customer,
          items: [
            // Un navegador tramposo manda su propio precio: se ignora.
            { variantId: jaen.id, quantity: 1, priceCents: 1 },
            { variantId: jaen.id, quantity: 2 },
          ],
        })
        .expect(201),
    );
    const created = body as Checkout;
    expect(created.url).toMatch(/^https:\/\/checkout\.stripe\.com\//);

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
      include: { items: true },
    });
    // Las dos líneas del mismo producto se juntan: 3 × S/ 36 + envío S/ 12.
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({ quantity: 3, unitPriceCents: 3600 });
    expect(order).toMatchObject({
      status: "PENDING",
      customerEmail: "lucia@example.com",
      subtotalCents: 10_800,
      shippingCents: 1200,
      totalCents: 12_000,
      stripeSessionId: `cs_test_${sessionCount}`,
    });

    const [params, idempotencyKey] = createSession.mock.lastCall as [
      Stripe.Checkout.SessionCreateParams,
      string,
    ];
    expect(idempotencyKey).toBe(`checkout-${order.id}`);
    expect(params.line_items).toEqual([
      {
        quantity: 3,
        price_data: {
          currency: "pen",
          unit_amount: 3600,
          product_data: { name: "Jaén · 250 g · Fino (espresso)" },
        },
      },
    ]);
    expect(
      params.shipping_options?.[0].shipping_rate_data?.fixed_amount?.amount,
    ).toBe(1200);
    expect(params.success_url).toContain(`/pedido/${order.id}?session_id=`);
    // El stock todavía no baja: recién con el pago.
    expect((await variant("CA-JAE-250-F")).stock).toBe(jaen.stock);
  });

  it("el envío es gratis desde S/ 150", async () => {
    const created = await buy(); // 2 × 36 + 129 = S/ 201
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    expect(order).toMatchObject({
      subtotalCents: 20_100,
      shippingCents: 0,
      totalCents: 20_100,
    });
  });

  it("no deja comprar más de lo que hay en stock", async () => {
    const molino = await variant("CA-ACC-MOL");
    const before = await prisma.order.count();
    const body = bodyOf<Conflicto>(
      await api()
        .post("/checkout")
        .send({ customer, items: [{ variantId: molino.id, quantity: 4 }] })
        .expect(409),
    );
    expect(body.message).toBe(
      "Solo quedan 3 de «Molino manual de muelas cerámicas · Único».",
    );
    expect(body.unavailable).toEqual([{ variantId: molino.id, available: 3 }]);
    expect(await prisma.order.count()).toBe(before);
  });

  it("avisa si una variante se agotó o ya no se vende", async () => {
    const agotada = await variant("CA-SAN-250");
    const body = bodyOf<Conflicto>(
      await api()
        .post("/checkout")
        .send({
          customer,
          items: [
            { variantId: agotada.id, quantity: 1 },
            { variantId: "0193b3a4-7f3e-7000-8000-000000000000", quantity: 1 },
          ],
        })
        .expect(409),
    );
    expect(body.unavailable.map((item) => item.available)).toEqual([0, 0]);
  });

  it("valida los datos de envío en español", async () => {
    const body = bodyOf<Mensaje>(
      await api()
        .post("/checkout")
        .send({ customer: { ...customer, phone: "123" }, items: [] })
        .expect(400),
    );
    const message = JSON.stringify(body.message);
    expect(message).toContain("Escribe un celular válido");
    expect(message).toContain("Tu carrito está vacío.");
  });

  it("si Stripe falla, el pedido queda cancelado y se avisa con claridad", async () => {
    createSession.mockRejectedValueOnce(new Error("Stripe caído"));
    const jaen = await variant("CA-JAE-250-F");
    const body = bodyOf<Mensaje>(
      await api()
        .post("/checkout")
        .send({ customer, items: [{ variantId: jaen.id, quantity: 1 }] })
        .expect(502),
    );
    expect(body.message).toBe(
      "No pudimos abrir el pago. Intenta de nuevo en un momento.",
    );
    const last = await prisma.order.findFirstOrThrow({
      orderBy: { number: "desc" },
    });
    expect(last.status).toBe("CANCELLED");
  });

  it("sin clave de Stripe responde 503 y no crea el pedido", async () => {
    const stripe = app.get(StripeService);
    const assertConfigured = vi
      .spyOn(stripe, "assertConfigured")
      .mockImplementationOnce(() => {
        throw new ServiceUnavailableException(
          "Los pagos no están configurados en este momento. Intenta más tarde.",
        );
      });
    const before = await prisma.order.count();
    const jaen = await variant("CA-JAE-250-F");
    await api()
      .post("/checkout")
      .send({ customer, items: [{ variantId: jaen.id, quantity: 1 }] })
      .expect(503);
    expect(await prisma.order.count()).toBe(before);
    assertConfigured.mockRestore();
  });

  it("rechaza un webhook sin firma o con una firma falsa", async () => {
    await api().post("/webhooks/stripe").send({ id: "evt_x" }).expect(400);
    const body = bodyOf<unknown>(
      await api()
        .post("/webhooks/stripe")
        .set("Stripe-Signature", "t=1,v1=falsa")
        .send({ id: "evt_x" })
        .expect(400),
    );
    expect((body as Mensaje).message).toBe("La firma de Stripe no es válida.");
  });

  it("el pago confirmado marca el pedido como pagado, baja el stock y manda el correo", async () => {
    const created = await buy();
    const sessionId = `cs_test_${sessionCount}`;
    const jaenAntes = (await variant("CA-JAE-250-F")).stock;
    const molinoAntes = (await variant("CA-ACC-MOL")).stock;
    sendMail.mockClear();

    const completed = {
      id: sessionId,
      payment_status: "paid",
      amount_total: 20_100,
      client_reference_id: created.orderId,
    };
    const body = bodyOf<unknown>(
      await sendEvent(
        "checkout.session.completed",
        completed,
        "evt_pago_1",
      ).expect(200),
    );
    expect(body).toEqual({ received: true, result: "paid" });

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    expect(order.status).toBe("PAID");
    expect(order.paidAt).toBeInstanceOf(Date);
    expect((await variant("CA-JAE-250-F")).stock).toBe(jaenAntes - 2);
    expect((await variant("CA-ACC-MOL")).stock).toBe(molinoAntes - 1);

    await vi.waitFor(() => expect(sendMail).toHaveBeenCalledTimes(1));
    const [mail] = sendMail.mock.lastCall as [{ to: string; subject: string }];
    expect(mail.to).toBe("lucia@example.com");
    expect(mail.subject).toBe(
      `Recibimos tu pedido ${created.number} en Café Altura`,
    );

    // Stripe reintenta el mismo aviso: no se procesa de nuevo.
    const retry = await sendEvent(
      "checkout.session.completed",
      completed,
      "evt_pago_1",
    ).expect(200);
    expect(retry.body).toEqual({ received: true, result: "duplicate" });

    // Otro aviso distinto para el mismo pago: el stock tampoco baja otra vez.
    const other = await sendEvent(
      "checkout.session.async_payment_succeeded",
      completed,
    ).expect(200);
    expect(other.body).toEqual({ received: true, result: "already-paid" });

    expect((await variant("CA-JAE-250-F")).stock).toBe(jaenAntes - 2);
    expect((await variant("CA-ACC-MOL")).stock).toBe(molinoAntes - 1);
    expect(sendMail).toHaveBeenCalledTimes(1);

    // La página de confirmación solo responde con el id de la sesión.
    await api()
      .get(`/checkout/orders/${created.orderId}`)
      .query({ session_id: "cs_test_otra" })
      .expect(404);
    const confirmation = await api()
      .get(`/checkout/orders/${created.orderId}`)
      .query({ session_id: sessionId })
      .expect(200);
    expect(confirmation.body).toMatchObject({
      number: created.number,
      status: "PAID",
      totalCents: 20_100,
      items: [
        { productName: "Jaén", quantity: 2 },
        { productName: "Molino manual de muelas cerámicas", quantity: 1 },
      ],
    });
  });

  it("si se vendieron las últimas unidades mientras se pagaba, el stock queda en 0", async () => {
    const filtros = await variant("CA-ACC-FIL");
    const created = bodyOf<Checkout>(
      await api()
        .post("/checkout")
        .send({
          customer,
          items: [{ variantId: filtros.id, quantity: filtros.stock }],
        })
        .expect(201),
    );
    await prisma.variant.update({
      where: { id: filtros.id },
      data: { stock: 1 },
    });
    await sendEvent("checkout.session.completed", {
      id: `cs_test_${sessionCount}`,
      payment_status: "paid",
    }).expect(200);
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    expect(order.status).toBe("PAID");
    expect((await variant("CA-ACC-FIL")).stock).toBe(0);
  });

  it("un pago todavía no acreditado no marca el pedido", async () => {
    const created = await buy();
    const body = bodyOf<unknown>(
      await sendEvent("checkout.session.completed", {
        id: `cs_test_${sessionCount}`,
        payment_status: "unpaid",
      }).expect(200),
    );
    expect(body).toEqual({ received: true, result: "ignored" });
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    expect(order.status).toBe("PENDING");
  });

  it("si la sesión de pago vence, el pedido se cancela y el stock no cambia", async () => {
    const created = await buy();
    const jaenAntes = (await variant("CA-JAE-250-F")).stock;
    const body = bodyOf<unknown>(
      await sendEvent("checkout.session.expired", {
        id: `cs_test_${sessionCount}`,
        payment_status: "unpaid",
      }).expect(200),
    );
    expect(body).toEqual({ received: true, result: "expired" });
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    expect(order.status).toBe("CANCELLED");
    expect((await variant("CA-JAE-250-F")).stock).toBe(jaenAntes);
  });

  it("los demás tipos de evento se aceptan sin hacer nada", async () => {
    const body = bodyOf<unknown>(
      await sendEvent("customer.created", {
        id: "cus_1",
      }).expect(200),
    );
    expect(body).toEqual({ received: true, result: "ignored" });
  });
});
