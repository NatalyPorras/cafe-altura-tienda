import { ChevronLeft, Mountain, Coffee } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AvisoSinConexion } from "@/components/aviso-sin-conexion";
import { Comprar } from "@/components/producto/comprar";
import { FotoProducto } from "@/components/producto/foto-producto";
import { urlImagen, type Producto } from "@/lib/api";
import { producto as obtenerProducto } from "@/lib/catalogo";
import { origen, precioCorto } from "@/lib/formato";
import { OPEN_GRAPH } from "@/lib/metadatos";
import { ENVIO_GRATIS_DESDE, TIENDA, URL_SITIO } from "@/lib/tienda";

export async function generateMetadata({
  params,
}: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const producto = await obtenerProducto(slug).catch(() => null);
  if (!producto) return { title: "Producto no encontrado" };
  const completa = [producto.notes, producto.origin, producto.description]
    .filter(Boolean)
    .join(". ");
  const descripcion = recortar(completa, 160);
  const ruta = `/producto/${producto.slug}`;
  return {
    title: producto.name,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      ...OPEN_GRAPH,
      url: ruta,
      title: `${producto.name} · ${TIENDA.nombre}`,
      description: descripcion,
      images: producto.images[0]
        ? [{ url: urlImagen(producto.images[0]), alt: producto.images[0].alt }]
        : OPEN_GRAPH.images,
    },
  };
}

export default function PaginaProducto({
  params,
}: PageProps<"/producto/[slug]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6">
      <Suspense fallback={<Cargando />}>
        {params.then(({ slug }) => (
          <Detalle slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function Detalle({ slug }: { slug: string }) {
  let producto: Producto | null;
  try {
    producto = await obtenerProducto(slug);
  } catch {
    return <AvisoSinConexion />;
  }
  if (!producto) notFound();

  const [principal, ...resto] = producto.images;
  const esCafe = producto.category.slug !== "accesorios";

  return (
    <>
      <script
        type="application/ld+json"
        // Datos del producto para buscadores (precio y stock en los resultados).
        dangerouslySetInnerHTML={{ __html: datosEstructurados(producto) }}
      />
      <nav aria-label="Ruta" className="text-sm">
        <Link
          href={`/tienda?categoria=${producto.category.slug}`}
          className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {producto.category.name}
        </Link>
      </nav>

      <div className="mt-2 grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="grid gap-3">
          <div className="aspect-square overflow-hidden rounded-2xl bg-muted">
            <FotoProducto
              imagen={principal ?? null}
              nombre={producto.name}
              categoria={producto.category.slug}
              prioridad
              tamanos="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          {resto.length > 0 && (
            <div className="grid grid-cols-4 gap-3">
              {resto.map((imagen) => (
                <div
                  key={imagen.url}
                  className="aspect-square overflow-hidden rounded-lg bg-muted"
                >
                  <FotoProducto
                    imagen={imagen}
                    nombre={producto.name}
                    categoria={producto.category.slug}
                    tamanos="12vw"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {producto.origin && (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-cereza">
              <Mountain className="size-4" aria-hidden="true" />
              {origen(producto.origin)}
            </p>
          )}
          <h1 className="mt-2 text-4xl leading-tight font-bold sm:text-5xl">
            {producto.name}
          </h1>
          {producto.notes && (
            <p className="mt-3 flex items-center gap-2 text-lg text-muted-foreground">
              {esCafe && <Coffee className="size-5" aria-hidden="true" />}
              Notas de {producto.notes.toLowerCase()}
            </p>
          )}

          <div className="mt-6 border-t pt-6">
            <Comprar producto={producto} />
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            Envío gratis en compras desde {precioCorto(ENVIO_GRATIS_DESDE)}.
          </p>

          <div className="mt-8 border-t pt-6">
            <h2 className="text-lg font-semibold">Sobre este producto</h2>
            <div className="mt-2 grid gap-3 leading-relaxed text-muted-foreground">
              {producto.description.split(/\n+/).map((parrafo, i) => (
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Cargando() {
  return (
    <div
      className="mt-12 grid gap-8 md:grid-cols-2"
      aria-label="Cargando el producto"
    >
      <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
      <div className="grid content-start gap-4">
        <div className="h-5 w-40 animate-pulse rounded bg-muted" />
        <div className="h-12 w-3/4 animate-pulse rounded-lg bg-muted" />
        <div className="h-10 w-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

/** Schema.org Product: el precio va en soles, desde la variante más barata. */
function datosEstructurados(producto: Producto) {
  const precios = producto.variants.map((v) => v.priceCents / 100);
  const datos = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.name,
    description: producto.description,
    category: producto.category.name,
    image: producto.images.map((imagen) => urlImagen(imagen)),
    brand: { "@type": "Brand", name: TIENDA.nombre },
    url: `${URL_SITIO}/producto/${producto.slug}`,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "PEN",
      lowPrice: Math.min(...precios).toFixed(2),
      highPrice: Math.max(...precios).toFixed(2),
      offerCount: producto.variants.length,
      availability: producto.variants.some((v) => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };
  // Sin "<" crudo: así el texto nunca puede cerrar la etiqueta <script>.
  return JSON.stringify(datos).replace(/</g, "\\u003c");
}

/** Corta el texto sin partir palabras, para la descripción de buscadores. */
function recortar(texto: string, maximo: number) {
  if (texto.length <= maximo) return texto;
  const corte = texto.slice(0, maximo - 1);
  return `${corte.slice(0, corte.lastIndexOf(" ")).replace(/[.,;:·\s]+$/, "")}…`;
}
