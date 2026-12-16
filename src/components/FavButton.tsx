/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect, useState } from "react";
import { getFavs, onMineChange, toggleFav } from "@/lib/mine";

/** Corazón para guardar un negocio en "Mis favoritos". */
export function FavButton({ slug, name, big }: { slug: string; name: string; big?: boolean }) {
  const [on, setOn] = useState(false);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    const sync = () => setOn(getFavs().includes(slug));
    sync();
    return onMineChange(sync);
  }, [slug]);

  return (
    <button
      type="button"
      className={`fav${big ? " big" : ""}${on ? " on" : ""}${pop ? " pop" : ""}`}
      aria-pressed={on}
      aria-label={on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOn(toggleFav(slug));
        setPop(true);
        setTimeout(() => setPop(false), 400);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z" />
      </svg>
    </button>
  );
}
