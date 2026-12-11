import type { EstadoPedido } from "@/lib/api";
import type { EstadoPreparacion } from "./tipos";

/** Cómo se llama cada estado en el panel, y su color. */
export const ESTADOS: Record<
  EstadoPedido,
  { nombre: string; clase: string; ayuda: string }
> = {
  PENDING: {
    nombre: "Esperando pago",
    clase: "bg-muted text-muted-foreground",
    ayuda: "El cliente está en el pago de Stripe o lo dejó a medias.",
  },
  PAID: {
    nombre: "Pagado",
    clase: "bg-amber-100 text-amber-900",
    ayuda: "Pagado y listo para preparar.",
  },
  PREPARING: {
    nombre: "En preparación",
    clase: "bg-sky-100 text-sky-900",
    ayuda: "Se está tostando o empacando.",
  },
  SHIPPED: {
    nombre: "Enviado",
    clase: "bg-violet-100 text-violet-900",
    ayuda: "En camino con el courier.",
  },
  DELIVERED: {
    nombre: "Entregado",
    clase: "bg-emerald-100 text-emerald-900",
    ayuda: "El cliente ya lo recibió.",
  },
  CANCELLED: {
    nombre: "Cancelado",
    clase: "bg-red-50 text-red-800",
    ayuda: "El pago no se completó; el stock no se tocó.",
  },
};

/** Orden en que avanza un pedido pagado. */
export const PASOS: EstadoPreparacion[] = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
];

export const ORDEN_FILTROS: EstadoPedido[] = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "PENDING",
  "CANCELLED",
];
