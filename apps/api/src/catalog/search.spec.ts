import { matchesSearch, normalize, slugify } from "./search.js";

describe("búsqueda del catálogo", () => {
  it("ignora tildes, mayúsculas y espacios de más", () => {
    expect(normalize("  Café   MOLIDO ")).toBe("cafe molido");
    expect(normalize("Jaén · Cajamarca")).toBe("jaen cajamarca");
  });

  it("encuentra aunque se escriba sin tilde o con tilde de más", () => {
    expect(matchesSearch("cafe", ["Café en grano"])).toBe(true);
    expect(matchesSearch("jaén", ["Jaen"])).toBe(true);
  });

  it("pide que estén todas las palabras, en cualquier texto y orden", () => {
    const texts = ["Jaén", "Café molido", "250 g · Fino (espresso)"];
    expect(matchesSearch("espresso jaen", texts)).toBe(true);
    expect(matchesSearch("espresso puno", texts)).toBe(false);
  });

  it("una búsqueda vacía lo deja pasar todo", () => {
    expect(matchesSearch("   ", ["lo que sea"])).toBe(true);
  });

  it("no se rompe con textos vacíos", () => {
    expect(matchesSearch("nuez", [null, undefined, "Chocolate y nuez"])).toBe(
      true,
    );
  });
});

describe("slugify", () => {
  it("quita tildes, signos y espacios de más", () => {
    expect(slugify("  Café de Jaén · 250 g ")).toBe("cafe-de-jaen-250-g");
    expect(slugify("Filtros de papel n.º 2 (100 unidades)")).toBe(
      "filtros-de-papel-n-2-100-unidades",
    );
    expect(slugify("¡¡!!")).toBe("");
  });
});
