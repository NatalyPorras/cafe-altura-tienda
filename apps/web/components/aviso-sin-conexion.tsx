import { TIENDA } from "@/lib/tienda";

/** Lo que se ve si la API no responde: nunca una página rota. */
export function AvisoSinConexion() {
  return (
    <div className="rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">No pudimos cargar los productos</h2>
      <p className="mt-2 text-muted-foreground">
        Inténtalo de nuevo en unos minutos o escríbenos por{" "}
        <a
          href={`https://wa.me/${TIENDA.whatsapp}`}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          WhatsApp al {TIENDA.telefono}
        </a>{" "}
        y te ayudamos con tu pedido.
      </p>
    </div>
  );
}
