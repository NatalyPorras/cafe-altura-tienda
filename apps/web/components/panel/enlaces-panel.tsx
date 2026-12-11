"use client";

import { cn } from "cn";
import { LayoutDashboard, Package, ReceiptText, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/panel", texto: "Resumen", Icono: LayoutDashboard },
  { href: "/panel/pedidos", texto: "Pedidos", Icono: ReceiptText },
  { href: "/panel/productos", texto: "Productos", Icono: Package },
];

export function EnlacesPanel({
  variante,
}: {
  variante: "lateral" | "inferior";
}) {
  const ruta = usePathname();
  const activo = (href: string) =>
    href === "/panel" ? ruta === href : ruta.startsWith(href);

  if (variante === "inferior") {
    return (
      <ul className="grid grid-cols-4">
        {ITEMS.map(({ href, texto, Icono }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={activo(href) ? "page" : undefined}
              className={cn(
                "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
                activo(href) && "text-primary",
              )}
            >
              <Icono aria-hidden="true" className="size-5" />
              {texto}
            </Link>
          </li>
        ))}
        <li>
          <a
            href="/"
            target="_blank"
            className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground"
          >
            <Store aria-hidden="true" className="size-5" />
            Tienda
          </a>
        </li>
      </ul>
    );
  }

  return (
    <ul className="grid gap-1 px-3">
      {ITEMS.map(({ href, texto, Icono }) => (
        <li key={href}>
          <Link
            href={href}
            aria-current={activo(href) ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              activo(href) && "bg-secondary text-secondary-foreground",
            )}
          >
            <Icono aria-hidden="true" className="size-4" />
            {texto}
          </Link>
        </li>
      ))}
      <li className="mt-2 border-t pt-2">
        <a
          href="/"
          target="_blank"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Store aria-hidden="true" className="size-4" />
          Ver la tienda
          <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
      </li>
    </ul>
  );
}
