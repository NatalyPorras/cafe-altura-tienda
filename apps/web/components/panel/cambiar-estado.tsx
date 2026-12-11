"use client";

import { cn } from "cn";
import { Check, LoaderCircle } from "lucide-react";
import { useTransition } from "react";
import { cambiarEstadoPedido } from "@/app/panel/acciones";
import { Button } from "@/components/ui/button";
import { ESTADOS, PASOS } from "@/lib/panel/estados";
import type { EstadoPreparacion } from "@/lib/panel/tipos";
import { avisar } from "./avisar";

const SIGUIENTE: Record<EstadoPreparacion, string> = {
  PAID: "Empezar a preparar",
  PREPARING: "Marcar como enviado",
  SHIPPED: "Marcar como entregado",
  DELIVERED: "",
};

/**
 * Los pasos de un pedido pagado. El botón principal lo avanza un paso; tocar
 * un paso anterior lo corrige (por si se marcó por error).
 */
export function CambiarEstado({
  id,
  estado,
}: {
  id: string;
  estado: EstadoPreparacion;
}) {
  const [pendiente, iniciar] = useTransition();
  const actual = PASOS.indexOf(estado);
  const siguiente = PASOS[actual + 1];

  const cambiar = (nuevo: EstadoPreparacion) =>
    iniciar(async () => {
      avisar(await cambiarEstadoPedido(id, nuevo));
    });

  return (
    <div>
      <ol className="grid grid-cols-4 gap-1" aria-label="Avance del pedido">
        {PASOS.map((paso, i) => {
          const hecho = i <= actual;
          return (
            <li key={paso}>
              <button
                type="button"
                disabled={pendiente || i === actual}
                onClick={() => cambiar(paso)}
                aria-current={i === actual ? "step" : undefined}
                title={
                  i === actual
                    ? ESTADOS[paso].ayuda
                    : `Cambiar a «${ESTADOS[paso].nombre}»`
                }
                className="group flex w-full flex-col items-start gap-2 rounded-lg p-1 text-left disabled:cursor-default"
              >
                <span
                  className={cn(
                    "h-1.5 w-full rounded-full",
                    hecho ? "bg-primary" : "bg-muted",
                  )}
                />
                <span
                  className={cn(
                    "flex items-center gap-1 text-xs font-medium sm:text-sm",
                    hecho ? "text-foreground" : "text-muted-foreground",
                    i !== actual && "group-hover:underline",
                  )}
                >
                  {hecho && (
                    <Check
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-primary"
                    />
                  )}
                  {ESTADOS[paso].nombre}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-muted-foreground">
        {ESTADOS[estado].ayuda}
      </p>
      {siguiente && (
        <Button
          size="lg"
          className="mt-4 w-full sm:w-auto"
          disabled={pendiente}
          onClick={() => cambiar(siguiente)}
        >
          {pendiente && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          {SIGUIENTE[estado]}
        </Button>
      )}
      {siguiente === "SHIPPED" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Al marcarlo como enviado, le llega un correo al cliente.
        </p>
      )}
    </div>
  );
}
