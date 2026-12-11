// Achica una foto en el navegador antes de subirla: una foto de celular pesa
// 4 a 8 MB y la tienda la muestra a 1200 px como mucho.

const LADO_MAXIMO = 1600;

export async function achicarFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo).catch(() => {
    throw new Error("No pudimos abrir la foto. Prueba con un JPG o PNG.");
  });
  const escala = Math.min(
    1,
    LADO_MAXIMO / Math.max(imagen.width, imagen.height),
  );
  const ancho = Math.round(imagen.width * escala);
  const alto = Math.round(imagen.height * escala);

  // Si ya es chica y liviana, va tal cual.
  if (
    escala === 1 &&
    archivo.size < 800 * 1024 &&
    /^image\/(jpeg|png|webp)$/.test(archivo.type)
  ) {
    imagen.close();
    return archivo;
  }

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const contexto = lienzo.getContext("2d");
  if (!contexto) throw new Error("Tu navegador no pudo procesar la foto.");
  contexto.drawImage(imagen, 0, 0, ancho, alto);
  imagen.close();

  const exportar = (tipo: string) =>
    new Promise<Blob | null>((listo) => lienzo.toBlob(listo, tipo, 0.85));
  // WebP pesa menos; los navegadores que no lo generan devuelven PNG.
  const webp = await exportar("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpg = await exportar("image/jpeg");
  if (!jpg) throw new Error("Tu navegador no pudo procesar la foto.");
  return jpg;
}
