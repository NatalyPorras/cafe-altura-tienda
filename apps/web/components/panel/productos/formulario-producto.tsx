"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { crearProducto, guardarProducto } from "@/app/panel/acciones";
import { Campo, claseSelect } from "@/components/panel/campo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { CategoriaPanel, ProductoPanel } from "@/lib/panel/tipos";
import { avisar } from "../avisar";

// Las mismas reglas que valida la API (apps/api/src/admin/products.schemas.ts).
const esquema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(80, "Usa hasta 80 caracteres."),
  slug: z
    .string()
    .trim()
    .max(80, "Usa hasta 80 caracteres.")
    .regex(
      /^([a-z0-9]+(-[a-z0-9]+)*)?$/,
      "Solo minúsculas sin tildes, números y guiones, como «cafe-de-jaen».",
    ),
  categoryId: z.string().min(1, "Elige una categoría."),
  origin: z.string().trim().max(80, "Usa hasta 80 caracteres."),
  notes: z.string().trim().max(120, "Usa hasta 120 caracteres."),
  description: z
    .string()
    .trim()
    .min(20, "Describe el producto en al menos 20 caracteres.")
    .max(1000, "Usa hasta 1000 caracteres."),
  featured: z.boolean(),
  active: z.boolean(),
});
type Datos = z.infer<typeof esquema>;

/** "Café de Jaén" → "cafe-de-jaen", igual que la API. */
const aSlug = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

/** Crear (sin producto) o editar los datos que se ven en la tienda. */
export function FormularioProducto({
  producto,
  categorias,
}: {
  producto?: ProductoPanel;
  categorias: CategoriaPanel[];
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: {
      name: producto?.name ?? "",
      slug: producto?.slug ?? "",
      categoryId: producto?.categoryId ?? "",
      origin: producto?.origin ?? "",
      notes: producto?.notes ?? "",
      description: producto?.description ?? "",
      featured: producto?.featured ?? false,
      active: producto?.active ?? true,
    },
  });
  const nombre = useWatch({ control, name: "name" });
  const slugEscrito = useWatch({ control, name: "slug" });
  const slug = slugEscrito || (producto ? "" : aSlug(nombre));

  const enviar = async (datos: Datos) => {
    setError(null);
    const cuerpo = {
      ...datos,
      slug: datos.slug || undefined,
      origin: datos.origin || null,
      notes: datos.notes || null,
    };
    if (!producto) {
      // Si todo va bien, redirige a la página del producto.
      const resultado = await crearProducto(cuerpo);
      if (resultado && !resultado.ok) setError(resultado.error);
      return;
    }
    // Solo lo que cambió.
    const cambios = Object.fromEntries(
      Object.keys(dirtyFields).map((campo) => [
        campo,
        cuerpo[campo as keyof typeof cuerpo],
      ]),
    );
    const resultado = await guardarProducto(producto.id, cambios);
    if (avisar(resultado)) reset(datos);
    else if (!resultado.ok) setError(resultado.error);
  };

  const err = (campo: keyof Datos) => errors[campo]?.message;

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(enviar)(e).catch(() => undefined)}
      className="grid gap-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${id}-nombre`} etiqueta="Nombre" error={err("name")}>
          <Input {...register("name")} />
        </Campo>
        <Campo
          id={`${id}-categoria`}
          etiqueta="Categoría"
          error={err("categoryId")}
        >
          <select {...register("categoryId")} className={claseSelect}>
            <option value="" disabled>
              Elige una
            </option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.name}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <Campo
        id={`${id}-slug`}
        etiqueta="Dirección en la tienda"
        opcional={!producto}
        error={err("slug")}
        ayuda={
          slug ? (
            <>
              Se ve en{" "}
              <span className="font-medium break-all">/producto/{slug}</span>
              {producto && dirtyFields.slug && (
                <>
                  {" "}
                  · los enlaces que ya compartiste a la dirección anterior
                  dejarán de funcionar
                </>
              )}
            </>
          ) : (
            "Si la dejas vacía, se arma con el nombre."
          )
        }
      >
        <Input
          {...register("slug")}
          placeholder={producto ? undefined : aSlug(nombre) || "cafe-de-jaen"}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Campo>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          id={`${id}-origen`}
          etiqueta="Origen"
          opcional
          ayuda="Región y altura, como «Jaén, Cajamarca · 1 600 m»."
          error={err("origin")}
        >
          <Input {...register("origin")} />
        </Campo>
        <Campo
          id={`${id}-notas`}
          etiqueta="Notas de cata"
          opcional
          ayuda="Como «Chocolate, nuez y panela»."
          error={err("notes")}
        >
          <Input {...register("notes")} />
        </Campo>
      </div>

      <Campo
        id={`${id}-descripcion`}
        etiqueta="Descripción"
        error={err("description")}
      >
        <Textarea rows={5} {...register("description")} />
      </Campo>

      <div className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2">
        <Interruptor
          id={`${id}-activo`}
          control={control}
          nombre="active"
          etiqueta="A la venta"
          ayuda="Si lo apagas, sale de la tienda pero sigue en los pedidos."
        />
        <Interruptor
          id={`${id}-destacado`}
          control={control}
          nombre="featured"
          etiqueta="Destacado en la portada"
          ayuda="Sale en «Los favoritos de la casa»."
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting || (producto && !isDirty)}
        >
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          {producto ? "Guardar cambios" : "Crear producto"}
        </Button>
        {producto && isDirty && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => reset()}
          >
            Descartar cambios
          </Button>
        )}
      </div>
    </form>
  );
}

function Interruptor({
  id,
  control,
  nombre,
  etiqueta,
  ayuda,
}: {
  id: string;
  control: ReturnType<typeof useForm<Datos>>["control"];
  nombre: "active" | "featured";
  etiqueta: string;
  ayuda: string;
}) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field }) => (
        <div className="flex items-start gap-3">
          <Switch
            id={id}
            checked={field.value}
            onCheckedChange={field.onChange}
            aria-describedby={`${id}-ayuda`}
            className="mt-0.5"
          />
          <div>
            <label htmlFor={id} className="text-sm font-medium">
              {etiqueta}
            </label>
            <p id={`${id}-ayuda`} className="text-sm text-muted-foreground">
              {ayuda}
            </p>
          </div>
        </div>
      )}
    />
  );
}
