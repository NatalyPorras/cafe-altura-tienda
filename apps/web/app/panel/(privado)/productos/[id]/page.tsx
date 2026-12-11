import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { BorrarProducto } from "@/components/panel/productos/borrar-producto";
import { FormularioProducto } from "@/components/panel/productos/formulario-producto";
import { Fotos } from "@/components/panel/productos/fotos";
import { Variantes } from "@/components/panel/productos/variantes";
import { Button } from "@/components/ui/button";
import { ErrorApi } from "@/lib/api";
import { categoriasPanel } from "@/lib/panel/categorias";
import { apiPanel } from "@/lib/panel/sesion";
import type { ProductoPanel } from "@/lib/panel/tipos";

export const metadata: Metadata = { title: "Producto" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PaginaProducto({
  params,
  searchParams,
}: PageProps<"/panel/productos/[id]">) {
  return (
    <PaginaPanel>
      <Link
        href="/panel/productos"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Productos
      </Link>
      <Suspense fallback={<EsqueletoPagina />}>
        {Promise.all([params, searchParams]).then(([{ id }, busqueda]) => (
          <EditarProducto id={id} nuevo={busqueda.nuevo === "1"} />
        ))}
      </Suspense>
    </PaginaPanel>
  );
}

async function EditarProducto({ id, nuevo }: { id: string; nuevo: boolean }) {
  if (!UUID.test(id)) notFound();
  let producto: ProductoPanel;
  try {
    producto = await apiPanel<ProductoPanel>(`/admin/products/${id}`);
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) notFound();
    throw error;
  }
  const categorias = await categoriasPanel();
  const vendido = producto.variants.some((v) => v.orderCount > 0);

  return (
    <>
      <div className="mt-2">
        <Encabezado
          titulo={producto.name}
          descripcion={
            producto.visible
              ? "Se ve en la tienda."
              : producto.active
                ? "No se ve en la tienda: le falta una variante a la venta."
                : "No se ve en la tienda: está apagado."
          }
        >
          {producto.visible && (
            <Button asChild variant="outline">
              <a href={`/producto/${producto.slug}`} target="_blank">
                Ver en la tienda
                <ExternalLink aria-hidden="true" />
                <span className="sr-only">(se abre en otra pestaña)</span>
              </a>
            </Button>
          )}
        </Encabezado>
      </div>

      {nuevo && producto.variants.length === 0 && (
        <p
          role="status"
          className="mt-6 rounded-lg border border-primary/30 bg-secondary px-4 py-3 text-sm"
        >
          Producto creado. Ahora agrégale una variante con su precio y stock, y
          una foto.
        </p>
      )}

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-2">
        <section
          id="variantes"
          className="min-w-0 scroll-mt-20 rounded-xl border bg-card xl:order-2"
        >
          <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
            Variantes, precios y stock
          </h2>
          <Variantes productoId={producto.id} variantes={producto.variants} />
        </section>

        <section className="min-w-0 rounded-xl border bg-card xl:order-1 xl:row-span-2">
          <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
            Datos
          </h2>
          <div className="p-5">
            <FormularioProducto
              // Si cambian los datos guardados, el formulario arranca de nuevo.
              key={producto.updatedAt}
              producto={producto}
              categorias={categorias}
            />
          </div>
        </section>

        <section className="min-w-0 rounded-xl border bg-card xl:order-3">
          <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
            Fotos
          </h2>
          <Fotos
            productoId={producto.id}
            nombre={producto.name}
            fotos={producto.images}
          />
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-destructive/30 bg-card p-5">
        <h2 className="font-sans text-base font-semibold">Borrar producto</h2>
        {vendido ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Ya tiene pedidos, así que no se puede borrar: los pedidos lo
            necesitan. Para sacarlo de la tienda, apaga «A la venta».
          </p>
        ) : (
          <>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Todavía no tiene pedidos. Se borra con sus variantes y fotos.
            </p>
            <BorrarProducto id={producto.id} nombre={producto.name} />
          </>
        )}
      </section>
    </>
  );
}
