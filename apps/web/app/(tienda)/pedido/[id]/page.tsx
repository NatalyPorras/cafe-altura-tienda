import type { Metadata } from "next";
import { Suspense } from "react";
import { EstadoPedido } from "@/components/checkout/estado-pedido";

export const metadata: Metadata = {
  title: "Tu pedido",
  // Cada enlace es privado: no debe aparecer en buscadores.
  robots: { index: false, follow: false },
};

export default function Pedido({
  params,
  searchParams,
}: PageProps<"/pedido/[id]">) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-10 pb-16 sm:px-6">
      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}
      >
        {Promise.all([params, searchParams]).then(([{ id }, query]) => (
          <EstadoPedido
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
