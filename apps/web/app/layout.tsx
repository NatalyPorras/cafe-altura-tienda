import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { TIENDA, URL_SITIO } from "@/lib/tienda";
import "./globals.css";

const titulos = Bricolage_Grotesque({
  variable: "--fuente-titulos",
  subsets: ["latin"],
});

const texto = Geist({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: {
    default: `${TIENDA.nombre} · Café peruano de especialidad`,
    template: `%s · ${TIENDA.nombre}`,
  },
  description: TIENDA.descripcion,
  openGraph: {
    siteName: TIENDA.nombre,
    locale: "es_PE",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f3ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${titulos.variable} ${texto.variable}`}>
      <body className="flex min-h-svh flex-col antialiased">{children}</body>
    </html>
  );
}
