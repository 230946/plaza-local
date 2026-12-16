/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/**
 * Festivos de Colombia y temporadas turísticas, para el banner de los negocios Premium.
 * Festivos según la Ley 51 de 1983 (Ley Emiliani): varios se corren al lunes siguiente.
 */

/** Fecha "de calendario" en UTC (sin hora), para comparar días sin líos de zona horaria. */
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
/** Lunes siguiente (o el mismo día si ya es lunes). */
const toMonday = (d: Date) => addDays(d, (8 - d.getUTCDay()) % 7);

/** Domingo de Pascua (algoritmo anónimo gregoriano). */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return day(y, month, ((h + l - 7 * m + 114) % 31) + 1);
}

export type Holiday = { date: Date; name: string };

export function holidays(y: number): Holiday[] {
  const e = easter(y);
  return [
    { date: day(y, 1, 1), name: "Año Nuevo" },
    { date: toMonday(day(y, 1, 6)), name: "Reyes" },
    { date: toMonday(day(y, 3, 19)), name: "San José" },
    { date: addDays(e, -3), name: "Jueves Santo" },
    { date: addDays(e, -2), name: "Viernes Santo" },
    { date: day(y, 5, 1), name: "el Día del Trabajo" },
    { date: addDays(e, 43), name: "la Ascensión" },
    { date: addDays(e, 64), name: "Corpus Christi" },
    { date: addDays(e, 71), name: "el Sagrado Corazón" },
    { date: toMonday(day(y, 6, 29)), name: "San Pedro y San Pablo" },
    { date: day(y, 7, 20), name: "la Independencia" },
    { date: day(y, 8, 7), name: "la Batalla de Boyacá" },
    { date: toMonday(day(y, 8, 15)), name: "la Asunción" },
    { date: toMonday(day(y, 10, 12)), name: "el Día de la Raza" },
    { date: toMonday(day(y, 11, 1)), name: "Todos los Santos" },
    { date: toMonday(day(y, 11, 11)), name: "la Independencia de Cartagena" },
    { date: day(y, 12, 8), name: "la Inmaculada Concepción" },
    { date: day(y, 12, 25), name: "Navidad" },
  ];
}

export type Season = { title: string; subtitle: string; emoji: string };

const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fmt = (d: Date) => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]}`;

/**
 * ¿Hay temporada hoy? Devuelve el texto del banner o null.
 * Orden: Semana Santa, puente festivo, fin de año, mitad de año.
 * `now` se interpreta en hora de Colombia (UTC−5).
 */
export function seasonOn(now = new Date()): Season | null {
  const co = new Date(now.getTime() - 5 * 3_600_000);
  const today = day(co.getUTCFullYear(), co.getUTCMonth() + 1, co.getUTCDate());
  const y = today.getUTCFullYear();
  const within = (from: Date, to: Date) => today >= from && today <= to;

  const e = easter(y);
  if (within(addDays(e, -7), e))
    return { emoji: "🌴", title: "Semana Santa en tierra caliente", subtitle: "Los favoritos para estos días de descanso" };

  // Puente: del jueves anterior al lunes festivo (o del jueves al domingo si el festivo cae viernes)
  for (const h of holidays(y)) {
    const wd = h.date.getUTCDay();
    const from = wd === 1 ? addDays(h.date, -4) : wd === 5 ? addDays(h.date, -1) : null;
    const to = wd === 1 ? h.date : wd === 5 ? addDays(h.date, 2) : null;
    if (from && to && within(from, to))
      return { emoji: "🎉", title: `Puente festivo de ${h.name}`, subtitle: `Festivo el ${fmt(h.date)}: planes para el fin de semana largo` };
  }

  const m = today.getUTCMonth() + 1, d = today.getUTCDate();
  if (m === 12 || (m === 1 && d <= 12))
    return { emoji: "🎄", title: "Temporada de fin de año", subtitle: "Vacaciones, novenas y planes en familia" };
  if ((m === 6 && d >= 15) || (m === 7 && d <= 15))
    return { emoji: "☀️", title: "Vacaciones de mitad de año", subtitle: "Piscina, comida y planes para los que llegan" };
  return null;
}
