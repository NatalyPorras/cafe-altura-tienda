import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";
import type { PrismaService } from "../src/prisma/prisma.service.js";
import { bodyOf, createTestApp, type Mensaje } from "./create-app.js";

interface Producto {
  slug: string;
  name: string;
  category: { slug: string; name: string };
  priceFromCents: number;
  priceToCents: number;
  inStock: boolean;
}

interface Detalle {
  description: string;
  variants: { name: string; sku: string; priceCents: number; stock: number }[];
  images: { url: string; alt: string; width: number; height: number }[];
}

const slugs = (productos: Producto[]) => productos.map((p) => p.slug);

// Necesita la base de datos local encendida (npm run db:local).
describe("Catálogo (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health responde y llega a la base de datos", () => {
    return api().get("/health").expect(200, { status: "ok", database: "ok" });
  });

  it("GET /categories trae las 3 categorías en orden y con su conteo", async () => {
    const body = bodyOf<{ slug: string; productCount: number }[]>(
      await api().get("/categories").expect(200),
    );
    expect(body.map((c) => [c.slug, c.productCount])).toEqual([
      ["cafe-en-grano", 5],
      ["cafe-molido", 3],
      ["accesorios", 5],
    ]);
  });

  it("GET /products lista todo con precio desde, hasta y stock", async () => {
    const body = bodyOf<Producto[]>(await api().get("/products").expect(200));
    expect(body).toHaveLength(13);
    const jaen = body.find((p) => p.slug === "jaen");
    expect(jaen).toMatchObject({
      name: "Jaén",
      category: { slug: "cafe-molido", name: "Café molido" },
      priceFromCents: 3600,
      priceToCents: 6400,
      inStock: true,
    });
    // En las listas nunca viajan los bytes de las fotos.
    expect(JSON.stringify(body)).not.toContain('"data"');
  });

  it("filtra por categoría", async () => {
    const body = bodyOf<Producto[]>(
      await api()
        .get("/products")
        .query({ category: "accesorios" })
        .expect(200),
    );
    expect(body).toHaveLength(5);
    expect(body.every((p) => p.category.slug === "accesorios")).toBe(true);
  });

  it("busca sin importar tildes y en las notas de cata", async () => {
    const porNombre = await api().get("/products").query({ q: "jaen" });
    expect(slugs(bodyOf<Producto[]>(porNombre))).toEqual(["jaen"]);
    const porNotas = await api().get("/products").query({ q: "jazmín" });
    expect(slugs(bodyOf<Producto[]>(porNotas))).toEqual(["quillabamba-geisha"]);
  });

  it("combina categoría y búsqueda", async () => {
    const body = bodyOf<Producto[]>(
      await api()
        .get("/products")
        .query({ category: "cafe-en-grano", q: "chocolate" })
        .expect(200),
    );
    expect(slugs(body).sort()).toEqual([
      "chanchamayo-clasico",
      "rodriguez-de-mendoza",
    ]);
  });

  it("rechaza una categoría con formato inválido", () => {
    return api().get("/products").query({ category: "Café!" }).expect(400);
  });

  it("GET /products/:slug trae las variantes en orden", async () => {
    const body = bodyOf<Detalle>(await api().get("/products/jaen").expect(200));
    expect(body.variants).toHaveLength(6);
    expect(body.variants[0]).toMatchObject({
      name: "250 g · Fino (espresso)",
      priceCents: 3600,
      stock: 15,
    });
    expect(body.description).toContain("bolsa con válvula");
  });

  it("muestra un producto con una variante agotada", async () => {
    const body = bodyOf<Detalle>(
      await api().get("/products/sandia").expect(200),
    );
    expect(body.variants.map((v) => [v.name, v.stock])).toEqual([
      ["250 g", 0],
      ["500 g", 6],
    ]);
  });

  it("un producto inactivo no aparece en la lista ni en su página", async () => {
    await prisma.product.update({
      where: { slug: "filtros-de-papel" },
      data: { active: false },
    });
    const lista = await api()
      .get("/products")
      .query({ category: "accesorios" });
    expect(lista.body).toHaveLength(4);
    await api().get("/products/filtros-de-papel").expect(404);
    await prisma.product.update({
      where: { slug: "filtros-de-papel" },
      data: { active: true },
    });
  });

  it("una variante inactiva no se ofrece", async () => {
    await prisma.variant.update({
      where: { sku: "CA-CHA-500" },
      data: { active: false },
    });
    const body = bodyOf<Detalle>(
      await api().get("/products/chanchamayo-clasico"),
    );
    expect(body.variants.map((v) => v.sku)).toEqual(["CA-CHA-250"]);
    await prisma.variant.update({
      where: { sku: "CA-CHA-500" },
      data: { active: true },
    });
  });

  it("responde 404 con un mensaje claro si el producto no existe", async () => {
    const body = bodyOf<Mensaje>(
      await api().get("/products/no-existe").expect(404),
    );
    expect(body.message).toBe("No encontramos ese producto.");
  });

  it("GET /images/:id sirve los bytes con su tipo y caché larga", async () => {
    const product = await prisma.product.findUniqueOrThrow({
      where: { slug: "molino-manual" },
    });
    // Un PNG de 1x1, como si lo hubieran subido desde el panel.
    const png = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==",
        "base64",
      ),
    );
    const image = await prisma.productImage.create({
      data: {
        productId: product.id,
        position: 1,
        alt: "Molino manual",
        contentType: "image/png",
        width: 1,
        height: 1,
        data: png,
      },
    });

    const response = await api().get(`/images/${image.id}`).expect(200);
    expect(response.headers["content-type"]).toBe("image/png");
    expect(response.headers["cache-control"]).toContain("immutable");
    expect(Buffer.compare(response.body as Buffer, Buffer.from(png))).toBe(0);

    const body = bodyOf<Detalle>(await api().get("/products/molino-manual"));
    // Primero la foto del seed (si está en prisma/fotos) y luego la nueva.
    expect(body.images.at(-1)).toEqual({
      url: `/images/${image.id}`,
      alt: "Molino manual",
      width: 1,
      height: 1,
    });
  });

  it("GET /images/:id responde 404 o 400 según el id", async () => {
    await api().get("/images/0193b3a4-7f3e-7000-8000-000000000000").expect(404);
    await api().get("/images/no-es-un-id").expect(400);
  });
});
