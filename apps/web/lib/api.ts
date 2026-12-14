// Cliente de la API de Café Altura. Lo usan el servidor y el navegador.
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

export interface Imagen {
  /** Relativa a la API: /images/<id>. Usa urlImagen() para mostrarla. */
  url: string;
  alt: string;
  width: number;
  height: number;
}

export interface Categoria {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface ProductoResumen {
  id: string;
  slug: string;
  name: string;
  category: { slug: string; name: string };
  origin: string | null;
  notes: string | null;
  featured: boolean;
  priceFromCents: number;
  priceToCents: number;
  inStock: boolean;
  image: Imagen | null;
}

export interface Variante {
  id: string;
  name: string;
  sku: string;
  priceCents: number;
  stock: number;
}

export interface Producto {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: { slug: string; name: string };
  origin: string | null;
  notes: string | null;
  featured: boolean;
  variants: Variante[];
  images: Imagen[];
}

export type EstadoPedido =
  "PENDING" | "PAID" | "PREPARING" | "SHIPPED" | "DELIVERED" | "CANCELLED";

/** Qué pago tiene activo la API: Stripe, el simulado o ninguno. */
export type ModoPago = "stripe" | "demo" | "off";

export interface Confirmacion {
  number: number;
  status: EstadoPedido;
  payment: "stripe" | "demo" | null;
  customerName: string;
  customerEmail: string;
  address: string;
  district: string;
  city: string;
  reference: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  paidAt: string | null;
  items: {
    productName: string;
    variantName: string;
    quantity: number;
    unitPriceCents: number;
  }[];
}

export interface SinStock {
  variantId: string;
  available: number;
}

export const urlImagen = (imagen: Imagen) => `${API_URL}${imagen.url}`;

/** Error con el mensaje de la API, listo para mostrar. */
export class ErrorApi extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** El cuerpo completo: el checkout trae qué productos no tienen stock. */
    readonly cuerpo?: unknown,
  ) {
    super(message);
  }
}

export async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...init,
      headers: {
        // Con FormData (fotos), fetch pone el multipart con su separador.
        ...(init?.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...init?.headers,
      },
    });
  } catch {
    throw new ErrorApi(
      0,
      "No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.",
    );
  }
  const cuerpo = (await respuesta.json().catch(() => null)) as
    (T & { message?: string | string[] }) | null;
  if (!respuesta.ok) {
    const mensaje = cuerpo?.message;
    throw new ErrorApi(
      respuesta.status,
      Array.isArray(mensaje)
        ? mensaje.map((m) => m.replace(/^[\w.]+: /, "")).join(" ")
        : (mensaje ?? "Algo salió mal. Inténtalo de nuevo en un momento."),
      cuerpo,
    );
  }
  return cuerpo as T;
}
