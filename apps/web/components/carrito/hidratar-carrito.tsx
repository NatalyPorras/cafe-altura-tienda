"use client";

import { useEffect } from "react";
import { useCarrito } from "@/lib/carrito";

/** Lee el carrito guardado y lo mantiene igual entre pestañas abiertas. */
export function HidratarCarrito() {
  useEffect(() => {
    void useCarrito.persist.rehydrate();
    const alCambiar = (evento: StorageEvent) => {
      if (evento.key === useCarrito.persist.getOptions().name) {
        void useCarrito.persist.rehydrate();
      }
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, []);
  return null;
}
