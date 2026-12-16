/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/**
 * Canal entre las páginas y el chat de ayuda (SupportChat), con un evento del navegador.
 * Las páginas dicen en qué paso está la persona, piden abrir el chat con una pregunta
 * o piden mostrar la burbuja «¿Te ayudo?». Solo funciona en el navegador.
 */
export type HelpContext = "crear-0" | "crear-1" | "crear-2" | "crear-3" | "panel" | "pagar" | "planes";

export type HelpDetail =
  | { type: "open"; faq?: string }
  | { type: "context"; ctx: HelpContext }
  | { type: "nudge"; text: string; key: string; faq?: string };

export const HELP_EVENT = "plaza:help";

const emit = (d: HelpDetail) => {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<HelpDetail>(HELP_EVENT, { detail: d }));
};

export const help = {
  /** Abre el chat y, si se da, responde la pregunta con ese id. */
  open: (faq?: string) => emit({ type: "open", faq }),
  /** Cambia las preguntas sugeridas según el paso o la pantalla. */
  context: (ctx: HelpContext) => emit({ type: "context", ctx }),
  /** Muestra la burbuja junto al botón (una vez por key y máximo 2 por visita). */
  nudge: (text: string, key: string, faq?: string) => emit({ type: "nudge", text, key, faq }),
};
