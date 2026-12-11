import {
  FREE_SHIPPING_FROM_CENTS,
  orderTotals,
  shippingFor,
} from "./pricing.js";

describe("precios", () => {
  it("cobra envío debajo del mínimo y lo regala desde el mínimo", () => {
    expect(shippingFor(FREE_SHIPPING_FROM_CENTS - 1)).toBe(1200);
    expect(shippingFor(FREE_SHIPPING_FROM_CENTS)).toBe(0);
  });

  it("un carrito vacío no paga envío", () => {
    expect(shippingFor(0)).toBe(0);
  });

  it("suma las líneas con su cantidad", () => {
    expect(
      orderTotals([
        { unitPriceCents: 3800, quantity: 2 },
        { unitPriceCents: 1800, quantity: 1 },
      ]),
    ).toEqual({ subtotalCents: 9400, shippingCents: 1200, totalCents: 10600 });
  });
});
