"use client";

import { useState } from "react";
import { diaCorto, diaEnPalabras, plural, precioCorto } from "@/lib/formato";

interface Dia {
  day: string;
  salesCents: number;
  orders: number;
}

/**
 * Barras de ventas por día. Un solo color (no hay series que distinguir);
 * al pasar el mouse o con el teclado se ve el detalle del día, y la misma
 * información está en una tabla para lectores de pantalla.
 */
export function GraficoVentas({ dias }: { dias: Dia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const maximo = Math.max(...dias.map((d) => d.salesCents), 1);
  // Una línea de referencia en un número redondo.
  const paso = maximo > 50_000 ? 20_000 : maximo > 20_000 ? 10_000 : 5_000;
  const tope = Math.ceil(maximo / paso) * paso;
  const detalle = activo === null ? null : dias[activo];

  return (
    <figure className="px-5 pt-4 pb-5">
      <div className="h-10" aria-live="polite">
        {detalle ? (
          <p className="text-sm">
            <span className="block font-semibold first-letter:uppercase">
              {diaEnPalabras(detalle.day)}
            </span>
            <span className="block text-muted-foreground">
              {precioCorto(detalle.salesCents)} ·{" "}
              {plural(detalle.orders, "pedido", "pedidos")}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pasa el mouse sobre una barra para ver el día.
          </p>
        )}
      </div>

      <div className="relative mt-5 h-44" aria-hidden="true">
        {/* Líneas de referencia: suaves, para no competir con las barras. */}
        {[tope, tope / 2].map((valor) => (
          <div
            key={valor}
            className="absolute inset-x-0 border-t border-dashed border-border"
            style={{ bottom: `${(valor / tope) * 100}%` }}
          >
            <span className="absolute -top-2.5 left-0 bg-card pr-1 text-[11px] text-muted-foreground tabular-nums">
              {precioCorto(valor)}
            </span>
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 border-t border-foreground/20" />
        <ol
          className="absolute inset-0 left-12 grid items-end gap-0.5"
          style={{ gridTemplateColumns: `repeat(${dias.length}, 1fr)` }}
          onMouseLeave={() => setActivo(null)}
        >
          {dias.map((dia, i) => (
            <li
              key={dia.day}
              className="flex h-full items-end justify-center"
              onMouseEnter={() => setActivo(i)}
            >
              <span
                className="w-full max-w-7 rounded-t-[4px] transition-opacity"
                style={{
                  height: dia.salesCents
                    ? `max(${(dia.salesCents / tope) * 100}%, 3px)`
                    : 0,
                  background: "var(--grafico)",
                  opacity: activo === null || activo === i ? 1 : 0.45,
                }}
              />
            </li>
          ))}
        </ol>
      </div>
      <div
        className="mt-1.5 ml-12 grid text-center text-[11px] text-muted-foreground"
        style={{ gridTemplateColumns: `repeat(${dias.length}, 1fr)` }}
        aria-hidden="true"
      >
        {dias.map((dia, i) => (
          <span key={dia.day} className="truncate">
            {/* Una etiqueta cada 3 días y la de hoy. */}
            {(dias.length - 1 - i) % 3 === 0
              ? i === dias.length - 1
                ? "Hoy"
                : diaCorto(dia.day)
              : ""}
          </span>
        ))}
      </div>

      {/* Navegación con teclado por los días. */}
      <div className="sr-only">
        <label htmlFor="dia-grafico">Elegir un día del gráfico</label>
        <input
          id="dia-grafico"
          type="range"
          min={0}
          max={dias.length - 1}
          value={activo ?? dias.length - 1}
          onChange={(e) => setActivo(Number(e.target.value))}
          onBlur={() => setActivo(null)}
          aria-valuetext={
            detalle
              ? `${diaEnPalabras(detalle.day)}: ${precioCorto(detalle.salesCents)}`
              : undefined
          }
        />
      </div>

      <figcaption className="sr-only">
        Ventas pagadas por día en los últimos {dias.length} días
      </figcaption>
      <table className="sr-only">
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Ventas</th>
            <th scope="col">Pedidos</th>
          </tr>
        </thead>
        <tbody>
          {dias.map((dia) => (
            <tr key={dia.day}>
              <th scope="row">{diaEnPalabras(dia.day)}</th>
              <td>{precioCorto(dia.salesCents)}</td>
              <td>{dia.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
