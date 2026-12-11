import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";

const titulos = Fraunces({
  variable: "--fuente-titulos",
  subsets: ["latin"],
  axes: ["opsz"],
});

const texto = Geist({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Café Altura · Café peruano de especialidad",
  description:
    "Café de altura de Junín, Pasco, Cusco, Amazonas, Puno y Cajamarca, tostado cada semana y enviado a todo el Perú.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${titulos.variable} ${texto.variable}`}>
      <body className="flex min-h-svh flex-col antialiased">{children}</body>
    </html>
  );
}
