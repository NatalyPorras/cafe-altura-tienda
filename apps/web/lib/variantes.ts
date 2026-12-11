import type { Variante } from "./api";

/**
 * Las variantes se llaman "250 g · Fino (espresso)": cada parte separada por
 * " · " es una opción (peso, molido). Así la página muestra un selector por
 * opción en vez de una lista larga de combinaciones.
 */
export interface Opcion {
  nombre: string;
  /** Qué parte del nombre de la variante elige (0 = peso, 1 = molido). */
  indice: number;
  valores: string[];
}

export function partes(variante: Variante) {
  return variante.name.split(" · ");
}

export function opciones(variantes: Variante[], categoria: string): Opcion[] {
  if (variantes.length <= 1) return [];
  const n = Math.max(...variantes.map((v) => partes(v).length));
  const nombres =
    categoria === "accesorios" ? ["Color", "Tamaño"] : ["Peso", "Molido"];
  return Array.from({ length: n }, (_, i) => ({
    nombre: nombres[i] ?? "Opción",
    indice: i,
    valores: [...new Set(variantes.map((v) => partes(v)[i]).filter(Boolean))],
  })).filter((opcion) => opcion.valores.length > 1);
}

/**
 * La variante al elegir `valor` en la opción `indice`: la que mantiene las
 * demás opciones como estaban o, si esa combinación no existe, la primera
 * con stock que tenga ese valor.
 */
export function elegir(
  variantes: Variante[],
  actual: Variante,
  indice: number,
  valor: string,
) {
  const deseadas = partes(actual).map((p, i) => (i === indice ? valor : p));
  const exacta = variantes.find(
    (v) => partes(v).join(" · ") === deseadas.join(" · "),
  );
  if (exacta) return exacta;
  const conValor = variantes.filter((v) => partes(v)[indice] === valor);
  return conValor.find((v) => v.stock > 0) ?? conValor[0] ?? actual;
}

/** La primera variante con stock, o la primera si todas están agotadas. */
export function inicial(variantes: Variante[]) {
  return variantes.find((v) => v.stock > 0) ?? variantes[0];
}
