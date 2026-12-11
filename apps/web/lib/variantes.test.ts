import { describe, expect, it } from "vitest";
import type { Variante } from "./api";
import { elegir, inicial, opciones } from "./variantes";

const v = (name: string, stock = 5): Variante => ({
  id: name,
  name,
  sku: name,
  priceCents: 3600,
  stock,
});

const jaen = [
  v("250 g · Fino (espresso)"),
  v("250 g · Medio (filtrado)"),
  v("250 g · Grueso (prensa francesa)", 0),
  v("500 g · Fino (espresso)"),
  v("500 g · Medio (filtrado)"),
  v("500 g · Grueso (prensa francesa)"),
];

describe("variantes", () => {
  it("separa peso y molido en dos selectores", () => {
    expect(opciones(jaen, "cafe-molido")).toEqual([
      { nombre: "Peso", indice: 0, valores: ["250 g", "500 g"] },
      {
        nombre: "Molido",
        indice: 1,
        valores: [
          "Fino (espresso)",
          "Medio (filtrado)",
          "Grueso (prensa francesa)",
        ],
      },
    ]);
  });

  it("al cambiar el peso mantiene el molido elegido", () => {
    expect(elegir(jaen, jaen[1], 0, "500 g").name).toBe(
      "500 g · Medio (filtrado)",
    );
  });

  it("si la combinación no existe, toma la primera con stock", () => {
    const blend = [v("250 g · Fino (espresso)"), v("500 g · Fino (espresso)")];
    const desca = [
      v("250 g · Medio (filtrado)"),
      v("250 g · Grueso (prensa francesa)"),
    ];
    // El blend solo tiene un molido: ese selector no aparece.
    expect(opciones(blend, "cafe-molido")).toEqual([
      { nombre: "Peso", indice: 0, valores: ["250 g", "500 g"] },
    ]);
    expect(opciones(desca, "cafe-molido")).toEqual([
      {
        nombre: "Molido",
        indice: 1,
        valores: ["Medio (filtrado)", "Grueso (prensa francesa)"],
      },
    ]);
    const mixto = [v("250 g · Fino (espresso)"), v("500 g · Medio (filtrado)")];
    expect(elegir(mixto, mixto[0], 0, "500 g").name).toBe(
      "500 g · Medio (filtrado)",
    );
  });

  it("empieza por la primera variante con stock", () => {
    const sandia = [v("250 g", 0), v("500 g", 6)];
    expect(inicial(sandia).name).toBe("500 g");
  });

  it("los accesorios usan «Color» y uno solo no muestra selector", () => {
    expect(opciones([v("Blanco"), v("Negro")], "accesorios")).toEqual([
      { nombre: "Color", indice: 0, valores: ["Blanco", "Negro"] },
    ]);
    expect(opciones([v("Único")], "accesorios")).toEqual([]);
  });
});
