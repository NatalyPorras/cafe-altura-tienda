// Reglas de precios de la tienda. Todo va en céntimos de sol (PEN).

/** Envío a todo el Perú. */
export const SHIPPING_CENTS = 1200;
/** Desde este subtotal el envío es gratis. */
export const FREE_SHIPPING_FROM_CENTS = 15_000;

export function shippingFor(subtotalCents: number) {
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS || subtotalCents === 0
    ? 0
    : SHIPPING_CENTS;
}

/** Subtotal, envío y total de una lista de líneas. */
export function orderTotals(
  lines: { unitPriceCents: number; quantity: number }[],
) {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0,
  );
  const shippingCents = shippingFor(subtotalCents);
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}
