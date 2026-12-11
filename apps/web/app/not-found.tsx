import type { Metadata } from "next";
import Link from "next/link";
import { Cabecera } from "@/components/cabecera";
import { HidratarCarrito } from "@/components/carrito/hidratar-carrito";
import { PanelCarrito } from "@/components/carrito/panel-carrito";
import { Pie } from "@/components/pie";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <>
      <Cabecera />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold tracking-[0.18em] text-cereza uppercase">
          Error 404
        </p>
        <h1 className="mt-2 text-4xl font-bold">Esta página no existe</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Puede que el enlace esté mal escrito o que el producto ya no esté a la
          venta.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/tienda">Ver la tienda</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">Ir al inicio</Link>
          </Button>
        </div>
      </main>
      <Pie />
      <PanelCarrito />
      <HidratarCarrito />
    </>
  );
}
