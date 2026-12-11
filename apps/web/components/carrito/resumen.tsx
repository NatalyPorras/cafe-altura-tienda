import { precio, precioCorto } from "@/lib/formato";
import { ENVIO_GRATIS_DESDE } from "@/lib/tienda";

/** Subtotal, envío y total, con cuánto falta para el envío gratis. */
export function Resumen({
  subtotal,
  envio,
  total,
}: {
  subtotal: number;
  envio: number;
  total: number;
}) {
  const falta = ENVIO_GRATIS_DESDE - subtotal;
  const avance = Math.min(subtotal / ENVIO_GRATIS_DESDE, 1);

  return (
    <div>
      <div className="rounded-lg bg-muted p-3">
        <p className="text-sm">
          {falta > 0 ? (
            <>
              Te faltan <strong>{precio(falta)}</strong> para el envío gratis.
            </>
          ) : (
            <strong>¡Tu envío es gratis!</strong>
          )}
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"
          role="progressbar"
          aria-label={`Avance hacia el envío gratis desde ${precioCorto(ENVIO_GRATIS_DESDE)}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(avance * 100)}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
            style={{ width: `${avance * 100}%` }}
          />
        </div>
      </div>
      <dl className="mt-4 grid gap-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular-nums">{precio(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Envío</dt>
          <dd className="tabular-nums">{envio ? precio(envio) : "Gratis"}</dd>
        </div>
        <div className="mt-1 flex justify-between border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{precio(total)}</dd>
        </div>
      </dl>
    </div>
  );
}
