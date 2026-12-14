import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ModoPago } from "@/lib/api";

/** Antes de llenar los datos: que es una demo y cómo se paga. */
export function AvisoPrueba({
  modo,
  alUsarEjemplo,
}: {
  modo: ModoPago;
  alUsarEjemplo: () => void;
}) {
  return (
    <div className="rounded-xl border border-cereza/30 bg-cereza/5 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <CreditCard className="size-4 text-cereza" aria-hidden="true" />
        Compra de prueba: no se cobra dinero real
      </p>
      <p className="mt-2 text-muted-foreground">
        {modo === "stripe" ? (
          <>
            Stripe está en modo prueba: paga con la tarjeta{" "}
            <strong className="text-foreground">4242 4242 4242 4242</strong>,
            cualquier fecha futura y cualquier CVC de 3 cifras.
          </>
        ) : modo === "demo" ? (
          "El pago es simulado y no te pedirá una tarjeta."
        ) : (
          "Es una tienda de demostración de una marca inventada."
        )}{" "}
        <strong className="text-foreground">No pongas datos reales:</strong> el
        panel de la demo es público y ahí se ven los pedidos.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        onClick={alUsarEjemplo}
      >
        Llenar con datos de ejemplo
      </Button>
    </div>
  );
}
