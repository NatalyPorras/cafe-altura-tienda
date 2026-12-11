import "server-only";
import { pedir } from "@/lib/api";
import type { CategoriaPanel } from "./tipos";

/** Las categorías de la tienda (son pocas y fijas). */
export const categoriasPanel = () =>
  pedir<CategoriaPanel[]>("/categories", { cache: "no-store" });
