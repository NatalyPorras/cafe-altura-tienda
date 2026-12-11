import { z } from "zod";

export const slugParam = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "La dirección no es válida.")
  .max(120);

export const idParam = z.uuid("El identificador no es válido.");

export const listProductsSchema = z.object({
  category: slugParam.optional(),
  q: z
    .string()
    .trim()
    .max(80, "La búsqueda puede tener hasta 80 caracteres.")
    .optional(),
});

export type ListProductsQuery = z.output<typeof listProductsSchema>;
