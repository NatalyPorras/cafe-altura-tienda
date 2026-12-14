import type { Confirmacion } from "@/lib/api";
import { precio } from "@/lib/formato";

/** Los productos, el total y la dirección de un pedido ya creado. */
export function DetallePedido({
  pedido,
  pagado = false,
}: {
  pedido: Confirmacion;
  pagado?: boolean;
}) {
  return (
    <div className="mt-8 rounded-xl border bg-card">
      <p className="border-b px-5 py-3 font-semibold">Pedido {pedido.number}</p>
      <ul className="grid gap-2 px-5 py-4 text-sm">
        {pedido.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span>
              {item.quantity} × {item.productName}
              <span className="block text-muted-foreground">
                {item.variantName}
              </span>
            </span>
            <span className="shrink-0 tabular-nums">
              {precio(item.unitPriceCents * item.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-1.5 border-t px-5 py-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular-nums">{precio(pedido.subtotalCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Envío</dt>
          <dd className="tabular-nums">
            {pedido.shippingCents ? precio(pedido.shippingCents) : "Gratis"}
          </dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>{pagado ? "Total pagado" : "Total"}</dt>
          <dd className="tabular-nums">{precio(pedido.totalCents)}</dd>
        </div>
      </dl>
      <div className="border-t px-5 py-4 text-sm">
        <p className="text-muted-foreground">Envío a</p>
        <p className="font-medium">
          {pedido.address}, {pedido.district}, {pedido.city}
        </p>
        {pedido.reference && (
          <p className="text-muted-foreground">{pedido.reference}</p>
        )}
      </div>
    </div>
  );
}
