import Link from "next/link";
import type { ProductoResumen } from "@/lib/api";
import { origen, precioCorto } from "@/lib/formato";
import { FotoProducto } from "./foto-producto";

export function TarjetaProducto({
  producto,
  prioridad = false,
  nivel = 3,
}: {
  producto: ProductoResumen;
  prioridad?: boolean;
  /** Nivel del título: 2 en el catálogo, 3 bajo una sección de la portada. */
  nivel?: 2 | 3;
}) {
  const Titulo = nivel === 2 ? "h2" : "h3";
  const rango = producto.priceFromCents !== producto.priceToCents;
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <FotoProducto
          imagen={producto.image}
          nombre={producto.name}
          categoria={producto.category.slug}
          prioridad={prioridad}
          className="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        {!producto.inStock && (
          <span className="absolute top-3 left-3 rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background">
            Agotado
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <p className="text-xs font-medium text-muted-foreground">
          {producto.origin ? origen(producto.origin) : producto.category.name}
        </p>
        <Titulo className="mt-0.5 font-heading text-lg leading-snug font-semibold">
          <Link
            href={`/producto/${producto.slug}`}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
          >
            {producto.name}
          </Link>
        </Titulo>
        {producto.notes && (
          <p className="mt-1 text-sm text-muted-foreground">{producto.notes}</p>
        )}
        <p className="mt-auto pt-2 font-semibold">
          {rango && (
            <span className="text-sm font-normal text-muted-foreground">
              Desde{" "}
            </span>
          )}
          {precioCorto(producto.priceFromCents)}
        </p>
      </div>
    </article>
  );
}
