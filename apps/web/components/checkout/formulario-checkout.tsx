"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Lock, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { type FieldError, useForm } from "react-hook-form";
import { z } from "zod";
import { Resumen } from "@/components/carrito/resumen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorApi, type ModoPago, pedir, type SinStock } from "@/lib/api";
import { totales, useCarrito, useCarritoListo } from "@/lib/carrito";
import { plural, precio } from "@/lib/formato";
import { AvisoPrueba } from "./aviso-prueba";

// Las mismas reglas que valida la API (apps/api/src/checkout/checkout.schemas.ts).
const requerido = (mensaje: string, max: number) =>
  z.string().trim().min(1, mensaje).max(max, `Usa hasta ${max} caracteres.`);

const esquema = z.object({
  name: requerido("Escribe tu nombre.", 80).refine((v) => v.length >= 3, {
    message: "Escribe tu nombre completo.",
  }),
  email: z
    .string()
    .trim()
    .pipe(z.email("Escribe un correo válido, por ejemplo nombre@correo.com.")),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[\d\s-]{9,15}$/,
      "Escribe un celular válido, como 987 654 321.",
    ),
  address: requerido("Escribe la dirección.", 160),
  district: requerido("Escribe el distrito.", 60),
  city: requerido("Escribe la ciudad.", 60),
  reference: z.string().trim().max(160, "Usa hasta 160 caracteres."),
});
type Datos = z.infer<typeof esquema>;

/** Los datos de envío se recuerdan en este navegador para la próxima compra. */
const CLAVE = "cafe-altura:envio";

/** Para probar la compra sin escribir datos personales. */
const EJEMPLO: Datos = {
  name: "Lucía Ramos",
  email: "lucia@example.com",
  phone: "987 654 321",
  address: "Av. Arequipa 1234, dpto. 502",
  district: "Miraflores",
  city: "Lima",
  reference: "Frente al parque",
};

export function FormularioCheckout({ modo }: { modo: ModoPago }) {
  const id = useId();
  const listo = useCarritoListo();
  const lineas = useCarrito((estado) => estado.lineas);
  const ajustarStock = useCarrito((estado) => estado.ajustarStock);
  const [error, setError] = useState<string | null>(null);
  const { unidades, subtotal, envio, total } = totales(lineas);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      district: "",
      city: "Lima",
      reference: "",
    },
  });

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado) reset(JSON.parse(guardado) as Datos);
    } catch {
      // Sin acceso al almacenamiento: se llena a mano.
    }
  }, [reset]);

  const enviar = async (datos: Datos) => {
    setError(null);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch {
      // No es necesario para pagar.
    }
    try {
      const { url } = await pedir<{ url: string }>("/checkout", {
        method: "POST",
        body: JSON.stringify({
          customer: { ...datos, reference: datos.reference || undefined },
          items: lineas.map((l) => ({
            variantId: l.variantId,
            quantity: l.cantidad,
          })),
        }),
      });
      // A la página de pago (Stripe o la simulada); vuelve a /pedido/<id> al terminar.
      window.location.assign(url);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 409) {
        const cuerpo = e.cuerpo as { unavailable?: SinStock[] } | undefined;
        ajustarStock(cuerpo?.unavailable ?? []);
        setError(
          `${e.message} Ajustamos tu carrito a lo que hay disponible: revísalo y vuelve a intentar.`,
        );
      } else {
        setError(
          e instanceof ErrorApi
            ? e.message
            : "Algo salió mal. Inténtalo de nuevo en un momento.",
        );
      }
      throw e; // Mantiene el formulario como no enviado.
    }
  };

  if (!listo) {
    return <div className="mt-8 h-96 animate-pulse rounded-xl bg-muted" />;
  }

  if (lineas.length === 0 && !isSubmitSuccessful) {
    return (
      <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-dashed p-10 text-center">
        <ShoppingBag
          className="size-12 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-lg text-muted-foreground">
          Tu carrito está vacío: agrega un producto para pagar.
        </p>
        <Button asChild size="lg">
          <Link href="/tienda">Ver la tienda</Link>
        </Button>
      </div>
    );
  }

  const campo = (
    nombre: keyof Datos,
    etiqueta: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => {
    const err: FieldError | undefined = errors[nombre];
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-${nombre}`}>{etiqueta}</Label>
        <Input
          id={`${id}-${nombre}`}
          aria-invalid={Boolean(err)}
          aria-describedby={err ? `${id}-${nombre}-error` : undefined}
          {...props}
          {...register(nombre)}
        />
        {err && (
          <p id={`${id}-${nombre}-error`} className="text-sm text-destructive">
            {err.message}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(enviar)(e).catch(() => undefined)}
      className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_22rem]"
    >
      <div className="grid gap-8">
        <AvisoPrueba modo={modo} alUsarEjemplo={() => reset(EJEMPLO)} />

        <fieldset className="grid gap-4">
          <legend className="mb-2 text-lg font-semibold">Tus datos</legend>
          {campo("name", "Nombre y apellido", { autoComplete: "name" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {campo("email", "Correo", {
              type: "email",
              autoComplete: "email",
              inputMode: "email",
            })}
            {campo("phone", "Celular", {
              type: "tel",
              autoComplete: "tel",
              inputMode: "tel",
              placeholder: "987 654 321",
            })}
          </div>
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-2 text-lg font-semibold">
            Dirección de envío
          </legend>
          {campo("address", "Dirección", {
            autoComplete: "street-address",
            placeholder: "Av. Arequipa 1234, dpto. 502",
          })}
          <div className="grid gap-4 sm:grid-cols-2">
            {campo("district", "Distrito", { autoComplete: "address-level3" })}
            {campo("city", "Ciudad", { autoComplete: "address-level2" })}
          </div>
          {campo("reference", "Referencia (opcional)", {
            placeholder: "Frente al parque, portón verde",
          })}
        </fieldset>
      </div>

      <aside className="rounded-xl border bg-card p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold">
          Tu pedido{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({plural(unidades, "producto", "productos")})
          </span>
        </h2>
        <ul className="mt-3 grid gap-2 border-b pb-4 text-sm">
          {lineas.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-3">
              <span>
                {l.cantidad} × {l.producto}
                <span className="block text-muted-foreground">
                  {l.variante}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">
                {precio(l.precioCentimos * l.cantidad)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <Resumen subtotal={subtotal} envio={envio} total={total} />
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="mt-5 w-full"
          disabled={isSubmitting || isSubmitSuccessful}
        >
          {isSubmitting || isSubmitSuccessful ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              Abriendo el pago…
            </>
          ) : (
            <>
              <Lock aria-hidden="true" />
              Pagar {precio(total)}
            </>
          )}
        </Button>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          El total final lo calcula la tienda con los precios del momento.
        </p>
        <Button asChild variant="link" className="w-full">
          <Link href="/carrito">Volver al carrito</Link>
        </Button>
      </aside>
    </form>
  );
}
