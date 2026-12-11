// Datos de la tienda (marca inventada) que se repiten en correos y pagos.
export const STORE = {
  name: "Café Altura",
  email: "hola@cafealtura.pe",
  whatsapp: "+51 987 654 321",
  city: "Lima",
} as const;

const money = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

/** 3600 → "S/ 36.00" */
export function formatPrice(cents: number) {
  return money.format(cents / 100);
}
