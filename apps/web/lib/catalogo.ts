import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  type Categoria,
  ErrorApi,
  pedir,
  type Producto,
  type ProductoResumen,
} from "./api";

/** Etiqueta de la caché: el panel la invalida al editar productos o stock. */
export const TAG_CATALOGO = "catalogo";

// Cada función guarda su resultado en caché un par de minutos. Si la API
// falla, el error sale de aquí y no se guarda.

export async function categorias() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_CATALOGO);
  return pedir<Categoria[]>("/categories");
}

export async function productos(filtro: { categoria?: string; q?: string }) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_CATALOGO);
  const params = new URLSearchParams();
  if (filtro.categoria) params.set("category", filtro.categoria);
  if (filtro.q) params.set("q", filtro.q);
  const query = params.size ? `?${params}` : "";
  return pedir<ProductoResumen[]>(`/products${query}`);
}

/** El producto, o null si no existe o no está a la venta. */
export async function producto(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_CATALOGO);
  try {
    return await pedir<Producto>(`/products/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ErrorApi && [400, 404].includes(error.status)) {
      return null;
    }
    throw error;
  }
}
