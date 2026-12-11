"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { totales, useCarrito, useCarritoListo } from "@/lib/carrito";
import { plural } from "@/lib/formato";
import { LineaDelCarrito } from "./linea-carrito";
import { Resumen } from "./resumen";

/** El carrito en un panel lateral: se abre al agregar un producto. */
export function PanelCarrito() {
  const listo = useCarritoListo();
  const lineas = useCarrito((estado) => estado.lineas);
  const abierto = useCarrito((estado) => estado.abierto);
  const setAbierto = useCarrito((estado) => estado.setAbierto);
  const cerrar = () => setAbierto(false);
  const { unidades, subtotal, envio, total } = totales(lineas);

  return (
    <Sheet open={abierto && listo} onOpenChange={setAbierto}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-xl">Tu carrito</SheetTitle>
          <SheetDescription>
            {unidades
              ? plural(unidades, "producto", "productos")
              : "Todavía no agregas productos."}
          </SheetDescription>
        </SheetHeader>

        {lineas.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <ShoppingBag
              className="size-12 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-muted-foreground">
              Elige un café de altura y aparecerá aquí.
            </p>
            <Button asChild onClick={cerrar}>
              <Link href="/tienda">Ver la tienda</Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-4">
              {lineas.map((linea) => (
                <LineaDelCarrito
                  key={linea.variantId}
                  linea={linea}
                  alNavegar={cerrar}
                />
              ))}
            </ul>
            <SheetFooter className="border-t">
              <Resumen subtotal={subtotal} envio={envio} total={total} />
              <Button asChild size="lg" className="mt-2" onClick={cerrar}>
                <Link href="/checkout">Ir a pagar</Link>
              </Button>
              <Button asChild variant="outline" onClick={cerrar}>
                <Link href="/carrito">Ver el carrito</Link>
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
