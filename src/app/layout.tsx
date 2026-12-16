/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { HeaderNav } from "@/components/HeaderNav";
import { THEME_SCRIPT } from "@/components/ThemeToggle";
import { SupportChat } from "@/components/SupportChat";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "700", "800"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "Plaza Local", template: "%s · Plaza Local" },
  description: "Los negocios de tu ciudad en un solo lugar: menús, precios y pedidos directos por WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el modo claro/oscuro elegido se pone en <html> antes de que cargue React
    <html lang="es" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <header className="site-header">
          <div className="in">
            <Link className="logo" href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/djpos-logo.png" alt="" width={44} height={44} />
              <span className="logo-txt">
                Plaza Local
                <small>por DJPOS</small>
              </span>
            </Link>
            <HeaderNav />
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <span>© {new Date().getFullYear()} Plaza Local · por DJPOS</span>
          <Link href="/comerciantes">¿Tienes un negocio?</Link>
        </footer>
        <SupportChat whatsapp={process.env.PLAZA_WHATSAPP ?? ""} menuReader={!!process.env.ANTHROPIC_API_KEY} ai={!!process.env.ANTHROPIC_API_KEY} />
      </body>
    </html>
  );
}
