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

// ---------- Fechas (hora de Lima) ----------

const ZONA = "America/Lima";
const fechaYHora = new Intl.DateTimeFormat("es-PE", {
  timeZone: ZONA,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const fechaConAnio = new Intl.DateTimeFormat("es-PE", {
  timeZone: ZONA,
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
// Los días "2026-12-11" se leen a mediodía UTC: así ninguna zona los mueve.
const diaLargo = new Intl.DateTimeFormat("es-PE", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const diaYMes = new Intl.DateTimeFormat("es-PE", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const nombreMes = new Intl.DateTimeFormat("es-PE", {
  timeZone: "UTC",
  month: "long",
});
const mediodia = (dia: string) => new Date(`${dia}T12:00:00Z`);

/** "11 dic., 3:45 p. m." */
export function fechaHora(iso: string) {
  return fechaYHora.format(new Date(iso));
}

/** "11 de diciembre de 2026, 3:45 p. m." */
export function fechaHoraLarga(iso: string) {
  return fechaConAnio.format(new Date(iso));
}

/** "2026-12-11" → "viernes 11 de diciembre" */
export function diaEnPalabras(dia: string) {
  return diaLargo.format(mediodia(dia)).replace(",", "");
}

/** "2026-12-11" → "11 dic" */
export function diaCorto(dia: string) {
  return diaYMes.format(mediodia(dia)).replace(".", "");
}

/** "2026-12-11" → "diciembre" */
export function mesDe(dia: string) {
  return nombreMes.format(mediodia(dia)).toLowerCase();
}
