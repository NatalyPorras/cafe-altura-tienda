import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/tienda";

export default function robots(): MetadataRoute.Robots {
  return {
    // El panel, el carrito, el pago y los pedidos son privados.
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/carrito", "/checkout", "/pago-demo/", "/pedido/"],
    },
    sitemap: new URL("/sitemap.xml", URL_SITIO).href,
  };
}
