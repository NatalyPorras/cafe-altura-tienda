import Link from "next/link";
import { precioCorto } from "@/lib/formato";
import { ENVIO_CENTIMOS, ENVIO_GRATIS_DESDE, TIENDA } from "@/lib/tienda";
import { Logo } from "./marca";

export function Pie() {
  return (
    <footer className="mt-auto bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <Logo className="size-8 text-primary-foreground" />
            <span className="font-heading text-xl font-bold">
              {TIENDA.nombre}
            </span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-primary-foreground/80">
            {TIENDA.descripcion}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-wide uppercase">
            Tienda
          </h2>
          <ul className="mt-3 grid gap-1 text-sm text-primary-foreground/80">
            <li>
              <Link
                className="inline-flex min-h-9 items-center hover:text-primary-foreground"
                href="/tienda?categoria=cafe-en-grano"
              >
                Café en grano
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex min-h-9 items-center hover:text-primary-foreground"
                href="/tienda?categoria=cafe-molido"
              >
                Café molido
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex min-h-9 items-center hover:text-primary-foreground"
                href="/tienda?categoria=accesorios"
              >
                Accesorios
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-wide uppercase">
            Envíos y contacto
          </h2>
          <ul className="mt-3 grid gap-2 text-sm text-primary-foreground/80">
            <li>
              Envío a todo el Perú: {precioCorto(ENVIO_CENTIMOS)}. Gratis desde{" "}
              {precioCorto(ENVIO_GRATIS_DESDE)}.
            </li>
            <li>
              <a
                className="hover:text-primary-foreground"
                href={`https://wa.me/${TIENDA.whatsapp}`}
              >
                WhatsApp {TIENDA.telefono}
              </a>
            </li>
            <li>
              <a
                className="hover:text-primary-foreground"
                href={`mailto:${TIENDA.correo}`}
              >
                {TIENDA.correo}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-primary-foreground/70 sm:px-6">
          Tienda de demostración de una marca inventada. Los pagos usan Stripe
          en modo prueba: no se cobra dinero real.
        </p>
      </div>
    </footer>
  );
}
