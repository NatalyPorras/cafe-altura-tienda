import { cloneElement, type ReactElement } from "react";
import { Label } from "@/components/ui/label";

/**
 * Etiqueta, control, ayuda y error de un campo. El control recibe el id y
 * las referencias de accesibilidad.
 */
export function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  opcional = false,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: React.ReactNode;
  error?: string;
  opcional?: boolean;
  children: ReactElement<React.InputHTMLAttributes<HTMLElement>>;
}) {
  const describe = [ayuda && `${id}-ayuda`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id}>
        {etiqueta}
        {opcional && " "}
        {opcional && (
          <span className="font-normal text-muted-foreground">(opcional)</span>
        )}
      </Label>
      {cloneElement(children, {
        id,
        "aria-invalid": Boolean(error) || undefined,
        "aria-describedby": describe || undefined,
      })}
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-sm text-muted-foreground">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Un select nativo con el aspecto de los inputs. */
export const claseSelect =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm";
