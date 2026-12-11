import { cn } from "cn";
import type { EstadoPedido } from "@/lib/api";
import { ESTADOS } from "@/lib/panel/estados";

export function EtiquetaEstado({
  estado,
  className,
}: {
  estado: EstadoPedido;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        ESTADOS[estado].clase,
        className,
      )}
    >
      {ESTADOS[estado].nombre}
    </span>
  );
}
