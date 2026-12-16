/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

/** Favoritos y vistos recientemente: se guardan solo en el celular del cliente (sin cuenta). */
const FAV = "pl_favs";
const RECENT = "pl_recent";
const EVT = "pl-mine";

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 30) : [];
  } catch {
    return [];
  }
}

function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

export const getFavs = () => read(FAV);
export const getRecent = () => read(RECENT);

export function toggleFav(slug: string) {
  const f = read(FAV);
  const on = !f.includes(slug);
  write(FAV, on ? [slug, ...f] : f.filter((s) => s !== slug));
  return on;
}

export function addRecent(slug: string) {
  write(RECENT, [slug, ...read(RECENT).filter((s) => s !== slug)].slice(0, 12));
}

export function onMineChange(fn: () => void) {
  window.addEventListener(EVT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVT, fn);
    window.removeEventListener("storage", fn);
  };
}
