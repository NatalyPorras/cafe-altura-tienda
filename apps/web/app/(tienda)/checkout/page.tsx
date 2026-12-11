import type { Metadata } from "next";
import { FormularioCheckout } from "@/components/checkout/formulario-checkout";

export const metadata: Metadata = {
  title: "Datos de envío y pago",
  robots: { index: false, follow: false },
};

export default function Checkout() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <h1 className="text-4xl font-bold">Datos de envío</h1>
      <p className="mt-2 text-muted-foreground">
        Después pagas en la página segura de Stripe.
      </p>
      <FormularioCheckout />
    </div>
  );
}
