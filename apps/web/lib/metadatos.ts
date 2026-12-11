import type { Metadata } from "next";
import { TIENDA } from "./tienda";

export const ALT_IMAGEN_OG =
  "Café Altura: dos manos sostienen granos de café tostado. Café peruano de especialidad con envío a todo el Perú.";

/**
 * Campos de Open Graph que comparten todas las páginas. Next reemplaza el
 * objeto `openGraph` completo cuando una página define el suyo, así que cada
 * página pública lo esparce y agrega su `url`.
 */
export const OPEN_GRAPH = {
  siteName: TIENDA.nombre,
  locale: "es_PE",
  type: "website",
  images: [
    { url: "/opengraph-image", width: 1200, height: 630, alt: ALT_IMAGEN_OG },
  ],
} satisfies Metadata["openGraph"];
