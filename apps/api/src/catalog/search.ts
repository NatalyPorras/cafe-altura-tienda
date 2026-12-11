// Búsqueda del catálogo. Se hace en memoria a propósito: el catálogo de una
// tostadora tiene decenas de productos, no miles, y así la búsqueda ignora
// tildes y mayúsculas sin depender de extensiones de PostgreSQL.

/** Minúsculas, sin tildes y con un solo espacio entre palabras. */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Cada palabra buscada tiene que aparecer en alguno de los textos. */
export function matchesSearch(
  query: string,
  texts: (string | null | undefined)[],
) {
  const words = normalize(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize(texts.filter(Boolean).join(" "));
  return words.every((word) => haystack.includes(word));
}
