import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// El .env está en la raíz del monorepo. Uno en apps/web tiene prioridad.
loadEnvConfig(path.resolve(process.cwd(), "../.."));

const nextConfig: NextConfig = {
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
