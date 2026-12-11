import { z } from "zod";

/** Los estados que el panel puede poner; PENDING y CANCELLED los pone Stripe. */
export const FULFILMENT_STATUSES = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
] as const;

export const ORDER_STATUSES = [
  "PENDING",
  ...FULFILMENT_STATUSES,
  "CANCELLED",
] as const;

export const listOrdersSchema = z.object({
  status: z.enum(ORDER_STATUSES, "El estado no es válido.").optional(),
  q: z
    .string()
    .trim()
    .max(80, "La búsqueda puede tener hasta 80 caracteres.")
    .optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export type ListOrdersQuery = z.output<typeof listOrdersSchema>;

export const changeStatusSchema = z.object({
  status: z.enum(
    FULFILMENT_STATUSES,
    "Elige pagado, en preparación, enviado o entregado.",
  ),
});

export type ChangeStatusInput = z.output<typeof changeStatusSchema>;
