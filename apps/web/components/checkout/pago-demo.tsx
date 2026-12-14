"use client";

import { FlaskConical, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Confirmacion, ErrorApi, pedir } from "@/lib/api";
import { precio } from "@/lib/formato";
import { DetallePedido } from "./detalle-pedido";

/**
 * Ocupa el lugar de la página de Stripe en la demo. No pide tarjeta a
 * propósito: así nadie escribe una de verdad.
 */
export function PagoDemo({ id, sesion }: { id: string; sesion: string }) {
  const router = useRouter();
  const [pedido, setPedido] = useState<Confirmacion | null>(null);
  const [problema, setProblema] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagando, setPagando] = useState(false);
  const ruta = `/checkout/orders/${encodeURIComponent(id)}`;
  const destino = `/pedido/${encodeURIComponent(id)}?session_id=${encodeURIComponent(sesion)}`;

  useEffect(() => {
    let activo = true;
    pedir<Confirmacion>(`${ruta}?session_id=${encodeURIComponent(sesion)}`, {
      cache: "no-store",
    }).then(
      (encontrado) => {
        if (!activo) return;
        // Ya pagado (o no es de la demo): aquí no queda nada por hacer.
        if (encontrado.payment !== "demo" || encontrado.status !== "PENDING") {
          router.replace(destino);
        } else {
          setPedido(encontrado);
        }
      },
      (e: unknown) => {
        if (!activo) return;
        setProblema(
          e instanceof ErrorApi && e.status !== 404 && e.status !== 400
            ? e.message
            : "No encontramos ese pedido. Los pedidos de la demo se borran cada madrugada.",
        );
      },
    );
    return () => {
      activo = false;
    };
  }, [ruta, sesion, destino, router]);

  const pagar = async () => {
    setPagando(true);
    setError(null);
    try {
      await pedir(`${ruta}/demo-payment`, {
        method: "POST",
        body: JSON.stringify({ session_id: sesion }),
      });
      // La confirmación se lee desde arriba, aunque el botón esté más abajo.
      window.scrollTo(0, 0);
      router.replace(destino);
    } catch (e) {
      setError(
        e instanceof ErrorApi
          ? e.message
          : "Algo salió mal. Inténtalo de nuevo en un momento.",
      );
      setPagando(false);
    }
  };

  if (problema) {
    return (
      <div role="alert">
        <h1 className="text-3xl font-bold">No pudimos abrir el pago</h1>
        <p className="mt-3 text-muted-foreground">{problema}</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/carrito">Volver al carrito</Link>
        </Button>
      </div>
    );
  }

  if (!pedido) {
    return (
      <div
        role="status"
        aria-label="Cargando el pago"
        className="h-96 animate-pulse rounded-xl bg-muted"
      />
    );
  }

  return (
    <div>
      <p className="inline-flex items-center gap-2 rounded-full border border-cereza/30 bg-cereza/5 px-3 py-1 text-sm font-semibold">
        <FlaskConical className="size-4 text-cereza" aria-hidden="true" />
        Pago de demostración
      </p>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
        Confirma tu compra de prueba
      </h1>
      <p className="mt-3 text-muted-foreground">
        No se cobra nada y no necesitas tarjeta. En una tienda real, aquí
        pagarías en la página segura de Stripe.
      </p>

      <DetallePedido pedido={pedido} />

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <Button
        size="lg"
        className="mt-6 w-full"
        disabled={pagando}
        onClick={() => void pagar()}
      >
        {pagando ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Confirmando…
          </>
        ) : (
          `Simular el pago de ${precio(pedido.totalCents)}`
        )}
      </Button>
      <Button asChild variant="link" className="mt-1 w-full">
        <Link href="/carrito?pago=cancelado">Cancelar y volver al carrito</Link>
      </Button>
    </div>
  );
}
