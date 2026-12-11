"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SinStock } from "./api";
import { envioPara } from "./tienda";

/**
 * Una línea del carrito. El precio y el stock son los que se vieron al
 * agregar: sirven para mostrar el total, pero la API recalcula todo al pagar.
 */
export interface LineaCarrito {
  variantId: string;
  slug: string;
  producto: string;
  variante: string;
  precioCentimos: number;
  /** Máximo que se puede pedir (stock al agregar, hasta 20). */
  maximo: number;
  imagen: { url: string; alt: string } | null;
  cantidad: number;
}

export const MAXIMO_POR_LINEA = 20;

interface EstadoCarrito {
  lineas: LineaCarrito[];
  abierto: boolean;
  agregar: (linea: Omit<LineaCarrito, "cantidad">, cantidad: number) => void;
  cambiarCantidad: (variantId: string, cantidad: number) => void;
  quitar: (variantId: string) => void;
  vaciar: () => void;
  /** Ajusta las cantidades a lo que respondió la API al intentar pagar. */
  ajustarStock: (sinStock: SinStock[]) => void;
  setAbierto: (abierto: boolean) => void;
}

export const useCarrito = create<EstadoCarrito>()(
  persist(
    (set) => ({
      lineas: [],
      abierto: false,
      agregar: (nueva, cantidad) =>
        set((estado) => {
          const maximo = Math.min(nueva.maximo, MAXIMO_POR_LINEA);
          const existente = estado.lineas.find(
            (l) => l.variantId === nueva.variantId,
          );
          if (existente) {
            return {
              abierto: true,
              lineas: estado.lineas.map((l) =>
                l.variantId === nueva.variantId
                  ? {
                      ...nueva,
                      maximo,
                      cantidad: Math.min(l.cantidad + cantidad, maximo),
                    }
                  : l,
              ),
            };
          }
          return {
            abierto: true,
            lineas: [
              ...estado.lineas,
              { ...nueva, maximo, cantidad: Math.min(cantidad, maximo) },
            ],
          };
        }),
      cambiarCantidad: (variantId, cantidad) =>
        set((estado) => ({
          lineas: estado.lineas.map((l) =>
            l.variantId === variantId
              ? { ...l, cantidad: Math.max(1, Math.min(cantidad, l.maximo)) }
              : l,
          ),
        })),
      quitar: (variantId) =>
        set((estado) => ({
          lineas: estado.lineas.filter((l) => l.variantId !== variantId),
        })),
      vaciar: () => set({ lineas: [] }),
      ajustarStock: (sinStock) =>
        set((estado) => ({
          lineas: estado.lineas.flatMap((l) => {
            const ajuste = sinStock.find((s) => s.variantId === l.variantId);
            if (!ajuste) return [l];
            if (ajuste.available <= 0) return [];
            return [
              {
                ...l,
                maximo: ajuste.available,
                cantidad: Math.min(l.cantidad, ajuste.available),
              },
            ];
          }),
        })),
      setAbierto: (abierto) => set({ abierto }),
    }),
    {
      name: "cafe-altura:carrito",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Solo se guardan las líneas: el panel lateral empieza cerrado.
      partialize: (estado) => ({ lineas: estado.lineas }),
      // Se lee de localStorage después de montar (HidratarCarrito), así el
      // HTML del servidor y el primer render del navegador coinciden.
      skipHydration: true,
    },
  ),
);

export function totales(lineas: LineaCarrito[]) {
  const unidades = lineas.reduce((n, l) => n + l.cantidad, 0);
  const subtotal = lineas.reduce(
    (suma, l) => suma + l.precioCentimos * l.cantidad,
    0,
  );
  const envio = envioPara(subtotal);
  return { unidades, subtotal, envio, total: subtotal + envio };
}

/** true cuando el carrito ya se leyó de localStorage. */
export function useCarritoListo() {
  return useSyncExternalStore(
    (avisar) => useCarrito.persist.onFinishHydration(avisar),
    () => useCarrito.persist.hasHydrated(),
    () => false,
  );
}
