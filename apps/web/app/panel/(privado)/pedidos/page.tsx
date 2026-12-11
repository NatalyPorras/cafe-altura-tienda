import { cn } from "cn";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { EtiquetaEstado } from "@/components/panel/estado-pedido";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EstadoPedido } from "@/lib/api";
import { fechaHora, plural, precioCorto } from "@/lib/formato";
import { ESTADOS, ORDEN_FILTROS } from "@/lib/panel/estados";
import { apiPanel } from "@/lib/panel/sesion";
import type { ListaPedidos } from "@/lib/panel/tipos";

export const metadata: Metadata = { title: "Pedidos" };

interface Filtro {
  estado?: EstadoPedido;
  q?: string;
  pagina: number;
}

function leerFiltro(params: Record<string, string | string[] | undefined>) {
  const texto = (clave: string) =>
    typeof params[clave] === "string" ? params[clave].trim() : undefined;
  const estado = texto("estado");
  const pagina = Number(texto("pagina"));
  return {
    estado: ORDEN_FILTROS.includes(estado as EstadoPedido)
      ? (estado as EstadoPedido)
      : undefined,
    q: texto("q")?.slice(0, 80) || undefined,
    pagina: Number.isInteger(pagina) && pagina > 1 ? pagina : 1,
  } satisfies Filtro;
}

/** La dirección de la lista con otro filtro. */
function enlace(filtro: Filtro, cambio: Partial<Filtro>) {
  const final = { ...filtro, pagina: 1, ...cambio };
  const params = new URLSearchParams();
  if (final.estado) params.set("estado", final.estado);
  if (final.q) params.set("q", final.q);
  if (final.pagina > 1) params.set("pagina", String(final.pagina));
  const texto = params.toString();
  return texto ? `/panel/pedidos?${texto}` : "/panel/pedidos";
}

export default function PaginaPedidos({
  searchParams,
}: PageProps<"/panel/pedidos">) {
  return (
    <PaginaPanel>
      <Encabezado
        titulo="Pedidos"
        descripcion="Los pedidos pasan a «Pagado» cuando Stripe confirma el pago."
      />
      <Suspense fallback={<EsqueletoPagina />}>
        {searchParams.then((params) => (
          <ListaDePedidos filtro={leerFiltro(params)} />
        ))}
      </Suspense>
    </PaginaPanel>
  );
}

async function ListaDePedidos({ filtro }: { filtro: Filtro }) {
  const consulta = new URLSearchParams();
  if (filtro.estado) consulta.set("status", filtro.estado);
  if (filtro.q) consulta.set("q", filtro.q);
  consulta.set("page", String(filtro.pagina));
  const lista = await apiPanel<ListaPedidos>(`/orders?${consulta}`);
  const todos = Object.values(lista.counts).reduce((a, b) => a + b, 0);
  const paginas = Math.max(1, Math.ceil(lista.total / lista.pageSize));

  return (
    <>
      <div className="mt-6 flex flex-col gap-4">
        <Form
          action="/panel/pedidos"
          role="search"
          className="flex gap-2 sm:max-w-sm"
        >
          {filtro.estado && (
            <input type="hidden" name="estado" value={filtro.estado} />
          )}
          <label htmlFor="buscar-pedido" className="sr-only">
            Buscar por número, nombre o correo
          </label>
          <Input
            id="buscar-pedido"
            name="q"
            type="search"
            defaultValue={filtro.q}
            placeholder="N.º de pedido, nombre o correo"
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
          aria-label="Filtrar por estado"
          className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4"
        >
          <ul className="flex gap-2">
            <Chip
              href={enlace(filtro, { estado: undefined })}
              activo={!filtro.estado}
            >
              Todos <Cuenta n={todos} />
            </Chip>
            {ORDEN_FILTROS.map((estado) => (
              <Chip
                key={estado}
                href={enlace(filtro, { estado })}
                activo={filtro.estado === estado}
              >
                {ESTADOS[estado].nombre} <Cuenta n={lista.counts[estado]} />
              </Chip>
            ))}
          </ul>
        </nav>
      </div>

      {lista.items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <p className="font-medium">No hay pedidos con estos filtros.</p>
          <Link
            href="/panel/pedidos"
            className="mt-2 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ver todos los pedidos
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border bg-card">
          <table className="block w-full text-sm md:table">
            <caption className="sr-only">
              {plural(lista.total, "pedido", "pedidos")}
            </caption>
            <thead className="hidden border-b text-left text-muted-foreground md:table-header-group">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">
                  Pedido
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Fecha
                </th>
                <th scope="col" className="px-3 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="block divide-y md:table-row-group">
              {lista.items.map((pedido) => (
                <tr
                  key={pedido.id}
                  className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/50 md:table-row md:p-0"
                >
                  <th
                    scope="row"
                    className="text-left font-semibold tabular-nums md:px-5 md:py-3"
                  >
                    <Link
                      href={`/panel/pedidos/${pedido.id}`}
                      className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                    >
                      {pedido.number}
                    </Link>
                  </th>
                  <td className="col-start-1 min-w-0 md:px-3 md:py-3">
                    <span className="block truncate font-medium">
                      {pedido.customerName}
                    </span>
                    <span className="block truncate text-muted-foreground">
                      {pedido.district} ·{" "}
                      {plural(pedido.units, "unidad", "unidades")}
                    </span>
                  </td>
                  <td className="col-start-1 text-muted-foreground md:px-3 md:py-3 md:whitespace-nowrap">
                    {fechaHora(pedido.createdAt)}
                  </td>
                  <td className="col-start-2 row-start-1 text-right md:px-3 md:py-3 md:text-left">
                    <EtiquetaEstado estado={pedido.status} />
                  </td>
                  <td className="col-start-2 row-start-2 text-right font-semibold tabular-nums md:px-5 md:py-3">
                    {precioCorto(pedido.totalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav
          aria-label="Páginas"
          className="mt-4 flex items-center justify-between gap-4"
        >
          <p className="text-sm text-muted-foreground">
            Página {filtro.pagina} de {paginas}
          </p>
          <div className="flex gap-2">
            {filtro.pagina > 1 ? (
              <Button asChild variant="outline">
                <Link href={enlace(filtro, { pagina: filtro.pagina - 1 })}>
                  <ChevronLeft aria-hidden="true" />
                  Anterior
                </Link>
              </Button>
            ) : null}
            {filtro.pagina < paginas ? (
              <Button asChild variant="outline">
                <Link href={enlace(filtro, { pagina: filtro.pagina + 1 })}>
                  Siguiente
                  <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        </nav>
      )}
    </>
  );
}

function Chip({
  href,
  activo,
  children,
}: {
  href: string;
  activo: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        aria-current={activo ? "true" : undefined}
        className={cn(
          "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
          activo
            ? "border-primary bg-primary text-primary-foreground"
            : "bg-card hover:bg-muted",
        )}
      >
        {children}
      </Link>
    </li>
  );
}

function Cuenta({ n }: { n: number }) {
  return <span className="tabular-nums opacity-70">{n}</span>;
}
