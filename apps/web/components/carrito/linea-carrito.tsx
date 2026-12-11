"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { type LineaCarrito, useCarrito } from "@/lib/carrito";
import { precio } from "@/lib/formato";

export function LineaDelCarrito({
  linea,
  alNavegar,
}: {
  linea: LineaCarrito;
  /** Cierra el panel lateral al ir al producto. */
  alNavegar?: () => void;
}) {
  const cambiarCantidad = useCarrito((estado) => estado.cambiarCantidad);
  const quitar = useCarrito((estado) => estado.quitar);
  const nombre = `${linea.producto} · ${linea.variante}`;

  return (
    <li className="flex gap-3 py-4">
      <Link
        href={`/producto/${linea.slug}`}
        onClick={alNavegar}
        className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted"
        tabIndex={-1}
        aria-hidden="true"
      >
        {linea.imagen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`${API_URL}${linea.imagen.url}`}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center font-heading text-2xl font-bold text-primary/60">
            {linea.producto.charAt(0)}
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/producto/${linea.slug}`}
              onClick={alNavegar}
              className="leading-snug font-semibold hover:underline"
            >
              {linea.producto}
            </Link>
            <p className="text-sm text-muted-foreground">{linea.variante}</p>
          </div>
          <p className="shrink-0 font-semibold tabular-nums">
            {precio(linea.precioCentimos * linea.cantidad)}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center rounded-lg border">
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-l-lg hover:bg-muted disabled:opacity-40"
              onClick={() =>
                cambiarCantidad(linea.variantId, linea.cantidad - 1)
              }
              disabled={linea.cantidad <= 1}
              aria-label={`Quitar una unidad de ${nombre}`}
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <span
              className="w-8 text-center font-semibold tabular-nums"
              aria-live="polite"
              aria-label={`Cantidad: ${linea.cantidad}`}
            >
              {linea.cantidad}
            </span>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-r-lg hover:bg-muted disabled:opacity-40"
              onClick={() =>
                cambiarCantidad(linea.variantId, linea.cantidad + 1)
              }
              disabled={linea.cantidad >= linea.maximo}
              aria-label={`Agregar una unidad de ${nombre}`}
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => quitar(linea.variantId)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={`Quitar ${nombre} del carrito`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Quitar</span>
          </button>
        </div>
        {linea.cantidad >= linea.maximo && (
          <p className="mt-1 text-xs text-muted-foreground">
            Es el máximo disponible.
          </p>
        )}
      </div>
    </li>
  );
}
