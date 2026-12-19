import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TdyStoreProvider } from "@/context/TdyStoreContext";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export const metadata: Metadata = {
  title: "TDY — Finanzas Solidarias",
  description:
    "Aplicativo piloto PWA de finanzas solidarias, garantía escalonada, recompensas y casos de impacto auditados.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-PE">
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        <PwaRegistrar />
        <TdyStoreProvider>{children}</TdyStoreProvider>
      </body>
    </html>
  );
}
