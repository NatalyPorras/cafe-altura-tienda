"use client";

import { cn } from "cn";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Producto } from "@/lib/api";
import { MAXIMO_POR_LINEA, useCarrito } from "@/lib/carrito";
import { precio } from "@/lib/formato";
import { elegir, inicial, opciones, partes } from "@/lib/variantes";

/** Elegir variante y cantidad, y agregar al carrito. */
export function Comprar({ producto }: { producto: Producto }) {
  const id = useId();
  const agregar = useCarrito((estado) => estado.agregar);
  const [variante, setVariante] = useState(() => inicial(producto.variants));
  const [cantidad, setCantidad] = useState(1);
  const grupos = opciones(producto.variants, producto.category.slug);
  const elegidas = partes(variante);
  const maximo = Math.min(variante.stock, MAXIMO_POR_LINEA);
  const agotada = variante.stock === 0;

  const cambiar = (indice: number, valor: string) => {
    const nueva = elegir(producto.variants, variante, indice, valor);
    setVariante(nueva);
    setCantidad((c) => Math.max(1, Math.min(c, nueva.stock)));
  };

  return (
    <div>
      <p className="text-3xl font-semibold tabular-nums">
        {precio(variante.priceCents)}
      </p>

      {grupos.map((grupo) => {
        const { indice } = grupo;
        return (
          <fieldset key={grupo.nombre} className="mt-6">
            <legend className="text-sm font-semibold">
              {grupo.nombre}:{" "}
              <span className="font-normal text-muted-foreground">
                {elegidas[indice]}
              </span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {grupo.valores.map((valor) => {
                const destino = elegir(
                  producto.variants,
                  variante,
                  indice,
                  valor,
                );
                const activa = elegidas[indice] === valor;
                const sinStock =
                  partes(destino)[indice] === valor && destino.stock === 0;
                return (
                  <label
                    key={valor}
                    className={cn(
                      "relative inline-flex min-h-11 cursor-pointer items-center rounded-lg border bg-card px-4 text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      activa
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:border-primary",
                      sinStock &&
                        !activa &&
                        "text-muted-foreground line-through",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-${grupo.nombre}`}
                      value={valor}
                      checked={activa}
                      onChange={() => cambiar(indice, valor)}
                      className="sr-only"
                    />
                    {valor}
                    {sinStock && <span className="sr-only"> (agotado)</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <p
        className={cn(
          "mt-6 text-sm font-medium",
          agotada
            ? "text-destructive"
            : variante.stock <= 5
              ? "text-cereza"
              : "text-primary",
        )}
        aria-live="polite"
      >
        {agotada
          ? "Agotado por ahora. Elige otra opción o vuelve pronto."
          : variante.stock <= 5
            ? `¡Quedan solo ${variante.stock}!`
            : "En stock · se envía en 1 a 3 días hábiles"}
      </p>

      <div className="mt-4 flex gap-3">
        <div className="flex items-center rounded-lg border bg-card">
          <button
            type="button"
            className="inline-flex size-12 items-center justify-center rounded-l-lg hover:bg-muted disabled:opacity-40"
            onClick={() => setCantidad((c) => Math.max(1, c - 1))}
            disabled={agotada || cantidad <= 1}
            aria-label="Una unidad menos"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span
            className="w-10 text-center text-lg font-semibold tabular-nums"
            aria-live="polite"
            aria-label={`Cantidad: ${cantidad}`}
          >
            {agotada ? 0 : cantidad}
          </span>
          <button
            type="button"
            className="inline-flex size-12 items-center justify-center rounded-r-lg hover:bg-muted disabled:opacity-40"
            onClick={() => setCantidad((c) => Math.min(maximo, c + 1))}
            disabled={agotada || cantidad >= maximo}
            aria-label="Una unidad más"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <Button
          size="lg"
          className="h-12 min-w-0 flex-1 shrink px-4"
          disabled={agotada}
          onClick={() =>
            agregar(
              {
                variantId: variante.id,
                slug: producto.slug,
                producto: producto.name,
                variante: variante.name,
                precioCentimos: variante.priceCents,
                maximo: variante.stock,
                imagen: producto.images[0]
                  ? { url: producto.images[0].url, alt: producto.images[0].alt }
                  : null,
              },
              cantidad,
            )
          }
        >
          <ShoppingBag aria-hidden="true" />
          {agotada ? (
            "Agotado"
          ) : (
            <>
              <span className="sm:hidden">Agregar</span>
              <span className="hidden sm:inline">Agregar al carrito</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
