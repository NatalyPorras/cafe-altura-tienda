import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { ALT_IMAGEN_OG } from "@/lib/metadatos";
import { TIENDA } from "@/lib/tienda";

// Imagen que se ve al compartir la tienda en WhatsApp o redes.
// Se genera una sola vez al compilar.

export const alt = ALT_IMAGEN_OG;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Fuentes y foto se leen al cargar el módulo, como en la guía de Next.js.
const [titulos, texto, foto] = await Promise.all([
  readFile(
    join(
      process.cwd(),
      "assets/fuentes",
      "bricolage-grotesque-latin-700-normal.woff",
    ),
  ),
  readFile(
    join(process.cwd(), "assets/fuentes", "geist-sans-latin-500-normal.woff"),
  ),
  readFile(join(process.cwd(), "assets", "foto-redes.jpg")),
]);

const CREMA = "#faf6ef";
const VERDE = "#1d4a32";
const CEREZA = "#b2392b";
const TINTA = "#271913";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundColor: CREMA,
        fontFamily: "Geist",
        color: TINTA,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 660,
          padding: "0 64px 0 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <path d="M2 27 12.5 11l5 7.2L21 13l9 14Z" fill={VERDE} />
            <ellipse
              cx="21"
              cy="7"
              rx="3.4"
              ry="4.6"
              transform="rotate(32 21 7)"
              fill={CEREZA}
            />
          </svg>
          <div style={{ fontFamily: "Bricolage", fontSize: 40 }}>
            {TIENDA.nombre}
          </div>
        </div>
        <div
          style={{
            fontFamily: "Bricolage",
            fontSize: 76,
            lineHeight: 1.02,
            letterSpacing: -2,
            marginTop: 40,
          }}
        >
          Café de altura, tostado cada semana
        </div>
        <div
          style={{
            fontSize: 30,
            lineHeight: 1.35,
            marginTop: 24,
            color: "#5d5047",
          }}
        >
          Granos de seis regiones del Perú, con envío a todo el país.
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 36,
            padding: "14px 26px",
            borderRadius: 12,
            backgroundColor: VERDE,
            color: CREMA,
            fontSize: 28,
            alignSelf: "flex-start",
          }}
        >
          Ver la tienda →
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image */}
      <img
        src={`data:image/jpeg;base64,${foto.toString("base64")}`}
        alt=""
        width={540}
        height={630}
        style={{ objectFit: "cover" }}
      />
    </div>,
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: titulos, weight: 700, style: "normal" },
        { name: "Geist", data: texto, weight: 500, style: "normal" },
      ],
    },
  );
}
