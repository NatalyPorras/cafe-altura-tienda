/**
 * WEB_URL puede traer varias direcciones separadas por coma (por ejemplo, el
 * dominio de producción y el de Vercel). CORS acepta todas; los enlaces de
 * los correos y de Stripe usan la primera.
 */
export function webOrigins(value = "http://localhost:3000") {
  return value
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}
