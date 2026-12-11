// Formatos en español de Perú, iguales en el servidor y el navegador.
const soles = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

/** 3600 → "S/ 36.00" */
export function precio(centimos: number) {
  return soles.format(centimos / 100);
}

/** 3600 → "S/ 36" (sin céntimos si son cero), para listas. */
export function precioCorto(centimos: number) {
  return centimos % 100 === 0 ? `S/ ${centimos / 100}` : precio(centimos);
}

/** "1 producto", "3 productos" */
export function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** "Jaén · 1 600 m" sin que la altura se parta en dos líneas. */
export function origen(texto: string) {
  return texto.replace(/(\d) (\d{3}) m\b/g, "$1\u00a0$2\u00a0m");
}
