// El negocio trabaja con la hora de Lima (UTC−5, sin horario de verano).
const OFFSET_MS = 5 * 60 * 60 * 1000;

/** La fecha de Lima de un instante, como "2026-12-11". */
export function limaDay(date: Date) {
  return new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** El instante en que empieza en Lima el día "2026-12-11". */
export function limaDayStart(day: string) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + OFFSET_MS);
}

/** Cuándo empezó en Lima el mes de `now`, y cuándo el mes anterior. */
export function limaMonthStarts(now: Date) {
  const lima = new Date(now.getTime() - OFFSET_MS);
  const year = lima.getUTCFullYear();
  const month = lima.getUTCMonth();
  return {
    current: new Date(Date.UTC(year, month, 1) + OFFSET_MS),
    previous: new Date(Date.UTC(year, month - 1, 1) + OFFSET_MS),
  };
}
