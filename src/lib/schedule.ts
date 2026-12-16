import { ALL_DAYS, cleanDays, colombiaWeekday, daysLabel, isOpen } from "./format";

/**
 * Horario por turnos: cada turno tiene sus días y sus horas (por ejemplo, lunes a viernes de 8 a 18 y fines de semana de 9 a 14).
 * Se guarda como JSON en Business.schedule. Los negocios viejos no lo tienen: se arma un turno con openDays, openHour y closeHour.
 * Las horas van en horas con decimales, de cuarto en cuarto: 16.5 son las 4:30 p. m.
 * open va de 0 a 23.75; close va de 0.25 a 24 (24 = medianoche). Si close no es mayor que open, el turno termina al día siguiente.
 */
export type Shift = { days: string; open: number; close: number };
type WithHours = { schedule?: string | null; openDays: string; openHour: number; closeHour: number };

export const MAX_SHIFTS = 3;

/** Minutos que se pueden elegir. */
export const MINUTES = [0, 15, 30, 45] as const;

const quarter = (h: number) => Number.isInteger(h * 4);

const validShift = (s: unknown): s is Shift => {
  const x = s as Shift;
  return !!x && typeof x.days === "string" && /^[0-6]+$/.test(x.days) &&
    typeof x.open === "number" && quarter(x.open) && x.open >= 0 && x.open < 24 &&
    typeof x.close === "number" && quarter(x.close) && x.close > 0 && x.close <= 24 && x.close % 24 !== x.open;
};

/** Turnos del negocio, ordenados como la semana (el que empieza más temprano en la semana va primero). */
export function shiftsOf(b: WithHours): Shift[] {
  try {
    const list = JSON.parse(b.schedule || "null");
    if (Array.isArray(list) && list.length && list.every(validShift)) return list;
  } catch { /* horario viejo */ }
  return [{ days: b.openDays || ALL_DAYS, open: b.openHour, close: b.closeHour }];
}

export const isOpenNow = (b: WithHours, date = new Date()) =>
  shiftsOf(b).some((s) => isOpen(s.open, s.close, s.days, date));

/** "9:00 a. m.", "12:00 m." (mediodía), "4:00 p. m.", "12:00 a. m." */
export function ampm(h: number) {
  const x = h % 24;
  const hr = Math.floor(x);
  const mm = String(Math.round((x - hr) * 60)).padStart(2, "0");
  const nb = " ";
  // Espacios que no se cortan: "p. m." nunca queda partido entre dos líneas
  if (x === 12) return `12:00${nb}m.`;
  return `${hr % 12 || 12}:${mm}${nb}${hr < 12 ? `a.${nb}m.` : `p.${nb}m.`}`;
}


/** Hora de cierre: la de las 24 se lee mejor como "medianoche". */
export const closeLabel = (h: number) => (h % 24 === 0 ? "medianoche" : ampm(h));

export const shiftHours = (s: Pick<Shift, "open" | "close">) => `${ampm(s.open)} a ${closeLabel(s.close)}`;

/** Una línea por turno: "Lunes a viernes: 8:00 a. m. a 6:00 p. m." */
export const scheduleLines = (b: WithHours) => shiftsOf(b).map((s) => `${daysLabel(s.days)}: ${shiftHours(s)}`);

/** Horario de hoy para la cabecera del perfil: "Hoy 9:00 a. m. a 2:00 p. m." o "Hoy no abre". */
export function todayLabel(b: WithHours, date = new Date()) {
  const today = String(colombiaWeekday(date));
  const s = shiftsOf(b).find((x) => x.days.includes(today));
  return s ? `Hoy ${shiftHours(s)}` : "Hoy no abre";
}

export type ScheduleResult = { ok: true; shifts: Shift[]; openDays: string; openHour: number; closeHour: number } | { ok: false; error: string };

const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/**
 * Lee los turnos del formulario (days0, open0, close0, days1…). Valida que cada turno tenga días y horas distintas
 * y que un día no esté en dos turnos. Devuelve además los campos viejos (para lo que aún los usa).
 */
export function readScheduleForm(fd: FormData): ScheduleResult {
  const shifts: Shift[] = [];
  for (let i = 0; i < MAX_SHIFTS; i++) {
    if (fd.get(`open${i}`) === null) continue;
    const days = cleanDays(fd.getAll(`days${i}`));
    // Hora (open{i}, close{i}) y minutos aparte (openm{i}, closem{i}: 0, 15, 30 o 45; si no vienen, 0)
    const mins = (k: string) => {
      const m = Number(fd.get(k) ?? 0);
      return (MINUTES as readonly number[]).includes(m) ? m / 60 : NaN;
    };
    const open = Number(fd.get(`open${i}`)) + mins(`openm${i}`);
    let close = Number(fd.get(`close${i}`)) + mins(`closem${i}`);
    if (close > 24) close -= 24; // «12 a. m. (medianoche)» y 15 minutos = 0:15 del día siguiente
    const n = shifts.length + 1;
    if (!days) return { ok: false, error: `Marca los días del horario ${n}.` };
    const s = { days, open, close };
    if (!validShift(s)) return { ok: false, error: `En el horario ${n}, la hora de abrir y la de cerrar no pueden ser la misma.` };
    // Abrir en la tarde y "cerrar" a las 12 del mediodía siguiente casi siempre es un error: querían medianoche
    if (open > 12 && close === 12) return { ok: false, error: `En el horario ${n} elegiste cerrar a las 12:00 m. (mediodía del día siguiente). Si cierras a medianoche, elige 12:00 a. m. (medianoche).` };
    const repeated = [...days].find((d) => shifts.some((x) => x.days.includes(d)));
    if (repeated) return { ok: false, error: `El ${DAY_NAMES[Number(repeated)]} está en dos horarios. Déjalo solo en uno.` };
    shifts.push(s);
  }
  if (!shifts.length) return { ok: false, error: "Marca al menos un día en que atiendes." };
  return {
    ok: true,
    shifts,
    openDays: cleanDays(shifts.flatMap((s) => [...s.days])),
    // Columnas viejas en horas enteras (solo de respaldo; el horario real es el JSON de turnos)
    openHour: Math.floor(shifts[0].open),
    closeHour: Math.max(1, Math.ceil(shifts[0].close)),
  };
}
