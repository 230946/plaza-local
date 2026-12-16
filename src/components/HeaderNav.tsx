/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

/** Páginas del comerciante: planes, crear página y su panel. */
const isOwnerPanel = (p: string) => /^\/negocio\/[^/]+\/admin/.test(p);
const isPlatformAdmin = (p: string) => p === "/admin" || p.startsWith("/admin/");
const isMerchantPage = (p: string) => p.startsWith("/comerciantes") || p.startsWith("/crear") || isOwnerPanel(p);

/** El cliente solo ve "Explorar"; los botones para negocios aparecen solo en las páginas del comerciante. */
export function HeaderNav() {
  const path = usePathname();
  if (isPlatformAdmin(path)) {
    return (
      <nav>
        <Link className="l" href="/admin/vida">Publicaciones</Link>
        <Link className="btn dark" href="/">Ver la plaza</Link>
        <ThemeToggle />
    </nav>
    );
  }
  if (!isMerchantPage(path)) {
    return (
      <nav>
        <Link className="l vida-l" href="/vida" aria-label="Vida local">🌴 <span className="vida-txt">Vida local</span></Link>
        <Link className="btn dark" href="/#explorar">Explorar</Link>
        <ThemeToggle />
    </nav>
    );
  }
  return (
    <nav>
      <Link className="l" href="/#explorar">Ver la plaza</Link>
      <Link className="l" href="/comerciantes#planes">Planes</Link>
      {!isOwnerPanel(path) && <Link className="btn dark" href="/crear">Crea tu página</Link>}
      <ThemeToggle />
    </nav>
  );
}
