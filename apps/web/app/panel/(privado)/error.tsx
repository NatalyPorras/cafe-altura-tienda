"use client";

import { ErrorInesperado } from "@/components/error-inesperado";

export default function ErrorPanel({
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
      volver={{ href: "/panel", texto: "Ir al resumen" }}
    />
  );
}
