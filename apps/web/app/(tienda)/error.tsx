"use client";

import { ErrorInesperado } from "@/components/error-inesperado";

export default function ErrorTienda({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorInesperado
      error={error}
      reintentar={reset}
      volver={{ href: "/", texto: "Ir a la portada" }}
    />
  );
}
