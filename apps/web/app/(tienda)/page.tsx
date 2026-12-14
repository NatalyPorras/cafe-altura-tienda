import { ArrowRight, Flame, ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import { OPEN_GRAPH } from "@/lib/metadatos";
import Link from "next/link";
import { AvisoSinConexion } from "@/components/aviso-sin-conexion";
import { TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { Button } from "@/components/ui/button";
import type { ProductoResumen } from "@/lib/api";
import { categorias, productos } from "@/lib/catalogo";
import { origen, plural, precioCorto } from "@/lib/formato";
import { ENVIO_CENTIMOS, ENVIO_GRATIS_DESDE } from "@/lib/tienda";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...OPEN_GRAPH, url: "/" },
};

async function datosPortada() {
  try {
    const [todos, cats] = await Promise.all([productos({}), categorias()]);
    return { todos, cats };
  } catch {
    return null;
  }
}

/** Altura en metros del texto de origen: "Jaén, Cajamarca · 1 600 m". */
function altura(producto: ProductoResumen) {
  const match = producto.origin?.match(/·\s*([\d\s]+)\s*m$/);
  return match ? Number(match[1].replace(/\s/g, "")) : null;
}

export default async function Inicio() {
  const datos = await datosPortada();
  const destacados = datos?.todos.filter((p) => p.featured).slice(0, 4) ?? [];
  const origenes =
    datos?.todos
      .filter((p) => p.category.slug === "cafe-en-grano" || p.slug === "jaen")
      .map((p) => ({ producto: p, metros: altura(p) }))
      .filter((o): o is { producto: ProductoResumen; metros: number } =>
        Boolean(o.metros),
      )
      .sort((a, b) => b.metros - a.metros) ?? [];

  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div>
            <p className="text-sm font-semibold tracking-[0.18em] text-cereza uppercase">
              Café peruano de especialidad
            </p>
            <h1 className="mt-3 text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl">
              Café de altura, tostado cada semana
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Granos de seis regiones del Perú, cultivados entre{" "}
              {"1\u00a0500 y 1\u00a0900\u00a0metros"}. Los tostamos los martes
              en Lima y te los enviamos a todo el país.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/tienda?categoria=cafe-en-grano">
                  Comprar café <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/tienda?categoria=accesorios">Ver accesorios</Link>
              </Button>
            </div>
          </div>
          <Montanas />
        </div>
      </section>

      <section aria-label="Cómo compras" className="border-b bg-card">
        <ul className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          <Beneficio
            icono={<Truck aria-hidden="true" />}
            titulo="Envío a todo el Perú"
            texto={`${precioCorto(ENVIO_CENTIMOS)}, o gratis desde ${precioCorto(ENVIO_GRATIS_DESDE)}. Llega en 1 a 3 días hábiles.`}
          />
          <Beneficio
            icono={<Flame aria-hidden="true" />}
            titulo="Tostado fresco"
            texto="Tostamos cada martes y despachamos en bolsas con válvula."
          />
          <Beneficio
            icono={<ShieldCheck aria-hidden="true" />}
            titulo="Pago de prueba"
            texto="Es una tienda de demostración: prueba la compra completa, no se cobra dinero."
          />
        </ul>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {!datos ? (
          <div className="py-16">
            <AvisoSinConexion />
          </div>
        ) : (
          <>
            <section aria-labelledby="favoritos" className="py-16">
              <div className="flex items-end justify-between gap-4">
                <h2 id="favoritos" className="text-3xl font-bold sm:text-4xl">
                  Los favoritos de la casa
                </h2>
                <Link
                  href="/tienda"
                  className="hidden min-h-11 items-center gap-1 font-semibold text-primary hover:underline sm:inline-flex"
                >
                  Ver todo <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
                {destacados.map((producto, i) => (
                  <TarjetaProducto
                    key={producto.id}
                    producto={producto}
                    prioridad={i < 2}
                  />
                ))}
              </div>
            </section>

            <section
              aria-labelledby="origenes"
              className="grid gap-10 border-t py-16 md:grid-cols-[1fr_1.4fr]"
            >
              <div>
                <h2 id="origenes" className="text-3xl font-bold sm:text-4xl">
                  Mientras más alto, más dulce
                </h2>
                <p className="mt-4 text-muted-foreground">
                  En la altura el grano madura despacio y gana azúcar. Cada
                  bolsa dice de qué finca viene y a cuántos metros creció.
                </p>
              </div>
              <ol className="grid gap-3">
                {origenes.map(({ producto, metros }) => (
                  <li key={producto.id}>
                    <Link
                      href={`/producto/${producto.slug}`}
                      className="group grid gap-1 rounded-lg p-2 hover:bg-muted"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold group-hover:underline">
                          {producto.name}
                        </span>
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {origen(
                            producto.origin?.split("·").pop()?.trim() ?? "",
                          )}
                        </span>
                      </span>
                      <span
                        className="h-2 rounded-full bg-primary/85"
                        style={{
                          width: `${((metros - 1200) / (2000 - 1200)) * 100}%`,
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-sm text-muted-foreground">
                        {producto.notes}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="categorias" className="border-t py-16">
              <h2 id="categorias" className="text-3xl font-bold sm:text-4xl">
                Encuentra lo tuyo
              </h2>
              <ul className="mt-8 grid gap-4 sm:grid-cols-3">
                {datos.cats.map((categoria) => (
                  <li key={categoria.id}>
                    <Link
                      href={`/tienda?categoria=${categoria.slug}`}
                      className="flex min-h-28 flex-col justify-between rounded-xl border bg-card p-5 transition-colors hover:border-primary"
                    >
                      <span className="font-heading text-xl font-semibold">
                        {categoria.name}
                      </span>
                      <span className="flex items-center justify-between text-sm text-muted-foreground">
                        {plural(
                          categoria.productCount,
                          "producto",
                          "productos",
                        )}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </>
  );
}

function Beneficio({
  icono,
  titulo,
  texto,
}: {
  icono: React.ReactNode;
  titulo: string;
  texto: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary [&_svg]:size-5">
        {icono}
      </span>
      <div>
        <p className="font-semibold">{titulo}</p>
        <p className="text-sm text-muted-foreground">{texto}</p>
      </div>
    </li>
  );
}

/** Los Andes en curvas de nivel, con las alturas de las fincas. */
function Montanas() {
  return (
    <svg
      viewBox="0 0 480 380"
      className="w-full"
      role="img"
      aria-label="Ilustración de montañas andinas con las alturas de cultivo: 1 500, 1 700 y 1 900 metros"
    >
      <defs>
        <clipPath id="marco-montanas">
          <rect width="480" height="380" rx="24" />
        </clipPath>
      </defs>
      <g clipPath="url(#marco-montanas)">
        <rect width="480" height="380" fill="var(--primary)" />
        <g fill="none" stroke="var(--primary-foreground)" strokeOpacity="0.14">
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${300 - i * 22} C 90 ${250 - i * 24}, 150 ${300 - i * 20}, 240 ${240 - i * 22} S 400 ${290 - i * 22}, 480 ${230 - i * 20}`}
              strokeWidth="1.5"
            />
          ))}
        </g>
        <path
          d="M0 380V270l70-60 50 30 90-130 60 70 50-50 70 80 90-40v210Z"
          fill="oklch(0.31 0.055 158)"
        />
        <path
          d="M0 380v-70l90-40 80 35 110-75 90 60 110-30v120Z"
          fill="oklch(0.26 0.045 155)"
        />
        <path
          d="M210 110 236 148h-52Z"
          fill="var(--primary-foreground)"
          fillOpacity="0.9"
        />
        {[
          { y: 110, m: "1 900 m", x: 250 },
          { y: 190, m: "1 700 m", x: 330 },
          { y: 245, m: "1 500 m", x: 120 },
        ].map((marca) => (
          <g key={marca.m}>
            <line
              x1={marca.x - 70}
              x2={marca.x + 70}
              y1={marca.y}
              y2={marca.y}
              stroke="var(--primary-foreground)"
              strokeOpacity="0.5"
              strokeDasharray="4 6"
            />
            <rect
              x={marca.x + 10}
              y={marca.y - 26}
              width="76"
              height="22"
              rx="11"
              fill="var(--background)"
            />
            <text
              x={marca.x + 48}
              y={marca.y - 11}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="var(--foreground)"
              fontFamily="var(--fuente-texto), sans-serif"
            >
              {marca.m}
            </text>
          </g>
        ))}
        {[
          [96, 300],
          [118, 318],
          [380, 318],
          [402, 300],
        ].map(([cx, cy]) => (
          <ellipse
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            rx="7"
            ry="10"
            transform={`rotate(30 ${cx} ${cy})`}
            fill="var(--cereza)"
          />
        ))}
      </g>
    </svg>
  );
}
