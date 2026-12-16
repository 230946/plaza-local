/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import { cookies } from "next/headers";
import { ZONE_COOKIE, ZONES } from "@/lib/constants";

export const isZone = (z?: string): z is (typeof ZONES)[number] => ZONES.includes(z as never);

/** Municipio del cliente: el de la URL o el que eligió antes (cookie). "todas" = sin filtro. */
export async function clientZone(fromUrl?: string) {
  const saved = decodeURIComponent((await cookies()).get(ZONE_COOKIE)?.value ?? "");
  const zona = isZone(fromUrl) ? fromUrl : !fromUrl && isZone(saved) ? saved : undefined;
  return { zona, chosen: !!zona || saved === "todas" };
}
