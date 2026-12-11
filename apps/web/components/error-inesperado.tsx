"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Lo que se ve si una página falla sin que lo esperemos. */
export function ErrorInesperado({
  error,
  reintentar,
  volver,
}: {
  error: Error & { digest?: string };
  reintentar: () => void;
  volver: { href: string; texto: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">Algo salió mal</h1>
      <p className="mt-3 text-muted-foreground">
        No pudimos mostrar esta página. Vuelve a intentarlo en un momento; si
        sigue pasando, escríbenos.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted-foreground">
          Código del error: {error.digest}
        </p>
      )}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={reintentar}>
          <RotateCcw aria-hidden="true" />
          Intentar de nuevo
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href={volver.href}>{volver.texto}</Link>
        </Button>
      </div>
    </div>
  );
}
