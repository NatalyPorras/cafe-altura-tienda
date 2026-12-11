import { cn } from "cn";
import { type Imagen, urlImagen } from "@/lib/api";

/**
 * La foto del producto o, si todavía no tiene, una bolsa de café dibujada
 * con el nombre: la tienda se ve completa aunque falten fotos.
 */
export function FotoProducto({
  imagen,
  nombre,
  categoria,
  prioridad = false,
  tamanos = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  className,
}: {
  imagen: Imagen | null;
  nombre: string;
  categoria: string;
  prioridad?: boolean;
  tamanos?: string;
  className?: string;
}) {
  if (imagen) {
    return (
      // Las fotos ya vienen del tamaño justo desde la API (servidas con
      // caché de un año), así que no pasan por el optimizador de Next.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={urlImagen(imagen)}
        alt={imagen.alt}
        width={imagen.width}
        height={imagen.height}
        sizes={tamanos}
        loading={prioridad ? "eager" : "lazy"}
        fetchPriority={prioridad ? "high" : undefined}
        decoding="async"
        className={cn("size-full object-cover", className)}
      />
    );
  }
  return <Dibujo nombre={nombre} categoria={categoria} className={className} />;
}

const COLORES: Record<string, { fondo: string; bolsa: string; texto: string }> =
  {
    "cafe-en-grano": {
      fondo: "oklch(0.9 0.035 75)",
      bolsa: "oklch(0.62 0.07 65)",
      texto: "oklch(0.98 0.01 85)",
    },
    "cafe-molido": {
      fondo: "oklch(0.89 0.03 150)",
      bolsa: "oklch(0.37 0.065 158)",
      texto: "oklch(0.98 0.01 85)",
    },
    accesorios: {
      fondo: "oklch(0.92 0.02 40)",
      bolsa: "oklch(0.52 0.16 30)",
      texto: "oklch(0.98 0.01 85)",
    },
  };

function Dibujo({
  nombre,
  categoria,
  className,
}: {
  nombre: string;
  categoria: string;
  className?: string;
}) {
  const color = COLORES[categoria] ?? COLORES["cafe-en-grano"];
  const accesorio = categoria === "accesorios";
  const palabras = nombre.split(" ").slice(0, 3);

  return (
    <svg
      viewBox="0 0 400 400"
      role="img"
      aria-label={`${nombre} (foto pendiente)`}
      className={cn("size-full", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="400" fill={color.fondo} />
      {/* Curvas de nivel, como en un mapa de altura. */}
      <g fill="none" stroke={color.bolsa} strokeOpacity="0.18" strokeWidth="2">
        <path d="M-20 300c80-40 140 20 220-20s120-60 220-30" />
        <path d="M-20 330c80-40 140 20 220-20s120-60 220-30" />
        <path d="M-20 360c80-40 140 20 220-20s120-60 220-30" />
      </g>
      {accesorio ? (
        <g>
          <path
            d="M120 170h150l-14 120a24 24 0 0 1-24 21h-74a24 24 0 0 1-24-21Z"
            fill={color.bolsa}
          />
          <path
            d="M270 195h12a26 26 0 0 1 0 52h-18"
            fill="none"
            stroke={color.bolsa}
            strokeWidth="14"
          />
          <path
            d="M165 150c-8-14 8-22 0-36M200 150c-8-14 8-22 0-36M235 150c-8-14 8-22 0-36"
            fill="none"
            stroke={color.bolsa}
            strokeOpacity="0.5"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          <path d="M128 92h144l10 26v212H118V118Z" fill={color.bolsa} />
          <path d="M128 92h144l10 26H118Z" fill="#000" fillOpacity="0.12" />
          <rect
            x="140"
            y="170"
            width="120"
            height="104"
            rx="10"
            fill={color.texto}
            fillOpacity="0.95"
          />
          <ellipse
            cx="200"
            cy="196"
            rx="9"
            ry="13"
            transform="rotate(30 200 196)"
            fill="oklch(0.52 0.16 30)"
          />
          {palabras.map((palabra, i) => (
            <text
              key={i}
              x="200"
              y={228 + i * 16}
              textAnchor="middle"
              fontFamily="var(--fuente-titulos), sans-serif"
              fontWeight="700"
              fontSize="14"
              fill="oklch(0.23 0.025 45)"
            >
              {palabra}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}
