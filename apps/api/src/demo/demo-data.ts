// Carga los datos de ejemplo: los usan el seed y el reinicio diario de la demo
// publicada (demo-reset.service.ts). Borra todo antes de crear, así que se puede correr las
// veces que haga falta. Los pedidos se fechan contando desde hoy, para que el
// resumen del panel siempre tenga ventas del mes.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { hashPassword } from "../auth/password.js";
import { imageInfo } from "../common/image-info.js";
import { orderTotals } from "../common/pricing.js";
import { OrderStatus, type Prisma } from "../generated/prisma/client.js";
import {
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  type DemoProduct,
} from "./catalog-data.js";

// src/demo -> apps/api/prisma/fotos (y lo mismo desde dist/demo).
const PHOTOS_DIR = new URL("../../prisma/fotos/", import.meta.url);

export const DEMO_ADMIN = {
  name: "Rosa Quispe",
  email: "admin@cafealtura.pe",
};

interface DemoOrder {
  daysAgo: number;
  status: OrderStatus;
  customer: [name: string, email: string, phone: string];
  place: [address: string, district: string, city: string];
  /** [sku, cantidad] */
  items: [string, number][];
}

const DEMO_ORDERS: DemoOrder[] = [
  {
    daysAgo: 0,
    status: OrderStatus.PENDING,
    customer: ["Diego Salas", "diego.salas@example.com", "987123456"],
    place: ["Av. Benavides 1240, dpto. 302", "Miraflores", "Lima"],
    items: [["CA-VRH-250", 1]],
  },
  {
    daysAgo: 0,
    status: OrderStatus.PAID,
    customer: ["Mariana Torres", "mariana.torres@example.com", "912345670"],
    place: ["Jr. Huiracocha 1580", "Jesús María", "Lima"],
    items: [
      ["CA-CHA-500", 1],
      ["CA-ACC-TAZ-T", 2],
    ],
  },
  {
    daysAgo: 0,
    status: OrderStatus.PAID,
    customer: ["Luis Paredes", "luis.paredes@example.com", "956781234"],
    place: ["Calle Los Pinos 245", "Yanahuara", "Arequipa"],
    items: [["CA-JAE-250-M", 2]],
  },
  {
    daysAgo: 1,
    status: OrderStatus.PREPARING,
    customer: ["Camila Rojas", "camila.rojas@example.com", "934567812"],
    place: ["Av. Javier Prado Este 4200", "Santiago de Surco", "Lima"],
    items: [
      ["CA-QGE-250", 1],
      ["CA-ACC-GOT-B", 1],
      ["CA-ACC-FIL", 1],
    ],
  },
  {
    daysAgo: 1,
    status: OrderStatus.PAID,
    customer: ["Andrés Huamán", "andres.huaman@example.com", "998877665"],
    place: ["Av. de la Cultura 1020", "Wanchaq", "Cusco"],
    items: [["CA-BAE-500-F", 1]],
  },
  {
    daysAgo: 2,
    status: OrderStatus.PREPARING,
    customer: ["Valeria Chávez", "valeria.chavez@example.com", "945612378"],
    place: ["Calle Bolognesi 455", "Barranco", "Lima"],
    items: [
      ["CA-RDM-250", 1],
      ["CA-ACC-PRE-600", 1],
    ],
  },
  {
    daysAgo: 3,
    status: OrderStatus.SHIPPED,
    customer: ["Jorge Mendoza", "jorge.mendoza@example.com", "923456781"],
    place: ["Av. España 1830", "Trujillo", "Trujillo"],
    items: [["CA-CHA-250", 3]],
  },
  {
    daysAgo: 4,
    status: OrderStatus.SHIPPED,
    customer: ["Sofía Ramírez", "sofia.ramirez@example.com", "967812345"],
    place: ["Jr. Cuzco 320", "Magdalena del Mar", "Lima"],
    items: [
      ["CA-DES-250-M", 1],
      ["CA-ACC-TAZ-V", 1],
    ],
  },
  {
    daysAgo: 5,
    status: OrderStatus.CANCELLED,
    customer: ["Renzo Castillo", "renzo.castillo@example.com", "976543210"],
    place: ["Av. Arequipa 3560", "San Isidro", "Lima"],
    items: [["CA-ACC-MOL", 1]],
  },
  {
    daysAgo: 6,
    status: OrderStatus.DELIVERED,
    customer: ["Lucía Fernández", "lucia.fernandez@example.com", "991234567"],
    place: ["Calle Las Begonias 180", "San Borja", "Lima"],
    items: [
      ["CA-VRH-500", 1],
      ["CA-ACC-MOL", 1],
    ],
  },
  {
    daysAgo: 8,
    status: OrderStatus.DELIVERED,
    customer: ["Pedro Gutiérrez", "pedro.gutierrez@example.com", "982345671"],
    place: ["Av. Brasil 2150", "Pueblo Libre", "Lima"],
    items: [["CA-JAE-500-G", 1]],
  },
  {
    daysAgo: 11,
    status: OrderStatus.DELIVERED,
    customer: ["Daniela Vargas", "daniela.vargas@example.com", "913579246"],
    place: ["Jr. Arica 245", "Lince", "Lima"],
    items: [
      ["CA-SAN-500", 1],
      ["CA-ACC-FIL", 2],
    ],
  },
  {
    daysAgo: 15,
    status: OrderStatus.DELIVERED,
    customer: ["Miguel Ortiz", "miguel.ortiz@example.com", "924681357"],
    place: ["Calle Mercaderes 118", "Cercado", "Arequipa"],
    items: [
      ["CA-CHA-500", 2],
      ["CA-BAE-250-F", 1],
    ],
  },
  {
    daysAgo: 19,
    status: OrderStatus.DELIVERED,
    customer: ["Ana Lucía Ponce", "analucia.ponce@example.com", "935791468"],
    place: ["Av. Del Ejército 760", "Miraflores", "Lima"],
    items: [["CA-ACC-GOT-N", 1]],
  },
  {
    daysAgo: 24,
    status: OrderStatus.DELIVERED,
    customer: ["Carlos Quispe", "carlos.quispe@example.com", "946802357"],
    place: ["Av. Larco 890", "Trujillo", "Trujillo"],
    items: [
      ["CA-RDM-500", 1],
      ["CA-ACC-TAZ-T", 1],
    ],
  },
  {
    daysAgo: 30,
    status: OrderStatus.DELIVERED,
    customer: ["Gabriela Núñez", "gabriela.nunez@example.com", "957913468"],
    place: ["Calle Tarata 270", "Miraflores", "Lima"],
    items: [["CA-JAE-250-F", 2]],
  },
];

/**
 * Un UUID que sale siempre igual de la misma clave. Con ids fijos, el reinicio
 * diario no rompe los carritos guardados en los navegadores, las sesiones del
 * panel ni el catálogo que la web tiene en caché.
 */
function stableId(key: string) {
  const bytes = createHash("sha256").update(key).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80; // versión 8: UUID propio
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

/** La foto de un producto, si está en prisma/fotos. */
function loadPhoto(product: DemoProduct) {
  const file = new URL(`${product.slug}.jpg`, PHOTOS_DIR);
  if (!existsSync(file)) return null;
  const data = readFileSync(file);
  const info = imageInfo(data);
  if (!info) throw new Error(`La foto ${product.slug}.jpg no se pudo leer`);
  // El id depende del contenido: los navegadores guardan cada foto un año, así
  // que una foto distinta necesita otra dirección.
  const hash = createHash("sha256").update(data).digest("hex");
  const id = stableId(`foto:${product.slug}:${hash}`);
  return { id, alt: product.photoAlt, ...info, data };
}

export async function loadDemoData(
  tx: Prisma.TransactionClient,
  password: string,
  now = new Date(),
) {
  await tx.stripeEvent.deleteMany();
  await tx.orderItem.deleteMany();
  await tx.order.deleteMany();
  await tx.productImage.deleteMany();
  await tx.variant.deleteMany();
  await tx.product.deleteMany();
  await tx.category.deleteMany();
  await tx.user.deleteMany();
  // Los números de pedido empiezan en 1001 cada vez.
  await tx.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"Order"', 'number'), 1000, true)`,
  );

  await tx.user.create({
    data: {
      id: stableId(`usuario:${DEMO_ADMIN.email}`),
      ...DEMO_ADMIN,
      passwordHash: await hashPassword(password),
    },
  });

  const categoryIds = new Map<string, string>();
  for (const [position, category] of DEMO_CATEGORIES.entries()) {
    const created = await tx.category.create({
      data: {
        id: stableId(`categoria:${category.slug}`),
        ...category,
        position,
      },
    });
    categoryIds.set(category.slug, created.id);
  }

  const variants = new Map<
    string,
    { id: string; productName: string; name: string; priceCents: number }
  >();
  let photos = 0;
  for (const product of DEMO_PRODUCTS) {
    const photo = loadPhoto(product);
    if (photo) photos++;
    const created = await tx.product.create({
      data: {
        id: stableId(`producto:${product.slug}`),
        name: product.name,
        slug: product.slug,
        description: product.description,
        origin: product.origin,
        notes: product.notes,
        featured: product.featured ?? false,
        categoryId: categoryIds.get(product.category)!,
        variants: {
          create: product.variants.map((variant, position) => ({
            id: stableId(`variante:${variant.sku}`),
            ...variant,
            position,
          })),
        },
        images: photo ? { create: [photo] } : undefined,
      },
      include: { variants: true },
    });
    for (const variant of created.variants) {
      variants.set(variant.sku, {
        id: variant.id,
        productName: created.name,
        name: variant.name,
        priceCents: variant.priceCents,
      });
    }
  }

  // Cada pedido queda unos días antes de `now`; los del mismo día, separados
  // por hora y media. Se crean del más antiguo al más nuevo, para que los
  // números sigan el orden de las fechas.
  const seenPerDay = new Map<number, number>();
  const dated = DEMO_ORDERS.map((order) => {
    const k = seenPerDay.get(order.daysAgo) ?? 0;
    seenPerDay.set(order.daysAgo, k + 1);
    // Los días anteriores, a una hora distinta cada uno (hasta 9 h antes).
    const spread = order.daysAgo > 0 ? (order.daysAgo * 211) % 540 : 0;
    const minutesBack = order.daysAgo * 24 * 60 + 35 + k * 95 + spread;
    return {
      ...order,
      createdAt: new Date(now.getTime() - minutesBack * 60_000),
    };
  }).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  for (const { createdAt, ...order } of dated) {
    const items = order.items.map(([sku, quantity]) => {
      const variant = variants.get(sku);
      if (!variant) throw new Error(`No existe la variante ${sku}`);
      return {
        variantId: variant.id,
        productName: variant.productName,
        variantName: variant.name,
        quantity,
        unitPriceCents: variant.priceCents,
      };
    });
    const [name, email, phone] = order.customer;
    const [address, district, city] = order.place;
    const paid =
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CANCELLED;
    await tx.order.create({
      data: {
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        address,
        district,
        city,
        ...orderTotals(items),
        status: order.status,
        paidAt: paid ? new Date(createdAt.getTime() + 2 * 60_000) : null,
        createdAt,
        items: { create: items },
      },
    });
  }

  return {
    products: DEMO_PRODUCTS.length,
    variants: variants.size,
    photos,
    orders: DEMO_ORDERS.length,
  };
}
