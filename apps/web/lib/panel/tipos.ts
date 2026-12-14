// Lo que devuelve la API a las rutas del panel.
import type { EstadoPedido, Imagen } from "@/lib/api";

export interface UsuarioPanel {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
}

export type Resultado<T = unknown> =
  { ok: true; datos: T; mensaje?: string } | { ok: false; error: string };

// ---------- Pedidos ----------

export interface PedidoEnLista {
  id: string;
  number: number;
  customerName: string;
  customerEmail: string;
  district: string;
  city: string;
  totalCents: number;
  status: EstadoPedido;
  createdAt: string;
  paidAt: string | null;
  units: number;
  lines: number;
}

export interface ListaPedidos {
  items: PedidoEnLista[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<EstadoPedido, number>;
}

export interface PedidoPanel {
  id: string;
  number: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  district: string;
  city: string;
  reference: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  status: EstadoPedido;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** null en los pedidos de ejemplo. */
  payment: "stripe" | "demo" | null;
  items: {
    id: string;
    productName: string;
    variantName: string;
    quantity: number;
    unitPriceCents: number;
    sku: string;
    productId: string;
    productSlug: string;
  }[];
}

/** Los estados que el panel puede poner; los demás los pone el pago. */
export type EstadoPreparacion = "PAID" | "PREPARING" | "SHIPPED" | "DELIVERED";

// ---------- Productos ----------

export interface CategoriaPanel {
  id: string;
  name: string;
  slug: string;
}

export interface ProductoEnLista {
  id: string;
  slug: string;
  name: string;
  category: CategoriaPanel;
  active: boolean;
  featured: boolean;
  variantCount: number;
  activeVariantCount: number;
  stock: number;
  lowStockCount: number;
  priceFromCents: number | null;
  priceToCents: number | null;
  visible: boolean;
  image: Imagen | null;
}

export interface VariantePanel {
  id: string;
  name: string;
  priceCents: number;
  stock: number;
  sku: string;
  position: number;
  active: boolean;
  orderCount: number;
}

export interface ImagenPanel extends Imagen {
  id: string;
}

export interface ProductoPanel {
  id: string;
  slug: string;
  name: string;
  description: string;
  origin: string | null;
  notes: string | null;
  categoryId: string;
  category: CategoriaPanel;
  featured: boolean;
  active: boolean;
  visible: boolean;
  createdAt: string;
  updatedAt: string;
  variants: VariantePanel[];
  images: ImagenPanel[];
}

export interface DatosProducto {
  name: string;
  slug?: string;
  description: string;
  origin: string | null;
  notes: string | null;
  categoryId: string;
  featured: boolean;
  active: boolean;
}

export interface DatosVariante {
  name: string;
  priceCents: number;
  stock: number;
  sku: string;
  active: boolean;
}

// ---------- Resumen ----------

export interface Resumen {
  today: string;
  month: {
    salesCents: number;
    orders: number;
    averageCents: number;
    previousSalesCents: number;
    previousOrders: number;
  };
  toPrepare: number;
  shipped: number;
  awaitingPayment: number;
  lowStockThreshold: number;
  lowStock: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    productId: string;
    productName: string;
  }[];
  recentOrders: {
    id: string;
    number: number;
    customerName: string;
    totalCents: number;
    status: EstadoPedido;
    paidAt: string;
  }[];
  dailySales: { day: string; salesCents: number; orders: number }[];
}
