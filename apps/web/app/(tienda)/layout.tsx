import { Cabecera } from "@/components/cabecera";
import { HidratarCarrito } from "@/components/carrito/hidratar-carrito";
import { PanelCarrito } from "@/components/carrito/panel-carrito";
import { Pie } from "@/components/pie";
import { Toaster } from "@/components/ui/sonner";

/** La tienda: cabecera con el carrito y pie. El panel tiene su propio diseño. */
export default function LayoutTienda({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <Cabecera />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <Pie />
      <PanelCarrito />
      <HidratarCarrito />
      <Toaster position="top-center" />
    </>
  );
}
