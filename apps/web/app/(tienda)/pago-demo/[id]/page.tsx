import type { Metadata } from "next";
import { Suspense } from "react";
import { PagoDemo } from "@/components/checkout/pago-demo";

export const metadata: Metadata = {
  title: "Pago de demostración",
  // Cada enlace es privado: no debe aparecer en buscadores.
  robots: { index: false, follow: false },
};

export default function PaginaPagoDemo({
  params,
  searchParams,
}: PageProps<"/pago-demo/[id]">) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-10 pb-16 sm:px-6">
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}
      >
        {Promise.all([params, searchParams]).then(([{ id }, query]) => (
          <PagoDemo
            id={id}
            sesion={
              typeof query.session_id === "string" ? query.session_id : ""
            }
          />
        ))}
      </Suspense>
    </div>
  );
}
