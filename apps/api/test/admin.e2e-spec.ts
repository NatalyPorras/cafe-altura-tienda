import { readFileSync } from "node:fs";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";
import { limaMonthStarts } from "../src/common/lima.js";
import { DEMO_ADMIN } from "../src/demo/demo-data.js";
import { MailService } from "../src/mail/mail.service.js";
import type { PrismaService } from "../src/prisma/prisma.service.js";
import {
  bodyOf,
  createTestApp,
  type Mensaje,
  TEST_PASSWORD,
} from "./create-app.js";

interface ListaPedidos {
  items: { id: string; number: number; status: string; units: number }[];
  total: number;
  counts: Record<string, number>;
}

interface Pedido {
  id: string;
  number: number;
  status: string;
  items: { sku: string; productSlug: string; quantity: number }[];
}

interface ProductoPanel {
  id: string;
  slug: string;
  active: boolean;
  visible: boolean;
  variants: { id: string; sku: string; stock: number; orderCount: number }[];
  images: { id: string; url: string; width: number; height: number }[];
}

interface Resumen {
  month: { salesCents: number; orders: number; averageCents: number };
  toPrepare: number;
  lowStockThreshold: number;
  lowStock: { sku: string; stock: number }[];
  dailySales: { day: string; salesCents: number; orders: number }[];
}

const FOTO = readFileSync(new URL("../prisma/fotos/jaen.jpg", import.meta.url));

// Necesita la base de datos local encendida (npm run db:local).
describe("Panel de administración (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  const api = () => request(app.getHttpServer());
  const auth = { Authorization: "" };

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    const login = await api()
      .post("/auth/login")
      .send({ email: DEMO_ADMIN.email, password: TEST_PASSWORD })
      .expect(200);
    token = bodyOf<{ accessToken: string }>(login).accessToken;
    auth.Authorization = `Bearer ${token}`;
  });

  afterAll(async () => {
    await app.close();
  });

  it("sin sesión no deja ver pedidos, productos ni el resumen", async () => {
    await api().get("/orders").expect(401);
    await api().get("/admin/products").expect(401);
    await api().get("/dashboard/summary").expect(401);
    await api()
      .patch("/admin/variants/0193b3a4-7f3e-7000-8000-000000000000")
      .expect(401);
  });

  describe("pedidos", () => {
    it("lista del más nuevo al más antiguo, con cuántos hay por estado", async () => {
      const body = bodyOf<ListaPedidos>(
        await api().get("/orders").set(auth).expect(200),
      );
      expect(body.total).toBe(16);
      const numeros = body.items.map((pedido) => pedido.number);
      expect(numeros).toEqual([...numeros].sort((a, b) => b - a));
      expect(Object.values(body.counts).reduce((a, b) => a + b)).toBe(16);

      const pagados = bodyOf<ListaPedidos>(
        await api().get("/orders?status=PAID").set(auth).expect(200),
      );
      expect(pagados.total).toBe(body.counts.PAID);
      expect(pagados.items.every((pedido) => pedido.status === "PAID")).toBe(
        true,
      );
    });

    it("busca por número o por nombre del cliente, sin importar mayúsculas", async () => {
      const porNumero = bodyOf<ListaPedidos>(
        await api().get("/orders?q=%231003").set(auth).expect(200),
      );
      expect(porNumero.items.map((pedido) => pedido.number)).toEqual([1003]);

      const porNombre = bodyOf<ListaPedidos>(
        await api().get("/orders?q=gabriela").set(auth).expect(200),
      );
      expect(porNombre.total).toBeGreaterThan(0);

      await api().get("/orders?status=PERDIDO").set(auth).expect(400);
    });

    it("cambia el estado de un pedido pagado y avisa al cliente al enviarlo", async () => {
      const mail = app.get(MailService);
      const enviar = vi
        .spyOn(mail, "sendInBackground")
        .mockImplementation(() => {});
      const pedido = await prisma.order.findFirstOrThrow({
        where: { status: "PAID" },
      });

      const preparando = bodyOf<Pedido>(
        await api()
          .patch(`/orders/${pedido.id}/status`)
          .set(auth)
          .send({ status: "PREPARING" })
          .expect(200),
      );
      expect(preparando.status).toBe("PREPARING");
      expect(preparando.items[0].sku).toMatch(/^CA-/);
      expect(enviar).not.toHaveBeenCalled();

      await api()
        .patch(`/orders/${pedido.id}/status`)
        .set(auth)
        .send({ status: "SHIPPED" })
        .expect(200);
      expect(enviar).toHaveBeenCalledOnce();
      expect(enviar.mock.calls[0][0]).toMatchObject({
        to: pedido.customerEmail,
        subject: `Tu pedido ${pedido.number} de Café Altura va en camino`,
      });
      enviar.mockRestore();
    });

    it("no cambia pedidos sin pagar ni estados que pone Stripe", async () => {
      const pendiente = await prisma.order.findFirstOrThrow({
        where: { status: "PENDING" },
      });
      const body = bodyOf<Mensaje>(
        await api()
          .patch(`/orders/${pendiente.id}/status`)
          .set(auth)
          .send({ status: "SHIPPED" })
          .expect(409),
      );
      expect(body.message).toContain("todavía no está pagado");

      const pagado = await prisma.order.findFirstOrThrow({
        where: { status: "DELIVERED" },
      });
      await api()
        .patch(`/orders/${pagado.id}/status`)
        .set(auth)
        .send({ status: "CANCELLED" })
        .expect(400);
    });
  });

  describe("productos", () => {
    let categoriaId: string;
    let producto: ProductoPanel;

    beforeAll(async () => {
      categoriaId = (
        await prisma.category.findUniqueOrThrow({
          where: { slug: "cafe-en-grano" },
        })
      ).id;
    });

    it("crea un producto con la dirección sacada del nombre", async () => {
      producto = bodyOf<ProductoPanel>(
        await api()
          .post("/admin/products")
          .set(auth)
          .send({
            name: "Cajamarca Edición Cosecha",
            description:
              "Lote de cosecha tardía de San Ignacio, tostado medio.",
            origin: "San Ignacio, Cajamarca · 1 800 m",
            notes: "",
            categoryId: categoriaId,
          })
          .expect(201),
      );
      expect(producto.slug).toBe("cajamarca-edicion-cosecha");
      // Sin variantes todavía no se vende.
      expect(producto.visible).toBe(false);
      await api().get(`/products/${producto.slug}`).expect(404);

      const repetido = bodyOf<Mensaje>(
        await api()
          .post("/admin/products")
          .set(auth)
          .send({
            name: "Otro nombre",
            slug: producto.slug,
            description: "Una descripción con suficientes caracteres.",
            categoryId: categoriaId,
          })
          .expect(409),
      );
      expect(repetido.message).toContain("cajamarca-edicion-cosecha");
    });

    it("con una variante activa aparece en la tienda; el SKU no se repite", async () => {
      producto = bodyOf<ProductoPanel>(
        await api()
          .post(`/admin/products/${producto.id}/variants`)
          .set(auth)
          .send({
            name: "250 g",
            priceCents: 4200,
            stock: 12,
            sku: "ca-caj-250",
          })
          .expect(201),
      );
      expect(producto.variants.map((v) => v.sku)).toEqual(["CA-CAJ-250"]);
      expect(producto.visible).toBe(true);
      await api().get(`/products/${producto.slug}`).expect(200);

      const repetido = bodyOf<Mensaje>(
        await api()
          .post(`/admin/products/${producto.id}/variants`)
          .set(auth)
          .send({
            name: "500 g",
            priceCents: 7800,
            stock: 4,
            sku: "CA-JAE-250-F",
          })
          .expect(409),
      );
      expect(repetido.message).toContain("CA-JAE-250-F");

      const malPrecio = bodyOf<Mensaje>(
        await api()
          .post(`/admin/products/${producto.id}/variants`)
          .set(auth)
          .send({ name: "500 g", priceCents: 50, stock: 4, sku: "CA-CAJ-500" })
          .expect(400),
      );
      expect(JSON.stringify(malPrecio.message)).toContain("S/ 1");
    });

    it("cambia el stock y desactivar lo saca de la tienda pero no del panel", async () => {
      producto = bodyOf<ProductoPanel>(
        await api()
          .patch(`/admin/variants/${producto.variants[0].id}`)
          .set(auth)
          .send({ stock: 3 })
          .expect(200),
      );
      expect(producto.variants[0].stock).toBe(3);

      await api()
        .patch(`/admin/products/${producto.id}`)
        .set(auth)
        .send({ active: false })
        .expect(200);
      await api().get(`/products/${producto.slug}`).expect(404);

      const lista = bodyOf<{ slug: string; visible: boolean }[]>(
        await api().get("/admin/products?q=cajamarca").set(auth).expect(200),
      );
      expect(lista.find((p) => p.slug === producto.slug)?.visible).toBe(false);
    });

    it("sube fotos, valida el formato, las ordena y las borra", async () => {
      const conFoto = bodyOf<ProductoPanel>(
        await api()
          .post(`/admin/products/${producto.id}/images`)
          .set(auth)
          .field("alt", "Granos de café de Cajamarca")
          .attach("file", FOTO, "cajamarca.jpg")
          .expect(201),
      );
      expect(conFoto.images).toHaveLength(1);
      expect(conFoto.images[0]).toMatchObject({ width: 1200, height: 1200 });
      const foto = await api().get(conFoto.images[0].url).expect(200);
      expect(foto.headers["content-type"]).toBe("image/jpeg");

      const noEsFoto = bodyOf<Mensaje>(
        await api()
          .post(`/admin/products/${producto.id}/images`)
          .set(auth)
          .field("alt", "Un archivo de texto")
          .attach("file", Buffer.from("hola"), "nota.txt")
          .expect(400),
      );
      expect(noEsFoto.message).toBe("La foto tiene que ser JPG, PNG o WebP.");

      const sinArchivo = bodyOf<Mensaje>(
        await api()
          .post(`/admin/products/${producto.id}/images`)
          .set(auth)
          .field("alt", "Sin archivo")
          .expect(400),
      );
      expect(sinArchivo.message).toBe("Elige una foto para subir.");

      const dos = bodyOf<ProductoPanel>(
        await api()
          .post(`/admin/products/${producto.id}/images`)
          .set(auth)
          .field("alt", "Segunda foto")
          .attach("file", FOTO, "segunda.jpg")
          .expect(201),
      );
      const [primera, segunda] = dos.images.map((image) => image.id);
      const ordenadas = bodyOf<ProductoPanel>(
        await api()
          .put(`/admin/products/${producto.id}/images/order`)
          .set(auth)
          .send({ ids: [segunda, primera] })
          .expect(200),
      );
      expect(ordenadas.images.map((image) => image.id)).toEqual([
        segunda,
        primera,
      ]);

      const sinUna = bodyOf<ProductoPanel>(
        await api().delete(`/admin/images/${segunda}`).set(auth).expect(200),
      );
      expect(sinUna.images.map((image) => image.id)).toEqual([primera]);
    });

    it("borra lo que no tiene pedidos; lo vendido solo se desactiva", async () => {
      const jaen = await prisma.variant.findUniqueOrThrow({
        where: { sku: "CA-JAE-250-F" },
      });
      const vendida = bodyOf<Mensaje>(
        await api().delete(`/admin/variants/${jaen.id}`).set(auth).expect(409),
      );
      expect(vendida.message).toContain("Desactívala");
      await api()
        .delete(`/admin/products/${jaen.productId}`)
        .set(auth)
        .expect(409);

      await api()
        .delete(`/admin/products/${producto.id}`)
        .set(auth)
        .expect(204);
      await api().get(`/admin/products/${producto.id}`).set(auth).expect(404);
      expect(
        await prisma.productImage.count({ where: { productId: producto.id } }),
      ).toBe(0);
    });
  });

  it("el resumen cuenta las ventas del mes y avisa del poco stock", async () => {
    const body = bodyOf<Resumen>(
      await api().get("/dashboard/summary").set(auth).expect(200),
    );

    const { current } = limaMonthStarts(new Date());
    const pagadosDelMes = await prisma.order.findMany({
      where: {
        status: { in: ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] },
        paidAt: { gte: current },
      },
    });
    expect(body.month.orders).toBe(pagadosDelMes.length);
    expect(body.month.salesCents).toBe(
      pagadosDelMes.reduce((suma, pedido) => suma + pedido.totalCents, 0),
    );
    expect(body.toPrepare).toBe(
      await prisma.order.count({
        where: { status: { in: ["PAID", "PREPARING"] } },
      }),
    );

    expect(body.lowStock.length).toBeGreaterThan(0);
    expect(body.lowStock.every((v) => v.stock <= body.lowStockThreshold)).toBe(
      true,
    );

    expect(body.dailySales).toHaveLength(14);
    const vendidoEnElGrafico = body.dailySales.reduce(
      (s, d) => s + d.orders,
      0,
    );
    expect(vendidoEnElGrafico).toBeGreaterThan(0);
  });
});
