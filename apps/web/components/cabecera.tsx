import { Search } from "lucide-react";
import Link from "next/link";
import { BotonCarrito } from "./carrito/boton-carrito";
import { Marca } from "./marca";

const ENLACES = [
  { href: "/tienda?categoria=cafe-en-grano", texto: "Café en grano" },
  { href: "/tienda?categoria=cafe-molido", texto: "Café molido" },
  { href: "/tienda?categoria=accesorios", texto: "Accesorios" },
];

export function Cabecera() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Marca />
        <nav aria-label="Principal" className="flex items-center gap-1">
          {ENLACES.map((enlace) => (
            <Link
              key={enlace.href}
              href={enlace.href}
              className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground md:inline-flex"
            >
              {enlace.texto}
            </Link>
          ))}
          <Link
            href="/tienda"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <Search className="size-5 md:size-4" aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Tienda</span>
          </Link>
          <BotonCarrito />
        </nav>
      </div>
    </header>
  );
}
