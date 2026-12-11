import type { Metadata } from "next";
import { Suspense } from "react";
import { ContenidoCarrito } from "@/components/carrito/contenido-carrito";

export const metadata: Metadata = {
  title: "Carrito",
  robots: { index: false, follow: true },
};

export default function Carrito({ searchParams }: PageProps<"/carrito">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <h1 className="text-4xl font-bold">Tu carrito</h1>
      <Suspense
        fallback={
          <div className="mt-8 h-40 animate-pulse rounded-xl bg-muted" />
        }
      >
        {searchParams.then((params) => (
          <ContenidoCarrito pagoCancelado={params.pago === "cancelado"} />
        ))}
      </Suspense>
    </div>
  );
}
