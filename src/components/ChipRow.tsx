/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect, useRef } from "react";

/**
 * Fila de botones de filtro (categorías, tipos). En el celular se desliza de lado:
 * al cargar, la mueve para que el botón elegido quede a la vista y no escondido a la derecha.
 */
export function ChipRow({ label, className = "cats", children }: { label: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = ref.current;
    const on = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !on || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  });
  return (
    <nav ref={ref} className={className} aria-label={label}>
      {children}
    </nav>
  );
}
