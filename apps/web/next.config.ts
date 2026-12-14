import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// El .env está en la raíz del monorepo. Uno en apps/web tiene prioridad.
loadEnvConfig(path.resolve(process.cwd(), "../.."));

// Las fotos de los productos vienen de la API.
const api = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("/images/**", api)],
    // Next no optimiza imágenes de direcciones locales, por seguridad.
    unoptimized: api.hostname === "localhost",
    // La dirección de una foto nunca cambia de contenido: se guarda 31 días.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Las fotos del panel se achican en el navegador antes de subirlas; este
  // margen alcanza para una foto de hasta 3 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
