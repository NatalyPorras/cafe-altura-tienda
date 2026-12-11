import { usuarioActual } from "@/lib/panel/sesion";
import { BotonSalir } from "./boton-salir";

export async function UsuarioLateral() {
  const usuario = await usuarioActual();
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 px-2">
        <p className="truncate text-sm font-semibold">{usuario.name}</p>
        <p className="truncate text-xs text-muted-foreground">Administración</p>
      </div>
      <BotonSalir compacto />
    </div>
  );
}
