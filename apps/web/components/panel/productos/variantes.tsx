"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  borrarVariante,
  crearVariante,
  guardarVariante,
} from "@/app/panel/acciones";
import { Campo } from "@/components/panel/campo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { precio } from "@/lib/formato";
import type { VariantePanel } from "@/lib/panel/tipos";
import { avisar } from "../avisar";

/** Con este stock o menos se marca (igual que en la API). */
const POCO_STOCK = 5;

const esquema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ponle un nombre, por ejemplo «250 g · Molido medio».")
    .max(60, "Usa hasta 60 caracteres."),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9][A-Z0-9-]{1,28}[A-Z0-9]$/,
      "De 3 a 30 letras, números o guiones, como CA-JAE-250.",
    ),
  precio: z
    .string()
    .trim()
    .regex(
      /^\d{1,5}([.,]\d{1,2})?$/,
      "Escribe el precio en soles, como 38 o 38.50.",
    )
    .refine(
      (v) => Number(v.replace(",", ".")) >= 1,
      "El precio mínimo es S/ 1.",
    )
    .refine(
      (v) => Number(v.replace(",", ".")) <= 10_000,
      "El precio máximo es S/ 10 000.",
    ),
  stock: z
    .string()
    .trim()
    .regex(/^\d{1,5}$/, "Escribe un número entero, como 12.")
    .refine((v) => Number(v) <= 10_000, "El stock máximo es 10 000."),
  active: z.boolean(),
});
type Datos = z.infer<typeof esquema>;

export function Variantes({
  productoId,
  variantes,
}: {
  productoId: string;
  variantes: VariantePanel[];
}) {
  // null: cerrado; "nueva": agregar; una variante: editarla.
  const [abierta, setAbierta] = useState<VariantePanel | "nueva" | null>(null);

  return (
    <>
      {variantes.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="font-medium">Todavía no tiene variantes.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Agrega al menos una (un peso, un color…) con su precio y stock para
            que aparezca en la tienda.
          </p>
        </div>
      ) : (
        <table className="block w-full text-sm sm:table">
          <thead className="hidden border-b text-left text-muted-foreground sm:table-header-group">
            <tr>
              <th scope="col" className="px-5 py-2 font-medium">
                Variante
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Precio
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Stock
              </th>
              <th scope="col" className="px-5 py-2">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="block divide-y sm:table-row-group">
            {variantes.map((variante) => (
              <tr
                key={variante.id}
                className={cn(
                  "grid grid-cols-[1fr_auto] items-center gap-x-3 px-5 py-3 sm:table-row sm:p-0",
                  !variante.active && "text-muted-foreground",
                )}
              >
                <th
                  scope="row"
                  className="text-left font-normal sm:px-5 sm:py-3"
                >
                  <span className="block font-medium text-foreground">
                    {variante.name}
                    {!variante.active && (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                        No se vende
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {variante.sku}
                  </span>
                </th>
                <td className="col-start-1 tabular-nums sm:px-3 sm:py-3 sm:text-right">
                  {precio(variante.priceCents)}
                  <span className="sm:hidden"> · </span>
                  <span className="sm:hidden">
                    <Stock variante={variante} />
                  </span>
                </td>
                <td className="hidden px-3 py-3 text-right sm:table-cell">
                  <Stock variante={variante} />
                </td>
                <td className="col-start-2 row-span-2 row-start-1 text-right sm:px-5 sm:py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 sm:h-9"
                    onClick={() => setAbierta(variante)}
                  >
                    <Pencil aria-hidden="true" />
                    Editar<span className="sr-only"> {variante.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="border-t px-5 py-4">
        <Button variant="outline" onClick={() => setAbierta("nueva")}>
          <Plus aria-hidden="true" />
          Agregar variante
        </Button>
      </div>

      <Dialog
        open={abierta !== null}
        onOpenChange={(o) => !o && setAbierta(null)}
      >
        <DialogContent>
          {abierta !== null && (
            <FormularioVariante
              // Un formulario nuevo por variante: arranca con sus datos.
              key={abierta === "nueva" ? "nueva" : abierta.id}
              productoId={productoId}
              variante={abierta === "nueva" ? undefined : abierta}
              cerrar={() => setAbierta(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stock({ variante }: { variante: VariantePanel }) {
  if (variante.stock === 0) {
    return <span className="font-semibold text-destructive">Agotado</span>;
  }
  return (
    <span
      className={cn(
        "tabular-nums",
        variante.active &&
          variante.stock <= POCO_STOCK &&
          "font-semibold text-amber-800",
      )}
    >
      {variante.stock} {variante.stock === 1 ? "unidad" : "unidades"}
    </span>
  );
}

function FormularioVariante({
  productoId,
  variante,
  cerrar,
}: {
  productoId: string;
  variante?: VariantePanel;
  cerrar: () => void;
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [borrando, iniciarBorrado] = useTransition();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: {
      name: variante?.name ?? "",
      sku: variante?.sku ?? "",
      precio: variante ? String(variante.priceCents / 100) : "",
      stock: variante ? String(variante.stock) : "",
      active: variante?.active ?? true,
    },
  });

  const enviar = async ({ precio: soles, stock, ...datos }: Datos) => {
    setError(null);
    const cuerpo = {
      ...datos,
      priceCents: Math.round(Number(soles.replace(",", ".")) * 100),
      stock: Number(stock),
    };
    const resultado = variante
      ? await guardarVariante(variante.id, cuerpo)
      : await crearVariante(productoId, cuerpo);
    if (avisar(resultado)) cerrar();
    else if (!resultado.ok) setError(resultado.error);
  };

  const borrar = () =>
    iniciarBorrado(async () => {
      if (!variante) return;
      const resultado = await borrarVariante(variante.id);
      if (avisar(resultado)) cerrar();
    });

  const vendida = (variante?.orderCount ?? 0) > 0;

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(enviar)(e).catch(() => undefined)}
      className="grid gap-5"
    >
      <DialogHeader>
        <DialogTitle>
          {variante ? "Editar variante" : "Agregar variante"}
        </DialogTitle>
        <DialogDescription>
          Cada variante es lo que el cliente elige: un peso y molido, o un
          color.
        </DialogDescription>
      </DialogHeader>

      <Campo
        id={`${id}-nombre`}
        etiqueta="Nombre"
        ayuda="Separa las opciones con «·», como «250 g · Molido medio»."
        error={errors.name?.message}
      >
        <Input {...register("name")} />
      </Campo>
      <div className="grid grid-cols-2 gap-5">
        <Campo
          id={`${id}-precio`}
          etiqueta="Precio (S/)"
          error={errors.precio?.message}
        >
          <Input inputMode="decimal" {...register("precio")} />
        </Campo>
        <Campo
          id={`${id}-stock`}
          etiqueta="Stock"
          error={errors.stock?.message}
        >
          <Input inputMode="numeric" {...register("stock")} />
        </Campo>
      </div>
      <Campo
        id={`${id}-sku`}
        etiqueta="SKU"
        ayuda="Código interno único, como CA-JAE-250-M."
        error={errors.sku?.message}
      >
        <Input
          autoCapitalize="characters"
          spellCheck={false}
          {...register("sku")}
        />
      </Campo>
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <div className="flex items-start gap-3">
            <Switch
              id={`${id}-activa`}
              checked={field.value}
              onCheckedChange={field.onChange}
              aria-describedby={`${id}-activa-ayuda`}
              className="mt-0.5"
            />
            <div>
              <label htmlFor={`${id}-activa`} className="text-sm font-medium">
                Se vende
              </label>
              <p
                id={`${id}-activa-ayuda`}
                className="text-sm text-muted-foreground"
              >
                Apágala para dejar de ofrecerla sin borrarla.
              </p>
            </div>
          </div>
        )}
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}

      <DialogFooter className="gap-2 sm:justify-between">
        {variante && !vendida ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={borrando}
            onClick={borrar}
          >
            {borrando && (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            )}
            Borrar variante
          </Button>
        ) : variante ? (
          <p className="self-center text-xs text-muted-foreground sm:max-w-56">
            Ya tiene pedidos: no se puede borrar, solo dejar de venderla.
          </p>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          {variante ? "Guardar" : "Agregar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
