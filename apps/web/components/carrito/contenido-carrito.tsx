"use client";

import { Info, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { totales, useCarrito, useCarritoListo } from "@/lib/carrito";
import { LineaDelCarrito } from "./linea-carrito";
import { Resumen } from "./resumen";

export function ContenidoCarrito({
  pagoCancelado,
}: {
  pagoCancelado: boolean;
}) {
  const listo = useCarritoListo();
  const lineas = useCarrito((estado) => estado.lineas);
  const { subtotal, envio, total } = totales(lineas);

  if (!listo) {
    return <div className="mt-8 h-40 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <>
      {pagoCancelado && lineas.length > 0 && (
        <p
          role="status"
          className="mt-6 flex gap-2 rounded-lg border bg-card p-4 text-sm"
        >
          <Info className="size-5 shrink-0 text-primary" aria-hidden="true" />
          No se completó el pago y no se cobró nada. Tu carrito sigue aquí para
          cuando quieras intentarlo de nuevo.
        </p>
      )}

      {lineas.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-dashed p-10 text-center">
          <ShoppingBag
            className="size-12 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-lg text-muted-foreground">
            Tu carrito está vacío.
          </p>
          <Button asChild size="lg">
            <Link href="/tienda">Ver la tienda</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
          <ul className="divide-y border-y">
            {lineas.map((linea) => (
              <LineaDelCarrito key={linea.variantId} linea={linea} />
            ))}
          </ul>
          <aside className="rounded-xl border bg-card p-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold">Resumen</h2>
            <div className="mt-4">
              <Resumen subtotal={subtotal} envio={envio} total={total} />
            </div>
            <Button asChild size="lg" className="mt-5 w-full">
              <Link href="/checkout">Ir a pagar</Link>
            </Button>
            <Button asChild variant="link" className="mt-1 w-full">
              <Link href="/tienda">Seguir comprando</Link>
            </Button>
          </aside>
        </div>
      )}
    </>
  );
}
