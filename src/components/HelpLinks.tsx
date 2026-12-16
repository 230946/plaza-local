/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect } from "react";
import { help } from "@/lib/help";

/** Enlace «¿Dudas? Pregúntale a la ayuda»: abre el chat con la pregunta faq ya respondida. */
export function HelpLink({ faq, label = "¿Dudas? Pregúntale a la ayuda" }: { faq?: string; label?: string }) {
  return (
    <button type="button" className="help-link" onClick={() => help.open(faq)}>
      💬 {label}
    </button>
  );
}

/** Muestra la burbuja de ayuda después de unos segundos (por ejemplo, la primera vez en el panel). */
export function HelpNudge({ text, id, faq, delay = 2500 }: { text: string; id: string; faq?: string; delay?: number }) {
  useEffect(() => {
    const t = setTimeout(() => help.nudge(text, id, faq), delay);
    return () => clearTimeout(t);
  }, [text, id, faq, delay]);
  return null;
}
