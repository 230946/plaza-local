/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect, useState } from "react";

export const THEME_KEY = "pl_theme";

/**
 * Se pone en el <head> antes de pintar: aplica el modo que eligió la persona (claro u oscuro) y evita el parpadeo.
 * Sin elección, la página sigue el modo del celular (color-scheme: light dark en globals.css).
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const effective = () =>
  (document.documentElement.dataset.theme as "light" | "dark" | undefined) ??
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

/** Botón ☀️/🌙 del encabezado: cambia entre modo claro y oscuro y lo recuerda en este celular. */
export function ThemeToggle() {
  const [mode, setMode] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    setMode(effective());
    // Si no ha elegido, seguir al celular cuando cambie (por ejemplo, de noche)
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setMode(effective());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = () => {
    const next = effective() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* modo privado */ }
    setMode(next);
  };

  const label = mode === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <span aria-hidden="true">{mode === null ? "" : mode === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
