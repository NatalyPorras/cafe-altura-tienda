import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioCheckout } from "@/components/checkout/formulario-checkout";
import { type ModoPago, pedir } from "@/lib/api";

export const metadata: Metadata = {
  title: "Datos de envío y pago",
  robots: { index: false, follow: false },
};

export default function Checkout() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <h1 className="text-4xl font-bold">Datos de envío</h1>
      <p className="mt-2 text-muted-foreground">
        Después pasas a la página de pago.
      </p>
      <Suspense
        fallback={
          <div className="mt-8 h-96 animate-pulse rounded-xl bg-muted" />
        }
      >
        <ConModoDePago />
      </Suspense>
    </div>
  );
}

async function ConModoDePago() {
  // Si la API no responde, el formulario igual se puede llenar.
  const { mode } = await pedir<{ mode: ModoPago }>("/checkout/mode", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => ({ mode: "off" as const }));
  return <FormularioCheckout modo={mode} />;
}
