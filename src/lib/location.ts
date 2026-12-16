/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/**
 * Ubicación del negocio en Google Maps.
 * Si el dueño marcó el punto exacto (lat, lng), el botón abre ese punto. Si no, se busca por nombre, dirección,
 * barrio, municipio y departamento: así Google tiene más pistas que con «Manzana 21 casa 11» solo.
 */

const DEPARTMENT: Record<string, string> = { Girardot: "Cundinamarca", Ricaurte: "Cundinamarca", Flandes: "Tolima", Melgar: "Tolima" };

type Place = { name: string; address: string; barrio: string; zone: string; lat?: number | null; lng?: number | null };

export function mapsUrl(b: Place) {
  if (b.lat != null && b.lng != null) return `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;
  // La dirección vieja a veces ya trae el municipio («Cra 10 # 16-24, Girardot»): no repetirlo
  const zoneInAddress = b.address.toLowerCase().includes(b.zone.toLowerCase());
  const parts = [b.name, b.address, b.barrio && `Barrio ${b.barrio}`, !zoneInAddress && b.zone, DEPARTMENT[b.zone], "Colombia"];
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.filter(Boolean).join(", "))}`;
}

/** Zona de los cuatro municipios, con margen: evita guardar un punto que quedó en otra ciudad por error. */
export const inRegion = (lat: number, lng: number) => lat > 3.9 && lat < 4.7 && lng > -75.2 && lng < -74.4;

/**
 * Saca las coordenadas de un texto: «4.2961, -74.8132», un enlace largo de Google Maps
 * (…/@4.2961,-74.8132,17z, …?q=4.2961,-74.8132, …!3d4.2961!4d-74.8132) o la URL de destino de un enlace corto.
 */
export function parseCoords(text: string): { lat: number; lng: number } | null {
  let s = text.replace(/\+/g, " ");
  try {
    s = decodeURIComponent(s);
  } catch { /* un «%» suelto: se busca en el texto tal cual */ }
  const pats = [/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/, /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/, /(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})/];
  for (const p of pats) {
    const m = s.match(p);
    if (m) {
      const lat = Number(m[1]), lng = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
    }
  }
  return null;
}

/** Hosts de los enlaces cortos que comparte la app de Google Maps. Solo a estos se les sigue la redirección. */
const SHORT_HOSTS = ["maps.app.goo.gl", "goo.gl"];

/** Para un enlace corto (maps.app.goo.gl/…), pide a Google a dónde lleva y busca las coordenadas ahí. Solo en el servidor. */
export async function coordsFromShortLink(text: string): Promise<{ lat: number; lng: number } | null> {
  let url: URL;
  try {
    url = new URL(text.trim().match(/https?:\/\/\S+/)?.[0] ?? "");
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !SHORT_HOSTS.includes(url.hostname)) return null;
  // Hasta 3 saltos de redirección, sin descargar las páginas
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) }).catch(() => null);
    const next = res?.headers.get("location");
    if (!next) return null;
    const found = parseCoords(next);
    if (found) return found;
    url = new URL(next, url);
    if (url.protocol !== "https:" || !/(^|\.)google\.[a-z.]+$|(^|\.)goo\.gl$/.test(url.hostname)) return null;
  }
  return null;
}
