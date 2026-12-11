import { z } from "zod";

const text = (label: string, max: number) =>
  z
    .string({ error: `Escribe ${label}.` })
    .trim()
    .min(1, `Escribe ${label}.`)
    .max(max, `Usa hasta ${max} caracteres.`);

export const checkoutSchema = z.object({
  customer: z.object({
    name: text("tu nombre", 80).refine((v) => v.length >= 3, {
      message: "Escribe tu nombre completo.",
    }),
    email: z
      .string({ error: "Escribe tu correo." })
      .trim()
      .toLowerCase()
      .pipe(z.email("Escribe un correo válido.")),
    phone: z
      .string({ error: "Escribe tu celular." })
      .trim()
      .regex(
        /^\+?[\d\s-]{9,15}$/,
        "Escribe un celular válido, como 987 654 321.",
      ),
    address: text("la dirección", 160),
    district: text("el distrito", 60),
    city: text("la ciudad", 60),
    reference: z
      .string()
      .trim()
      .max(160, "La referencia es muy larga.")
      .optional()
      .transform((v) => v || null),
  }),
  // Solo qué y cuánto: el precio lo pone siempre la API.
  items: z
    .array(
      z.object({
        variantId: z.uuid("Hay un producto inválido en el carrito."),
        quantity: z
          .number()
          .int()
          .min(1, "La cantidad mínima es 1.")
          .max(20, "Puedes llevar hasta 20 unidades de cada producto."),
      }),
    )
    .min(1, "Tu carrito está vacío.")
    .max(30, "Tu carrito tiene demasiados productos."),
});

export type CheckoutInput = z.output<typeof checkoutSchema>;

export const confirmationQuery = z.object({
  session_id: z.string().min(1).max(255),
});
