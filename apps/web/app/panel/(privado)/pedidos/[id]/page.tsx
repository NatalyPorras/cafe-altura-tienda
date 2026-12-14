import { ArrowLeft, Mail, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CambiarEstado } from "@/components/panel/cambiar-estado";
import {
  Encabezado,
  EsqueletoPagina,
  PaginaPanel,
} from "@/components/panel/encabezado";
import { EtiquetaEstado } from "@/components/panel/estado-pedido";
import { ErrorApi } from "@/lib/api";
import { fechaHoraLarga, precio } from "@/lib/formato";
import { ESTADOS, PASOS } from "@/lib/panel/estados";
import { apiPanel } from "@/lib/panel/sesion";
import type { EstadoPreparacion, PedidoPanel } from "@/lib/panel/tipos";

export const metadata: Metadata = { title: "Pedido" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PaginaPedido({
  params,
}: PageProps<"/panel/pedidos/[id]">) {
  return (
    <PaginaPanel>
      <Link
        href="/panel/pedidos"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Pedidos
      </Link>
      <Suspense fallback={<EsqueletoPagina />}>
        {params.then(({ id }) => (
          <DetallePedido id={id} />
        ))}
      </Suspense>
    </PaginaPanel>
  );
}

async function DetallePedido({ id }: { id: string }) {
  if (!UUID.test(id)) notFound();
  let pedido: PedidoPanel;
  try {
    pedido = await apiPanel<PedidoPanel>(`/orders/${id}`);
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) notFound();
    throw error;
  }
  const pagado = PASOS.includes(pedido.status as EstadoPreparacion);
  const whatsapp = `https://wa.me/51${pedido.customerPhone.replace(/\D/g, "").replace(/^51(?=\d{9}$)/, "")}`;

  return (
    <>
      <div className="mt-2">
        <Encabezado
          titulo={`Pedido ${pedido.number}`}
          descripcion={`Hecho el ${fechaHoraLarga(pedido.createdAt)}`}
        >
          <EtiquetaEstado
            estado={pedido.status}
            className="px-3 py-1 text-sm"
          />
        </Encabezado>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="grid content-start gap-6 lg:col-span-3">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-sans text-base font-semibold">Estado</h2>
            <div className="mt-4">
              {pagado ? (
                <CambiarEstado
                  id={pedido.id}
                  estado={pedido.status as EstadoPreparacion}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {ESTADOS[pedido.status].ayuda}{" "}
                  {pedido.status === "PENDING"
                    ? "Pasa a «Pagado» solo cuando se confirma el pago; desde el panel no se puede cambiar."
                    : "No se puede preparar ni enviar."}
                </p>
              )}
              {pedido.paidAt && (
                <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                  Pagado el {fechaHoraLarga(pedido.paidAt)}
                  {pedido.payment === "stripe" &&
                    " con Stripe (modo de prueba)."}
                  {pedido.payment === "demo" && " con el pago de demostración."}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border bg-card">
            <h2 className="border-b px-5 py-4 font-sans text-base font-semibold">
              Productos
            </h2>
            <ul className="divide-y">
              {pedido.items.map((item) => (
                <li key={item.id} className="flex gap-4 px-5 py-3">
                  <span className="w-8 shrink-0 font-semibold tabular-nums">
                    {item.quantity}×
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/panel/productos/${item.productId}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <span className="block text-sm text-muted-foreground">
                      {item.variantName} · {item.sku} ·{" "}
                      {precio(item.unitPriceCents)} c/u
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {precio(item.unitPriceCents * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="grid gap-1 border-t px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{precio(pedido.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Envío</dt>
                <dd className="tabular-nums">
                  {pedido.shippingCents
                    ? precio(pedido.shippingCents)
                    : "Gratis"}
                </dd>
              </div>
              <div className="mt-1 flex justify-between text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{precio(pedido.totalCents)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="self-start rounded-xl border bg-card p-5 lg:col-span-2">
          <h2 className="font-sans text-base font-semibold">Cliente y envío</h2>
          <p className="mt-3 text-lg font-semibold">{pedido.customerName}</p>
          <ul className="mt-2 grid gap-1 text-sm">
            <li>
              <a
                href={`mailto:${pedido.customerEmail}`}
                className="inline-flex min-h-9 items-center gap-2 text-primary underline-offset-4 hover:underline"
              >
                <Mail aria-hidden="true" className="size-4" />
                {pedido.customerEmail}
              </a>
            </li>
            <li>
              <a
                href={`tel:${pedido.customerPhone.replace(/\s/g, "")}`}
                className="inline-flex min-h-9 items-center gap-2 text-primary underline-offset-4 hover:underline"
              >
                <Phone aria-hidden="true" className="size-4" />
                {pedido.customerPhone}
              </a>
            </li>
            <li>
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-2 text-primary underline-offset-4 hover:underline"
              >
                <MessageCircle aria-hidden="true" className="size-4" />
                Escribir por WhatsApp
              </a>
            </li>
          </ul>
          <div className="mt-4 border-t pt-4 text-sm">
            <p className="text-muted-foreground">Dirección de envío</p>
            <p className="mt-1 font-medium">{pedido.address}</p>
            <p>
              {pedido.district}, {pedido.city}
            </p>
            {pedido.reference && (
              <p className="mt-2 text-muted-foreground">
                Referencia: {pedido.reference}
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
