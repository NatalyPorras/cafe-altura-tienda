import { Search, X } from "lucide-react";
import type { Metadata } from "next";
import { OPEN_GRAPH } from "@/lib/metadatos";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { AvisoSinConexion } from "@/components/aviso-sin-conexion";
import { TarjetaProducto } from "@/components/producto/tarjeta-producto";
import type { Categoria, ProductoResumen } from "@/lib/api";
import { categorias, productos } from "@/lib/catalogo";
import { plural } from "@/lib/formato";

export const metadata: Metadata = {
  title: "Tienda",
  description:
    "Café peruano de especialidad en grano y molido, y accesorios para prepararlo en casa. Envío a todo el Perú.",
  alternates: { canonical: "/tienda" },
  openGraph: { ...OPEN_GRAPH, url: "/tienda" },
};

const texto = (valor: string | string[] | undefined) =>
  (Array.isArray(valor) ? valor[0] : valor)?.trim().slice(0, 80) || undefined;

export default function Tienda({ searchParams }: PageProps<"/tienda">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <Suspense fallback={<Cargando />}>
        {searchParams.then((params) => (
          <Catalogo categoria={texto(params.categoria)} q={texto(params.q)} />
        ))}
      </Suspense>
    </div>
  );
}

async function Catalogo({ categoria, q }: { categoria?: string; q?: string }) {
  let cats: Categoria[];
  let lista: ProductoResumen[];
  try {
    cats = await categorias();
    // Una categoría que no existe se ignora: se muestra toda la tienda.
    const valida = cats.some((c) => c.slug === categoria);
    lista = await productos({ categoria: valida ? categoria : undefined, q });
  } catch {
    return (
      <>
        <h1 className="text-4xl font-bold">Tienda</h1>
        <div className="mt-8">
          <AvisoSinConexion />
        </div>
      </>
    );
  }
  const actual = cats.find((c) => c.slug === categoria);
  const enlace = (slug?: string) => {
    const params = new URLSearchParams();
    if (slug) params.set("categoria", slug);
    if (q) params.set("q", q);
    return params.size ? `/tienda?${params}` : "/tienda";
  };

  return (
    <>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-bold sm:text-5xl">
            {actual?.name ?? "Toda la tienda"}
          </h1>
          <p className="mt-2 text-muted-foreground" aria-live="polite">
            {q
              ? `${plural(lista.length, "resultado", "resultados")} para «${q}»`
              : plural(lista.length, "producto", "productos")}
          </p>
        </div>
        <Form
          action="/tienda"
          role="search"
          className="relative w-full md:max-w-xs"
        >
          {actual && (
            <input type="hidden" name="categoria" value={actual.slug} />
          )}
          <label htmlFor="buscar" className="sr-only">
            Buscar productos
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="buscar"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={80}
            placeholder="Busca por origen o sabor: chocolate…"
            className="h-11 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
        </Form>
      </div>

      <nav
        aria-label="Categorías"
        className="-mx-4 mt-6 [scrollbar-width:none] overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <ul className="flex gap-2">
          {[{ slug: undefined, name: "Todo" }, ...cats].map((c) => {
            const activa = c.slug === actual?.slug;
            return (
              <li key={c.slug ?? "todo"}>
                <Link
                  href={enlace(c.slug)}
                  aria-current={activa ? "page" : undefined}
                  className={
                    activa
                      ? "inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground"
                      : "inline-flex min-h-10 items-center rounded-full border bg-card px-4 text-sm font-medium whitespace-nowrap hover:border-primary"
                  }
                >
                  {c.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {q && (
        <Link
          href={enlace(actual?.slug)}
          className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-primary hover:underline"
        >
          <X className="size-4" aria-hidden="true" />
          Quitar la búsqueda
        </Link>
      )}

      {lista.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed p-10 text-center">
          <p className="font-heading text-xl font-semibold">
            No encontramos productos
          </p>
          <p className="mt-2 text-muted-foreground">
            Prueba con otra palabra, como «chocolate», «Cusco» o «espresso».
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {lista.map((producto, i) => (
            <TarjetaProducto
              key={producto.id}
              producto={producto}
              prioridad={i < 4}
              nivel={2}
            />
          ))}
        </div>
      )}
    </>
  );
}

function Cargando() {
  return (
    <div aria-label="Cargando productos">
      <div className="h-12 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-xl bg-muted"
          />
        ))}
      </div>
    </div>
  );
}
