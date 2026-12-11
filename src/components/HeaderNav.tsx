"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Páginas del comerciante: planes, crear página y su panel. */
const isOwnerPanel = (p: string) => /^\/negocio\/[^/]+\/admin/.test(p);
const isMerchantPage = (p: string) => p.startsWith("/comerciantes") || p.startsWith("/crear") || isOwnerPanel(p);

/** El cliente solo ve "Explorar"; los botones para negocios aparecen solo en las páginas del comerciante. */
export function HeaderNav() {
  const path = usePathname();
  if (!isMerchantPage(path)) {
    return (
      <nav>
        <Link className="btn dark" href="/#explorar">Explorar</Link>
      </nav>
    );
  }
  return (
    <nav>
      <Link className="l" href="/#explorar">Ver la plaza</Link>
      <Link className="l" href="/comerciantes#planes">Planes</Link>
      {!isOwnerPanel(path) && <Link className="btn dark" href="/crear">Crea tu página</Link>}
    </nav>
  );
}
