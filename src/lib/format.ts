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

/** Hora actual en Colombia (UTC-5, sin horario de verano). */
export function colombiaHour(date = new Date()) {
  return (date.getUTCHours() + 24 - 5) % 24;
}

/** Día actual en Colombia como fecha a medianoche UTC (para columnas @db.Date). daysAgo resta días. */
export function colombiaDay(daysAgo = 0, date = new Date()) {
  const d = new Date(date.getTime() - 5 * 3600_000); // UTC-5
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - daysAgo));
}

export function isOpen(openHour: number, closeHour: number, date = new Date()) {
  const h = colombiaHour(date);
  return h >= openHour && h < closeHour;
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

export const cleanHandle = (s: string) => s.trim().replace(/^@/, "").replace(/\s+/g, "");

export const addMonths = (d: Date, months: number) => {
  const r = new Date(d);
  r.setMonth(r.getMonth() + months);
  return r;
};
