/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
export const cop = (n: number) => "$" + (Number(n) || 0).toLocaleString("es-CO");

export const hh = (h: number) => String(h).padStart(2, "0") + ":00";

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "negocio"
  );
}

export const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Hora actual en Colombia (UTC-5, sin horario de verano), con los minutos como decimales: 16.5 = 4:30 p. m. */
export function colombiaHour(date = new Date()) {
  return (date.getUTCHours() + 24 - 5) % 24 + date.getUTCMinutes() / 60;
}

/** Día actual en Colombia como fecha a medianoche UTC (para columnas @db.Date). daysAgo resta días. */
export function colombiaDay(daysAgo = 0, date = new Date()) {
  const d = new Date(date.getTime() - 5 * 3600_000); // UTC-5
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - daysAgo));
}

/** Días de la semana empezando en lunes. n es el número de getUTCDay (0 = domingo). */
export const WEEK = [
  { n: 1, short: "L", name: "lunes" }, { n: 2, short: "M", name: "martes" }, { n: 3, short: "M", name: "miércoles" },
  { n: 4, short: "J", name: "jueves" }, { n: 5, short: "V", name: "viernes" }, { n: 6, short: "S", name: "sábado" },
  { n: 0, short: "D", name: "domingo" },
] as const;

export const ALL_DAYS = "0123456";

/** Día de la semana en Colombia (0 = domingo). */
export const colombiaWeekday = (date = new Date()) => new Date(date.getTime() - 5 * 3600_000).getUTCDay();

/** Días marcados en un formulario ("days" repetido) como texto ordenado, por ejemplo "12345". */
export const cleanDays = (values: FormDataEntryValue[]) =>
  [...new Set(values.map(String).filter((v) => /^[0-6]$/.test(v)))].sort().join("");

/**
 * ¿Está abierto ahora? closeHour va de 0.25 a 24 (con minutos en decimales); si no es mayor que openHour, cierra al día siguiente
 * (un bar de 18:00 a 02:00 sigue abierto el sábado a la 1:00 si abrió el viernes).
 */
export function isOpen(openHour: number, closeHour: number, days: string = ALL_DAYS, date = new Date()) {
  const h = colombiaHour(date);
  const today = colombiaWeekday(date);
  const yesterday = (today + 6) % 7;
  const on = (d: number) => days.includes(String(d));
  if (closeHour > openHour) return on(today) && h >= openHour && h < closeHour;
  return (on(today) && h >= openHour) || (on(yesterday) && h < closeHour);
}

/** "Todos los días", "Lunes a sábado", "Viernes a domingo" o "Lunes, miércoles y viernes". */
export function daysLabel(days: string) {
  const list = WEEK.filter((d) => days.includes(String(d.n)));
  if (list.length === 7) return "Todos los días";
  if (!list.length) return "Sin días de atención";
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const idx = list.map((d) => WEEK.indexOf(d));
  const together = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (list.length >= 3 && together) return `${cap(list[0].name)} a ${list[list.length - 1].name}`;
  const names = list.map((d) => d.name);
  return cap(names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`);
}


export const onlyDigits = (s: string) => s.replace(/\D/g, "");

/** Número de WhatsApp con indicativo de Colombia. */
export function waNumber(whatsapp: string) {
  const d = onlyDigits(whatsapp);
  return d.startsWith("57") && d.length > 10 ? d : "57" + d;
}

export function initials(name: string) {
  const w = name.split(" ").filter((x) => x.length > 2).slice(0, 2);
  return (w.map((x) => x[0]).join("") || name[0] || "?").toUpperCase();
}

/**
 * Normaliza la dirección de una página web: agrega https:// si falta y solo acepta http(s) con un dominio real.
 * Devuelve "" si viene vacía y null si no es válida.
 */
export function cleanWebsite(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.username || u.password) return null;
    const out = u.toString();
    return out.length <= 200 ? out : null;
  } catch {
    return null;
  }
}

/** Dirección corta para mostrar: sin https://, www. ni la barra final. */
export const shortWebsite = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");

export const cleanHandle = (s: string) => s.trim().replace(/^@/, "").replace(/\s+/g, "");

export const addMonths = (d: Date, months: number) => {
  const r = new Date(d);
  r.setMonth(r.getMonth() + months);
  return r;
};
