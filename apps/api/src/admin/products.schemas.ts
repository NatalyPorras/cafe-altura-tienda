import { z } from "zod";
import { slugParam } from "../catalog/catalog.schemas.js";

/** Texto opcional: vacío se guarda como null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} puede tener hasta ${max} caracteres.`)
    .transform((value) => value || null)
    .nullable()
    .optional();

const productFields = {
  name: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(80, "El nombre puede tener hasta 80 caracteres."),
  slug: slugParam.max(80, "La dirección puede tener hasta 80 caracteres."),
  description: z
    .string()
    .trim()
    .min(20, "Describe el producto en al menos 20 caracteres.")
    .max(1000, "La descripción puede tener hasta 1000 caracteres."),
  origin: optionalText(80, "El origen"),
  notes: optionalText(120, "Las notas de cata"),
  categoryId: z.uuid("Elige una categoría."),
  featured: z.boolean(),
  active: z.boolean(),
};

export const createProductSchema = z.object({
  ...productFields,
  // Si no viene, se arma con el nombre.
  slug: productFields.slug.optional(),
  featured: productFields.featured.default(false),
  active: productFields.active.default(true),
});

export const updateProductSchema = z
  .object(productFields)
  .partial()
  .refine(
    (body) => Object.keys(body).length > 0,
    "No hay cambios que guardar.",
  );

export type CreateProductInput = z.output<typeof createProductSchema>;
export type UpdateProductInput = z.output<typeof updateProductSchema>;

const variantFields = {
  name: z
    .string()
    .trim()
    .min(1, "Ponle un nombre a la variante, por ejemplo «250 g».")
    .max(60, "El nombre puede tener hasta 60 caracteres."),
  priceCents: z
    .number("Escribe el precio.")
    .int("El precio va en céntimos.")
    .min(100, "El precio mínimo es S/ 1.")
    .max(1_000_000, "El precio máximo es S/ 10 000."),
  stock: z
    .number("Escribe el stock.")
    .int("El stock es un número entero.")
    .min(0, "El stock no puede ser negativo.")
    .max(10_000, "El stock máximo es 10 000."),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9][A-Z0-9-]{1,28}[A-Z0-9]$/,
      "El SKU lleva de 3 a 30 letras, números o guiones, como CA-JAE-250.",
    ),
  active: z.boolean(),
};

export const createVariantSchema = z.object({
  ...variantFields,
  active: variantFields.active.default(true),
});

export const updateVariantSchema = z
  .object(variantFields)
  .partial()
  .refine(
    (body) => Object.keys(body).length > 0,
    "No hay cambios que guardar.",
  );

export type CreateVariantInput = z.output<typeof createVariantSchema>;
export type UpdateVariantInput = z.output<typeof updateVariantSchema>;

const altText = z
  .string()
  .trim()
  .min(3, "Describe la foto en pocas palabras: ayuda a quien no la ve.")
  .max(140, "La descripción de la foto puede tener hasta 140 caracteres.");

export const uploadImageSchema = z.object({ alt: altText });
export const updateImageSchema = z.object({ alt: altText });

export const reorderImagesSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(20),
});

export const adminProductsQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: slugParam.optional(),
});

export type AdminProductsQuery = z.output<typeof adminProductsQuery>;
