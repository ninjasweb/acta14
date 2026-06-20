import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vigía E-14",
  description:
    "Red ciudadana de preservación, trazabilidad y análisis técnico de formularios electorales E-14.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
