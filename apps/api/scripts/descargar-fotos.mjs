// Descarga las fotos de los productos desde Pexels a prisma/fotos/<slug>.jpg,
// cuadradas de 1200 px. El seed las carga en la base de datos.
// Licencia: uso gratuito, sin atribución obligatoria (https://www.pexels.com/license/).
// Uso: node scripts/descargar-fotos.mjs
import { access, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const CARPETA = fileURLToPath(new URL("../prisma/fotos/", import.meta.url));
const LADO = 1200;
const PESO_MAXIMO = 600 * 1024;

/** [slug del producto, id de la foto en Pexels] */
const FOTOS = [
  ["chanchamayo-clasico", 5926957],
  ["villa-rica-honey", 41073558],
  ["quillabamba-geisha", 13427971],
  ["rodriguez-de-mendoza", 5472417],
  ["sandia", 7091089],
  ["jaen", 333524],
  ["blend-altura-espresso", 34563915],
  ["descafeinado", 15721394],
  ["prensa-francesa", 22608921],
  ["gotero-de-ceramica", 11494420],
  ["molino-manual", 29527482],
  ["taza-de-ceramica", 3187013],
  ["filtros-de-papel", 11494422],
];

await mkdir(CARPETA, { recursive: true });
let fallos = 0;

for (const [slug, id] of FOTOS) {
  const destino = `${CARPETA}${slug}.jpg`;
  const yaExiste = await access(destino).then(
    () => true,
    () => false,
  );
  if (yaExiste) {
    console.log(`ya estaba  ${slug}`);
    continue;
  }

  try {
    const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${LADO}&h=${LADO}&fit=crop`;
    const respuesta = await fetch(url, {
      headers: { accept: "image/jpeg" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!respuesta.ok) throw new Error(`respuesta ${respuesta.status}`);

    const datos = Buffer.from(await respuesta.arrayBuffer());
    if (datos[0] !== 0xff || datos[1] !== 0xd8) throw new Error("no es un JPG");
    if (datos.length > PESO_MAXIMO) throw new Error("pesa más de 600 KB");

    await writeFile(destino, datos);
    console.log(`lista      ${slug} (${Math.round(datos.length / 1024)} KB)`);
  } catch (error) {
    fallos++;
    console.error(`FALLÓ      ${slug}: ${error.cause?.code ?? error.message}`);
  }
}

console.log(
  fallos ? `\nFaltan ${fallos} fotos.` : "\nTodas las fotos están listas.",
);
process.exitCode = fallos ? 1 : 0;
