// Correo al cliente cuando se confirma el pago de su pedido.
import { formatPrice, STORE } from "../common/store.js";
import type { Mail } from "./mail.service.js";

export interface OrderForEmail {
  id: string;
  number: number;
  customerName: string;
  customerEmail: string;
  address: string;
  district: string;
  city: string;
  reference: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  items: {
    productName: string;
    variantName: string;
    quantity: number;
    unitPriceCents: number;
  }[];
}

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export function orderPaidEmail(order: OrderForEmail, webUrl: string): Mail {
  const firstName = order.customerName.trim().split(/\s+/)[0];
  const subject = `Recibimos tu pedido ${order.number} en ${STORE.name}`;
  const shipping =
    order.shippingCents === 0 ? "Gratis" : formatPrice(order.shippingCents);
  const address = [order.address, order.district, order.city].join(", ");
  const items = order.items.map((item) => ({
    label: `${item.quantity} × ${item.productName} · ${item.variantName}`,
    price: formatPrice(item.unitPriceCents * item.quantity),
  }));
  const totals: [string, string][] = [
    ["Subtotal", formatPrice(order.subtotalCents)],
    ["Envío", shipping],
    ["Total pagado", formatPrice(order.totalCents)],
  ];
  const testNote =
    "Es una tienda de demostración: el pago se hizo con una tarjeta de prueba de Stripe y no se cobró dinero real.";

  const text = [
    `Hola, ${firstName}:`,
    "",
    `Recibimos el pago de tu pedido ${order.number}. Lo tostamos y lo enviamos en 1 a 3 días hábiles.`,
    "",
    ...items.map((item) => `${item.label}: ${item.price}`),
    "",
    ...totals.map(([label, value]) => `${label}: ${value}`),
    "",
    `Envío a: ${address}`,
    ...(order.reference ? [`Referencia: ${order.reference}`] : []),
    "",
    testNote,
    "",
    `${STORE.name} · ${webUrl} · WhatsApp ${STORE.whatsapp}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px 12px;background:#f3efe7;font-family:Arial,Helvetica,sans-serif;color:#1f2a24">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <tr><td style="background:#1f3d33;color:#f3efe7;padding:20px 28px;font-size:18px;font-weight:bold;letter-spacing:1px">${STORE.name.toUpperCase()}</td></tr>
    <tr><td style="padding:28px">
      <h1 style="margin:0 0 8px;font-size:22px">¡Gracias por tu compra!</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.5">Hola, ${escape(firstName)}. Recibimos el pago de tu <strong>pedido ${order.number}</strong>. Lo tostamos y lo enviamos en 1 a 3 días hábiles.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:15px;line-height:1.5;border-top:1px solid #e7e1d6">
        ${items
          .map(
            (item) =>
              `<tr><td style="padding:8px 0;border-bottom:1px solid #e7e1d6">${escape(item.label)}</td><td style="padding:8px 0;border-bottom:1px solid #e7e1d6;text-align:right;white-space:nowrap">${item.price}</td></tr>`,
          )
          .join("\n        ")}
        ${totals
          .map(
            ([label, value], i) =>
              `<tr><td style="padding:6px 0;${i === totals.length - 1 ? "font-weight:bold" : "color:#5f6b64"}">${label}</td><td style="padding:6px 0;text-align:right;${i === totals.length - 1 ? "font-weight:bold" : ""}">${value}</td></tr>`,
          )
          .join("\n        ")}
      </table>
      <p style="margin:20px 0 0;font-size:14px;line-height:1.5"><span style="color:#5f6b64">Envío a</span><br><strong>${escape(address)}</strong>${order.reference ? `<br>${escape(order.reference)}` : ""}</p>
      <p style="margin:20px 0 0;padding:12px 14px;background:#f3efe7;border-radius:8px;font-size:13px;line-height:1.5;color:#5f6b64">${testNote}</p>
    </td></tr>
    <tr><td style="padding:16px 28px;background:#faf8f4;font-size:13px;color:#5f6b64">${STORE.name} · <a href="${escape(webUrl)}" style="color:#1f3d33">${escape(webUrl.replace(/^https?:\/\//, ""))}</a> · WhatsApp ${STORE.whatsapp}</td></tr>
  </table>
</body>
</html>`;

  return { to: order.customerEmail, subject, html, text };
}

/** Correo al cliente cuando el panel marca el pedido como enviado. */
export function orderShippedEmail(
  order: Pick<
    OrderForEmail,
    | "number"
    | "customerName"
    | "customerEmail"
    | "address"
    | "district"
    | "city"
  >,
  webUrl: string,
): Mail {
  const firstName = order.customerName.trim().split(/\s+/)[0];
  const subject = `Tu pedido ${order.number} de ${STORE.name} va en camino`;
  const address = [order.address, order.district, order.city].join(", ");
  const arrival =
    "Llega en 1 a 3 días hábiles. Si no hay nadie para recibirlo, el courier te escribe por WhatsApp para coordinar.";

  const text = [
    `Hola, ${firstName}:`,
    "",
    `Tu pedido ${order.number} ya salió del tostador.`,
    arrival,
    "",
    `Envío a: ${address}`,
    "",
    `¿Alguna duda? Escríbenos por WhatsApp al ${STORE.whatsapp}.`,
    "",
    `${STORE.name} · ${webUrl}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px 12px;background:#f3efe7;font-family:Arial,Helvetica,sans-serif;color:#1f2a24">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <tr><td style="background:#1f3d33;color:#f3efe7;padding:20px 28px;font-size:18px;font-weight:bold;letter-spacing:1px">${STORE.name.toUpperCase()}</td></tr>
    <tr><td style="padding:28px">
      <h1 style="margin:0 0 8px;font-size:22px">Tu café va en camino</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5">Hola, ${escape(firstName)}. Tu <strong>pedido ${order.number}</strong> ya salió del tostador. ${arrival}</p>
      <p style="margin:0;font-size:14px;line-height:1.5"><span style="color:#5f6b64">Envío a</span><br><strong>${escape(address)}</strong></p>
      <p style="margin:20px 0 0;font-size:14px;line-height:1.5">¿Alguna duda? Escríbenos por WhatsApp al ${STORE.whatsapp}.</p>
    </td></tr>
    <tr><td style="padding:16px 28px;background:#faf8f4;font-size:13px;color:#5f6b64">${STORE.name} · <a href="${escape(webUrl)}" style="color:#1f3d33">${escape(webUrl.replace(/^https?:\/\//, ""))}</a></td></tr>
  </table>
</body>
</html>`;

  return { to: order.customerEmail, subject, html, text };
}
