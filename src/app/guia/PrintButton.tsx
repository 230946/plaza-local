/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn ghost" onClick={() => window.print()}>Imprimir</button>
  );
}
