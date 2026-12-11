import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { FormularioProducto } from "@/components/panel/productos/formulario-producto";
import { categoriasPanel } from "@/lib/panel/categorias";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function PaginaNuevoProducto() {
  return (
    <PaginaPanel>
      <Link
        href="/panel/productos"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Productos
      </Link>
      <div className="mt-2">
        <Encabezado
          titulo="Nuevo producto"
          descripcion="Después de crearlo agregas sus variantes, precios, stock y fotos."
        />
      </div>
      <section className="mt-8 max-w-3xl rounded-xl border bg-card p-5 sm:p-6">
        <Suspense fallback={<EsqueletoPagina />}>
          <Formulario />
        </Suspense>
      </section>
    </PaginaPanel>
  );
}

async function Formulario() {
  return <FormularioProducto categorias={await categoriasPanel()} />;
}
