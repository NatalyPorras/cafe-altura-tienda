"use server";

import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { ErrorApi, pedir } from "@/lib/api";
import { TAG_CATALOGO } from "@/lib/catalogo";
import { apiPanel, COOKIE_SESION, DURACION_SESION } from "@/lib/panel/sesion";
import type {
  DatosProducto,
  DatosVariante,
  EstadoPreparacion,
  PedidoPanel,
  ProductoPanel,
  Resultado,
  UsuarioPanel,
} from "@/lib/panel/tipos";

/** Corre la acción, vuelve a pintar la página y devuelve el error legible. */
async function ejecutar<T>(
  accion: () => Promise<T>,
  { mensaje, catalogo = false }: { mensaje?: string; catalogo?: boolean } = {},
): Promise<Resultado<T>> {
  try {
    const datos = await accion();
    // Los productos, el stock y las fotos también se ven en la tienda.
    if (catalogo) updateTag(TAG_CATALOGO);
    refresh();
    return { ok: true, datos, mensaje };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ErrorApi) return { ok: false, error: error.message };
    return {
      ok: false,
      error: "Algo salió mal. Inténtalo de nuevo en un momento.",
    };
  }
}

const json = (cuerpo: unknown) => JSON.stringify(cuerpo);

// ---------- Sesión ----------

/**
 * El navegador inicia sesión directo con la API (así el límite de intentos
 * cuenta por persona) y entrega aquí el token, que queda en una cookie httpOnly.
 */
export async function abrirSesion(
  token: string,
  volver?: string,
): Promise<Resultado> {
  try {
    await pedir<UsuarioPanel>("/auth/me", {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    return {
      ok: false,
      error: "No pudimos iniciar la sesión. Inténtalo de nuevo.",
    };
  }
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION,
  });
  // Solo se vuelve a páginas del panel, nunca a otra dirección.
  redirect(volver?.startsWith("/panel/") ? volver : "/panel");
}

/** Borra la cookie; el botón de salir luego recarga la página completa. */
export async function olvidarSesion() {
  (await cookies()).delete(COOKIE_SESION);
}

/** Para el formulario sin JavaScript. */
export async function cerrarSesion() {
  await olvidarSesion();
  redirect("/panel/entrar");
}

// ---------- Pedidos ----------

const MENSAJES_ESTADO: Record<EstadoPreparacion, string> = {
  PAID: "El pedido volvió a «Pagado».",
  PREPARING: "Pedido en preparación.",
  SHIPPED: "Pedido enviado. Le avisamos al cliente por correo.",
  DELIVERED: "Pedido marcado como entregado.",
};

export async function cambiarEstadoPedido(
  id: string,
  status: EstadoPreparacion,
) {
  return ejecutar(
    () =>
      apiPanel<PedidoPanel>(`/orders/${id}/status`, {
        method: "PATCH",
        body: json({ status }),
      }),
    { mensaje: MENSAJES_ESTADO[status] },
  );
}

// ---------- Productos ----------

export async function crearProducto(datos: DatosProducto) {
  const resultado = await ejecutar(
    () =>
      apiPanel<ProductoPanel>("/admin/products", {
        method: "POST",
        body: json(datos),
      }),
    { catalogo: true },
  );
  if (!resultado.ok) return resultado;
  // Recién creado no tiene variantes: se sigue en su página para agregarlas.
  redirect(`/panel/productos/${resultado.datos.id}?nuevo=1`);
}

export async function guardarProducto(
  id: string,
  datos: Partial<DatosProducto>,
  mensaje = "Cambios guardados.",
) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/products/${id}`, {
        method: "PATCH",
        body: json(datos),
      }),
    { mensaje, catalogo: true },
  );
}

export async function borrarProducto(id: string) {
  const resultado = await ejecutar(
    () => apiPanel<null>(`/admin/products/${id}`, { method: "DELETE" }),
    { catalogo: true },
  );
  if (!resultado.ok) return resultado;
  redirect("/panel/productos?borrado=1");
}

export async function crearVariante(productoId: string, datos: DatosVariante) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/products/${productoId}/variants`, {
        method: "POST",
        body: json(datos),
      }),
    { mensaje: "Variante agregada.", catalogo: true },
  );
}

export async function guardarVariante(
  id: string,
  datos: Partial<DatosVariante>,
  mensaje = "Variante guardada.",
) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/variants/${id}`, {
        method: "PATCH",
        body: json(datos),
      }),
    { mensaje, catalogo: true },
  );
}

export async function borrarVariante(id: string) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/variants/${id}`, { method: "DELETE" }),
    { mensaje: "Variante borrada.", catalogo: true },
  );
}

// ---------- Fotos ----------

/** Recibe el formulario con `file` y `alt` y lo reenvía tal cual a la API. */
export async function subirFoto(productoId: string, formulario: FormData) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/products/${productoId}/images`, {
        method: "POST",
        body: formulario,
      }),
    { mensaje: "Foto subida.", catalogo: true },
  );
}

export async function guardarFoto(id: string, alt: string) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/images/${id}`, {
        method: "PATCH",
        body: json({ alt }),
      }),
    { mensaje: "Descripción guardada.", catalogo: true },
  );
}

export async function ordenarFotos(productoId: string, ids: string[]) {
  return ejecutar(
    () =>
      apiPanel<ProductoPanel>(`/admin/products/${productoId}/images/order`, {
        method: "PUT",
        body: json({ ids }),
      }),
    { mensaje: "Foto principal cambiada.", catalogo: true },
  );
}

export async function borrarFoto(id: string) {
  return ejecutar(
    () => apiPanel<ProductoPanel>(`/admin/images/${id}`, { method: "DELETE" }),
    { mensaje: "Foto borrada.", catalogo: true },
  );
}
