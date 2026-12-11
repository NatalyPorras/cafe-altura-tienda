import {
  AlertTriangle,
  ArrowRight,
  PackageCheck,
  ReceiptText,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { EtiquetaEstado } from "@/components/panel/estado-pedido";
import { GraficoVentas } from "@/components/panel/grafico-ventas";
import { Button } from "@/components/ui/button";
import {
  diaEnPalabras,
  fechaHora,
  mesDe,
  plural,
  precioCorto,
} from "@/lib/formato";
import { apiPanel, usuarioActual } from "@/lib/panel/sesion";
import type { Resumen } from "@/lib/panel/tipos";

export const metadata: Metadata = { title: "Resumen" };

export default function PaginaResumen() {
  return (
    <PaginaPanel>
      <Suspense
        fallback={
          <>
            <Encabezado titulo="Resumen" />
            <EsqueletoPagina />
          </>
        }
      >
        <ContenidoResumen />
      </Suspense>
    </PaginaPanel>
  );
}

async function ContenidoResumen() {
  // Depende de la fecha y de los pedidos: se calcula en cada visita.
  await connection();
  const [usuario, resumen] = await Promise.all([
    usuarioActual(),
    apiPanel<Resumen>("/dashboard/summary"),
  ]);
  const { month: mes } = resumen;
  const nombreMes = mesDe(resumen.today);

  return (
    <>
      <Encabezado
        titulo={`Hola, ${usuario.name.split(" ")[0]}`}
        descripcion={diaEnPalabras(resumen.today)}
      >
        <Button asChild>
          <Link href="/panel/pedidos?estado=PAID">
            Pedidos por preparar
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </Encabezado>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          icono={<Wallet aria-hidden="true" />}
          titulo={`Ventas de ${nombreMes}`}
          valor={precioCorto(mes.salesCents)}
          detalle={
            mes.previousSalesCents
              ? `El mes pasado: ${precioCorto(mes.previousSalesCents)} en total`
              : "Suma los pedidos pagados del mes"
          }
        />
        <Indicador
          icono={<ReceiptText aria-hidden="true" />}
          titulo={`Pedidos de ${nombreMes}`}
          valor={String(mes.orders)}
          detalle={
            mes.orders
              ? `Ticket promedio de ${precioCorto(mes.averageCents)}`
              : "Aún no hay pedidos pagados este mes"
          }
        />
        <Indicador
          icono={<PackageCheck aria-hidden="true" />}
          titulo="Por preparar"
          valor={String(resumen.toPrepare)}
          detalle={`${plural(resumen.shipped, "enviado", "enviados")} en camino${resumen.awaitingPayment ? ` · ${resumen.awaitingPayment} esperando pago` : ""}`}
          href="/panel/pedidos?estado=PAID"
        />
        <Indicador
          icono={<AlertTriangle aria-hidden="true" />}
          titulo="Variantes con poco stock"
          valor={String(resumen.lowStock.length)}
          detalle={`Con ${resumen.lowStockThreshold} unidades o menos`}
          href="#poco-stock"
          alerta={resumen.lowStock.some((v) => v.stock === 0)}
        />
      </ul>

      <section className="mt-8 rounded-xl border bg-card">
        <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
          Ventas de los últimos {resumen.dailySales.length} días
        </h2>
        <GraficoVentas dias={resumen.dailySales} />
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-5">
        <section className="rounded-xl border bg-card xl:col-span-3">
          <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
            <h2 className="font-sans text-base font-semibold">
              Últimos pedidos pagados
            </h2>
            <Link
              href="/panel/pedidos"
              className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Ver todos
            </Link>
          </div>
          {resumen.recentOrders.length === 0 ? (
            <p className="px-5 py-8 text-center text-muted-foreground">
              Todavía no hay pedidos pagados.
            </p>
          ) : (
            <ul className="divide-y">
              {resumen.recentOrders.map((pedido) => (
                <li key={pedido.id}>
                  <Link
                    href={`/panel/pedidos/${pedido.id}`}
                    className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/60"
                  >
                    <span className="w-14 shrink-0 font-semibold tabular-nums">
                      {pedido.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {pedido.customerName}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {fechaHora(pedido.paidAt)}
                      </span>
                    </span>
                    <span className="hidden sm:block">
                      <EtiquetaEstado estado={pedido.status} />
                    </span>
                    <span className="w-20 shrink-0 text-right font-semibold tabular-nums">
                      {precioCorto(pedido.totalCents)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          id="poco-stock"
          className="scroll-mt-20 rounded-xl border bg-card xl:col-span-2"
        >
          <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
            Poco stock
          </h2>
          {resumen.lowStock.length === 0 ? (
            <p className="px-5 py-8 text-center text-muted-foreground">
              Todo tiene más de {resumen.lowStockThreshold} unidades.
            </p>
          ) : (
            <ul className="divide-y">
              {resumen.lowStock.map((variante) => (
                <li key={variante.id}>
                  <Link
                    href={`/panel/productos/${variante.productId}#variantes`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {variante.productName}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {variante.name}
                      </span>
                    </span>
                    {variante.stock === 0 ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                        Agotado
                      </span>
                    ) : (
                      <span className="text-sm font-semibold tabular-nums">
                        Quedan {variante.stock}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function Indicador({
  icono,
  titulo,
  valor,
  detalle,
  href,
  alerta = false,
}: {
  icono: React.ReactNode;
  titulo: string;
  valor: string;
  detalle: string;
  href?: string;
  /** Hay algo agotado: el icono se pinta de rojo. */
  alerta?: boolean;
}) {
  const contenido = (
    <>
      <p
        className={`flex items-center gap-2 text-sm font-medium text-muted-foreground [&_svg]:size-4 ${alerta ? "[&_svg]:text-destructive" : "[&_svg]:text-primary"}`}
      >
        {icono}
        {titulo}
      </p>
      <p className="mt-2 font-heading text-4xl font-semibold whitespace-nowrap tabular-nums">
        {valor}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{detalle}</p>
    </>
  );
  return (
    <li className="rounded-xl border bg-card">
      {href ? (
        <Link
          href={href}
          className="block h-full rounded-xl p-5 transition-colors hover:bg-muted/50"
        >
          {contenido}
        </Link>
      ) : (
        <div className="p-5">{contenido}</div>
      )}
    </li>
  );
}
