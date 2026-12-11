import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "700", "800"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "Plaza Local", template: "%s · Plaza Local" },
  description: "Los negocios de tu ciudad en un solo lugar: menús, precios y pedidos directos por WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={archivo.variable}>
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
            <nav>
              <Link className="l" href="/#explorar">Explorar</Link>
              <Link className="l" href="/comerciantes">Para negocios</Link>
              <Link className="btn dark" href="/crear">Crea tu página</Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
