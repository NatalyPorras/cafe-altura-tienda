/** Los pedidos de la demo guardan un id de sesión propio, con este prefijo. */
export const DEMO_SESSION_PREFIX = "demo_";

/** Cómo se paga un pedido; null en los pedidos de ejemplo del seed. */
export const paymentKind = (sessionId: string | null) =>
  sessionId === null
    ? null
    : sessionId.startsWith(DEMO_SESSION_PREFIX)
      ? "demo"
      : "stripe";
