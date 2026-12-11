import { CreditCard } from "lucide-react";

/** La tarjeta de prueba de Stripe, a la vista en el checkout. */
export function AvisoPrueba() {
  return (
    <div className="rounded-xl border border-cereza/30 bg-cereza/5 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <CreditCard className="size-4 text-cereza" aria-hidden="true" />
        Pago de prueba: no se cobra dinero real
      </p>
      <p className="mt-2 text-muted-foreground">
        Es una tienda de demostración con Stripe en modo prueba. Paga con la
        tarjeta <strong className="text-foreground">4242 4242 4242 4242</strong>
        , cualquier fecha futura y cualquier CVC de 3 cifras.
      </p>
    </div>
  );
}
