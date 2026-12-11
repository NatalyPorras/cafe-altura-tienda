// Datos de la tienda (marca inventada). Las reglas de envío son las mismas
// que aplica la API en apps/api/src/common/pricing.ts.
export const TIENDA = {
  nombre: "Café Altura",
  descripcion:
    "Café peruano de especialidad de Junín, Pasco, Cusco, Amazonas, Puno y Cajamarca, tostado cada semana y enviado a todo el Perú.",
  correo: "hola@cafealtura.pe",
  telefono: "987 654 321",
  whatsapp: "51987654321",
  instagram: "https://www.instagram.com/",
} as const;

export const ENVIO_CENTIMOS = 1200;
export const ENVIO_GRATIS_DESDE = 15_000;

export function envioPara(subtotal: number) {
  return subtotal === 0 || subtotal >= ENVIO_GRATIS_DESDE ? 0 : ENVIO_CENTIMOS;
}

/**
 * Dirección pública de la web: NEXT_PUBLIC_SITE_URL o, en Vercel, el dominio
 * de producción del proyecto.
 */
export const URL_SITIO = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
