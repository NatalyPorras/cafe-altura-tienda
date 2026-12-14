"use client";

import { CircleCheck, Clock, LoaderCircle, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Confirmacion, ErrorApi, pedir } from "@/lib/api";
import { useCarrito, useCarritoListo } from "@/lib/carrito";
import { TIENDA } from "@/lib/tienda";
import { DetallePedido } from "./detalle-pedido";

/** La confirmación del pago puede tardar unos segundos: se consulta hasta 40 s. */
const INTENTOS = 20;
const ESPERA_MS = 2000;

type Estado =
  | { tipo: "cargando" }
  | { tipo: "listo"; pedido: Confirmacion; esperando: boolean }
  | { tipo: "no-existe" }
  | { tipo: "error"; mensaje: string };

export function EstadoPedido({ id, sesion }: { id: string; sesion: string }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const listo = useCarritoListo();
  const vaciar = useCarrito((s) => s.vaciar);

  // Volver aquí desde el pago significa que el pago se hizo: el carrito ya
  // no hace falta.
  useEffect(() => {
    if (listo && sesion) vaciar();
  }, [listo, sesion, vaciar]);

  useEffect(() => {
    let activo = true;
    let temporizador: ReturnType<typeof setTimeout>;
    const consultar = async (intento: number) => {
      try {
        const pedido = await pedir<Confirmacion>(
          `/checkout/orders/${encodeURIComponent(id)}?session_id=${encodeURIComponent(sesion)}`,
          { cache: "no-store" },
        );
        if (!activo) return;
        const pendiente = pedido.status === "PENDING";
        const esperando = pendiente && intento < INTENTOS;
        setEstado({ tipo: "listo", pedido, esperando });
        if (esperando) {
          temporizador = setTimeout(
            () => void consultar(intento + 1),
            ESPERA_MS,
          );
        }
      } catch (e) {
        if (!activo) return;
        if (e instanceof ErrorApi && (e.status === 404 || e.status === 400)) {
          setEstado({ tipo: "no-existe" });
        } else {
          setEstado({
            tipo: "error",
            mensaje: e instanceof Error ? e.message : "Algo salió mal.",
          });
        }
      }
    };
    void consultar(1);
    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, [id, sesion]);

  if (estado.tipo === "cargando") {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  if (estado.tipo === "no-existe" || estado.tipo === "error") {
    return (
      <div>
        <h1 className="text-3xl font-bold">
          {estado.tipo === "no-existe"
            ? "No encontramos ese pedido"
            : "No pudimos cargar tu pedido"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {estado.tipo === "no-existe"
            ? "Revisa que el enlace sea el mismo al que te llevó el pago."
            : estado.mensaje}{" "}
          Si pagaste, te llegará un correo con el resumen. Para cualquier duda,
          escríbenos por{" "}
          <a
            className="font-semibold text-primary hover:underline"
            href={`https://wa.me/${TIENDA.whatsapp}`}
          >
            WhatsApp
          </a>
          .
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/tienda">Volver a la tienda</Link>
        </Button>
      </div>
    );
  }

  const { pedido, esperando } = estado;
  const nombre = pedido.customerName.split(" ")[0];
  const pagado = !["PENDING", "CANCELLED"].includes(pedido.status);
  const demo = pedido.payment === "demo";
  const cancelado = pedido.status === "CANCELLED";

  return (
    <div>
      <div aria-live="polite">
        {pagado ? (
          <CircleCheck className="size-12 text-primary" aria-hidden="true" />
        ) : cancelado ? (
          <XCircle className="size-12 text-destructive" aria-hidden="true" />
        ) : esperando ? (
          <LoaderCircle
            className="size-12 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <Clock className="size-12 text-muted-foreground" aria-hidden="true" />
        )}
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
          {pagado
            ? `¡Gracias, ${nombre}! Recibimos tu pedido`
            : cancelado
              ? "Este pedido fue cancelado"
              : esperando
                ? "Estamos confirmando tu pago…"
                : "Tu pago se está procesando"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {pagado && demo
            ? "Es una compra de demostración: no se cobró nada ni se enviará ningún producto. El pedido ya aparece en el panel de la tienda."
            : pagado
              ? `Te enviamos el resumen a ${pedido.customerEmail}. Tostamos tu café y lo despachamos en 1 a 3 días hábiles.`
              : cancelado
                ? "La sesión de pago venció sin completarse y no se cobró nada."
                : esperando
                  ? "La confirmación llega en unos segundos. No cierres esta página."
                  : `Apenas se confirme te llegará el resumen a ${pedido.customerEmail}.`}
        </p>
      </div>

      <DetallePedido pedido={pedido} pagado={pagado} />

      <p className="mt-4 text-xs text-muted-foreground">
        {demo
          ? "Pago simulado: no se cobró dinero real."
          : "Pago de prueba con Stripe: no se cobró dinero real."}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/tienda">Seguir comprando</Link>
        </Button>
        {demo && (
          <Button asChild size="lg" variant="outline">
            <Link href="/panel/pedidos">Verlo en el panel</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
