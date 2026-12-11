"use client";

import { ImagePlus, LoaderCircle, Pencil, Star, Trash2 } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import {
  borrarFoto,
  guardarFoto,
  ordenarFotos,
  subirFoto,
} from "@/app/panel/acciones";
import { Campo } from "@/components/panel/campo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { urlImagen } from "@/lib/api";
import { achicarFoto } from "@/lib/panel/achicar-foto";
import type { ImagenPanel } from "@/lib/panel/tipos";
import { avisar } from "../avisar";

const MAXIMO = 8;

export function Fotos({
  productoId,
  nombre,
  fotos,
}: {
  productoId: string;
  nombre: string;
  fotos: ImagenPanel[];
}) {
  const [pendiente, iniciar] = useTransition();

  const hacerPrincipal = (id: string) =>
    iniciar(async () => {
      avisar(
        await ordenarFotos(productoId, [
          id,
          ...fotos.map((foto) => foto.id).filter((otra) => otra !== id),
        ]),
      );
    });

  return (
    <div className="p-5">
      {fotos.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          Sin fotos: en la tienda se ve un dibujo de la bolsa. Sube al menos
          una.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {fotos.map((foto, i) => (
            <li
              key={foto.id}
              className="overflow-hidden rounded-xl border bg-background"
            >
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- la sirve la API con caché larga */}
                <img
                  src={urlImagen(foto)}
                  alt={foto.alt}
                  width={foto.width}
                  height={foto.height}
                  className="aspect-square w-full object-cover"
                />
                {i === 0 && (
                  <span className="absolute top-2 left-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                    Principal
                  </span>
                )}
              </div>
              <div className="grid gap-2 p-3">
                <p
                  className="line-clamp-2 text-xs text-muted-foreground"
                  title={foto.alt}
                >
                  {foto.alt}
                </p>
                <div className="flex flex-wrap gap-1">
                  {i > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      title="Usar como principal"
                      aria-label={`Usar como principal: ${foto.alt}`}
                      disabled={pendiente}
                      onClick={() => hacerPrincipal(foto.id)}
                    >
                      <Star aria-hidden="true" />
                    </Button>
                  )}
                  <EditarDescripcion foto={foto} />
                  <BorrarFoto foto={foto} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {fotos.length < MAXIMO ? (
        <SubirFoto productoId={productoId} nombre={nombre} />
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Llegaste al máximo de {MAXIMO} fotos. Borra una para subir otra.
        </p>
      )}
    </div>
  );
}

function SubirFoto({
  productoId,
  nombre,
}: {
  productoId: string;
  nombre: string;
}) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [subiendo, iniciar] = useTransition();

  const elegir = (nuevo: File | undefined) => {
    setError(null);
    if (vista) URL.revokeObjectURL(vista);
    setArchivo(nuevo ?? null);
    setVista(nuevo ? URL.createObjectURL(nuevo) : null);
  };

  const limpiar = () => {
    elegir(undefined);
    setAlt("");
    if (entrada.current) entrada.current.value = "";
  };

  const subir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivo) return setError("Elige una foto para subir.");
    if (alt.trim().length < 3) {
      return setError(
        "Describe la foto en pocas palabras: ayuda a quien no la ve.",
      );
    }
    iniciar(async () => {
      try {
        const foto = await achicarFoto(archivo);
        const formulario = new FormData();
        formulario.set("alt", alt.trim());
        formulario.set("file", foto, archivo.name);
        const resultado = await subirFoto(productoId, formulario);
        if (avisar(resultado)) limpiar();
        else if (!resultado.ok) setError(resultado.error);
      } catch (problema) {
        setError(
          problema instanceof Error
            ? problema.message
            : "No pudimos subir la foto. Inténtalo de nuevo.",
        );
      }
    });
  };

  return (
    <form
      onSubmit={subir}
      className="mt-5 grid gap-4 rounded-xl border border-dashed p-4"
      noValidate
    >
      <p className="font-medium">Subir una foto</p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <label
          htmlFor={`${id}-archivo`}
          className="flex aspect-square w-32 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border bg-muted/50 text-center text-xs text-muted-foreground hover:bg-muted"
        >
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa local
            <img src={vista} alt="" className="size-full object-cover" />
          ) : (
            <>
              <ImagePlus aria-hidden="true" className="size-6" />
              Elegir foto
            </>
          )}
        </label>
        <div className="grid flex-1 gap-4">
          <input
            ref={entrada}
            id={`${id}-archivo`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="w-full min-w-0 text-sm file:mr-3 file:h-9 file:rounded-md file:border file:bg-background file:px-3 file:text-sm file:font-medium"
            onChange={(e) => elegir(e.target.files?.[0])}
          />
          <Campo
            id={`${id}-alt`}
            etiqueta="¿Qué se ve en la foto?"
            ayuda="Para quien usa lector de pantalla y para Google."
          >
            <Input
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              maxLength={140}
              placeholder={`Bolsa de ${nombre} sobre una mesa de madera`}
            />
          </Campo>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        JPG, PNG o WebP de al menos 400 × 400 px. Se achica sola antes de
        subirla; las fotos cuadradas se ven mejor en el catálogo.
      </p>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" disabled={subiendo}>
          {subiendo && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          Subir foto
        </Button>
      </div>
    </form>
  );
}

function EditarDescripcion({ foto }: { foto: ImagenPanel }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [alt, setAlt] = useState(foto.alt);
  const [guardando, iniciar] = useTransition();

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(o) => {
        setAbierto(o);
        if (o) setAlt(foto.alt);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          title="Editar descripción"
          aria-label={`Editar descripción: ${foto.alt}`}
        >
          <Pencil aria-hidden="true" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Descripción de la foto</AlertDialogTitle>
          <AlertDialogDescription>
            Cuenta en pocas palabras qué se ve, para quien no puede verla.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Campo id={`${id}-alt`} etiqueta="¿Qué se ve en la foto?">
          <Input
            value={alt}
            maxLength={140}
            onChange={(e) => setAlt(e.target.value)}
          />
        </Campo>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button
            disabled={guardando || alt.trim().length < 3}
            onClick={() =>
              iniciar(async () => {
                if (avisar(await guardarFoto(foto.id, alt.trim())))
                  setAbierto(false);
              })
            }
          >
            {guardando && (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            )}
            Guardar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BorrarFoto({ foto }: { foto: ImagenPanel }) {
  const [borrando, iniciar] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 text-destructive hover:text-destructive"
          title="Borrar foto"
          aria-label={`Borrar foto: ${foto.alt}`}
          disabled={borrando}
        >
          {borrando ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <Trash2 aria-hidden="true" />
          )}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Borrar esta foto?</AlertDialogTitle>
          <AlertDialogDescription>
            Sale de la tienda y no se puede recuperar. Si la necesitas otra vez,
            tendrás que subirla de nuevo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              iniciar(async () => {
                avisar(await borrarFoto(foto.id));
              })
            }
          >
            Borrar foto
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
