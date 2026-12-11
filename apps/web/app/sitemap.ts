import type { MetadataRoute } from "next";
import { categorias, productos } from "@/lib/catalogo";
import { URL_SITIO } from "@/lib/tienda";

const url = (ruta: string) => new URL(ruta, URL_SITIO).href;

/** La portada, el catálogo, cada categoría y cada producto a la venta. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas: MetadataRoute.Sitemap = [
    { url: url("/"), priority: 1 },
    { url: url("/tienda"), priority: 0.9 },
  ];
  try {
    const [cats, todos] = await Promise.all([categorias(), productos({})]);
    return [
      ...fijas,
      ...cats.map((c) => ({
        url: url(`/tienda?categoria=${c.slug}`),
        priority: 0.8,
      })),
      ...todos.map((p) => ({ url: url(`/producto/${p.slug}`), priority: 0.7 })),
    ];
  } catch {
    // Sin la API, al menos las páginas fijas.
    return fijas;
  }
}
