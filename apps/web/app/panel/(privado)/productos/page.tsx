import { cn } from "cn";
import { Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { urlImagen } from "@/lib/api";
import { plural, precioCorto } from "@/lib/formato";
import { categoriasPanel } from "@/lib/panel/categorias";
import { apiPanel } from "@/lib/panel/sesion";
import type { ProductoEnLista } from "@/lib/panel/tipos";

export const metadata: Metadata = { title: "Productos" };

export default function PaginaProductos({
  searchParams,
}: PageProps<"/panel/productos">) {
  return (
    <PaginaPanel>
      <Encabezado
        titulo="Productos"
        descripcion="Lo que se vende en la tienda, con sus variantes, stock y fotos."
      >
        <Button asChild>
          <Link href="/panel/productos/nuevo">
            <Plus aria-hidden="true" />
            Nuevo producto
          </Link>
        </Button>
      </Encabezado>
      <Suspense fallback={<EsqueletoPagina />}>
        {searchParams.then((params) => (
          <ListaDeProductos
            q={typeof params.q === "string" ? params.q.trim().slice(0, 80) : ""}
            categoria={
              typeof params.categoria === "string" ? params.categoria : ""
            }
            borrado={params.borrado === "1"}
          />
        ))}
      </Suspense>
    </PaginaPanel>
  );
}

async function ListaDeProductos({
  q,
  categoria,
  borrado,
}: {
  q: string;
  categoria: string;
  borrado: boolean;
}) {
  const categorias = await categoriasPanel();
  const valida = categorias.some((c) => c.slug === categoria) ? categoria : "";
  const consulta = new URLSearchParams();
  if (q) consulta.set("q", q);
  if (valida) consulta.set("category", valida);
  const productos = await apiPanel<ProductoEnLista[]>(
    `/admin/products?${consulta}`,
  );
  const enlace = (slug: string) => {
    const params = new URLSearchParams();
    if (slug) params.set("categoria", slug);
    if (q) params.set("q", q);
    const texto = params.toString();
    return texto ? `/panel/productos?${texto}` : "/panel/productos";
  };

  return (
    <>
      {borrado && (
        <p
          role="status"
          className="mt-6 rounded-lg border bg-card px-4 py-3 text-sm"
        >
          Producto borrado.
        </p>
      )}
      <div className="mt-6 flex flex-col gap-4">
        <Form
          action="/panel/productos"
          role="search"
          className="flex gap-2 sm:max-w-sm"
        >
          {valida && <input type="hidden" name="categoria" value={valida} />}
          <label htmlFor="buscar-producto" className="sr-only">
            Buscar productos
          </label>
          <Input
            id="buscar-producto"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Buscar por nombre u origen"
            className="h-11"
          />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Buscar"
          >
            <Search aria-hidden="true" />
          </Button>
        </Form>
        <nav
          aria-label="Filtrar por categoría"
          className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4"
        >
          <ul className="flex gap-2">
            {[{ slug: "", name: "Todos" }, ...categorias].map((c) => (
              <li key={c.slug} className="shrink-0">
                <Link
                  href={enlace(c.slug)}
                  aria-current={valida === c.slug ? "true" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
                    valida === c.slug
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card hover:bg-muted",
                  )}
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {productos.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <p className="font-medium">No hay productos con estos filtros.</p>
          <Link
            href="/panel/productos"
            className="mt-2 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ver todos
          </Link>
        </div>
      ) : (
        <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card">
          {productos.map((producto) => (
            <li key={producto.id}>
              <Link
                href={`/panel/productos/${producto.id}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5"
              >
                {producto.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- la sirve la API con caché larga
                  <img
                    src={urlImagen(producto.image)}
                    alt=""
                    width={56}
                    height={56}
                    loading="lazy"
                    className="size-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">
                    Sin foto
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {producto.name}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {producto.category.name} ·{" "}
                    {producto.priceFromCents === null
                      ? "sin precio"
                      : producto.priceFromCents === producto.priceToCents
                        ? precioCorto(producto.priceFromCents)
                        : `${precioCorto(producto.priceFromCents)} a ${precioCorto(producto.priceToCents!)}`}{" "}
                    · {plural(producto.variantCount, "variante", "variantes")}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {!producto.visible && (
                      <Etiqueta clase="bg-muted text-muted-foreground">
                        {producto.active
                          ? "Sin variantes a la venta"
                          : "No se vende"}
                      </Etiqueta>
                    )}
                    {producto.featured && (
                      <Etiqueta clase="bg-secondary text-secondary-foreground">
                        Destacado
                      </Etiqueta>
                    )}
                    {producto.visible && producto.lowStockCount > 0 && (
                      <Etiqueta clase="bg-amber-100 text-amber-900">
                        {plural(
                          producto.lowStockCount,
                          "variante",
                          "variantes",
                        )}{" "}
                        con poco stock
                      </Etiqueta>
                    )}
                  </span>
                </span>
                <span className="hidden shrink-0 text-right sm:block">
                  <span className="block font-semibold tabular-nums">
                    {producto.stock}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    en stock
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Etiqueta({
  clase,
  children,
}: {
  clase: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", clase)}
    >
      {children}
    </span>
  );
}
