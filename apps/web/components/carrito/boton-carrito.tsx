"use client";

import { ShoppingBag } from "lucide-react";
import { totales, useCarrito, useCarritoListo } from "@/lib/carrito";
import { plural } from "@/lib/formato";

export function BotonCarrito() {
  const listo = useCarritoListo();
  const unidades = useCarrito((estado) => totales(estado.lineas).unidades);
  const abrir = useCarrito((estado) => estado.setAbierto);
  const visibles = listo ? unidades : 0;

  return (
    <button
      type="button"
      onClick={() => abrir(true)}
      className="relative ml-1 inline-flex size-11 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      aria-label={`Abrir el carrito (${plural(visibles, "producto", "productos")})`}
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {visibles > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cereza px-1 text-xs font-bold text-cereza-foreground tabular-nums"
        >
          {visibles}
        </span>
      )}
    </button>
  );
}
