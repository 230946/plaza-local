/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Prisma } from "@prisma/client";
import { POST_KIND_ICON } from "@/lib/constants";

export type PostCardData = {
  slug: string;
  title: string;
  summary: string;
  kind: string;
  zone: string;
  coverUrl: string | null;
  eventDate: Date | null;
  createdAt: Date;
  /** El negocio que lo publicó (null = Plaza Local). */
  business: { name: string; slug: string } | null;
};

export const postCardSelect = {
  slug: true, title: true, summary: true, kind: true, zone: true, coverUrl: true, eventDate: true, createdAt: true,
  business: { select: { name: true, slug: true } },
} as const;

/** Publicaciones que ve el público: publicadas y, si son de un negocio, que ese negocio siga activo. */
export const visiblePost = { published: true, OR: [{ businessId: null }, { business: { active: true } }] } satisfies Prisma.PostWhereInput;

const TZ = "America/Bogota";

/** "sáb 14 dic · 7:00 p. m." en hora de Colombia. */
export function eventLabel(d: Date) {
  const day = d.toLocaleDateString("es-CO", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("es-CO", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

export const dateLabel = (d: Date) => d.toLocaleDateString("es-CO", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });

/** Valor para <input type="datetime-local"> en hora de Colombia. */
export function toLocalInput(d: Date | null) {
  if (!d) return "";
  const c = new Date(d.getTime() - 5 * 3600_000); // UTC-5, sin horario de verano
  return c.toISOString().slice(0, 16);
}

/** "2026-12-14T19:00" (hora de Colombia) → Date. */
export function fromLocalInput(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00-05:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const kindIcon = (k: string) => POST_KIND_ICON[k] ?? "📰";

/** Separa el texto en párrafos (sin HTML: lo que escribe el admin se muestra como texto). */
export const paragraphs = (body: string) =>
  body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
