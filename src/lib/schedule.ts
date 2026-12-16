/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { ALL_DAYS, cleanDays, colombiaDay, colombiaHour, daysLabel } from "./format";
import { holidays } from "./temporada";

/**
 * Horario por turnos: cada turno tiene sus días y sus horas (por ejemplo, lunes a viernes de 8 a 18 y fines de semana de 9 a 14).
 * Se guarda como JSON en Business.schedule. Los negocios viejos no lo tienen: se arma un turno con openDays, openHour y closeHour.
 * Las horas van en horas con decimales, de cuarto en cuarto: 16.5 son las 4:30 p. m.
 * open va de 0 a 23.75; close va de 0.25 a 24 (24 = medianoche). Si close no es mayor que open, el turno termina al día siguiente.
 */
export type Shift = { days: string; open: number; close: number };
type WithHours = {
  schedule?: string | null; openDays: string; openHour: number; closeHour: number;
  /** Festivos: normal | domingo | cerrado. Sin dato = normal. */
  holidayMode?: string | null;
  /** Si el día de descanso cae en festivo, abre ese día y descansa el siguiente. */
  restShift?: boolean | null;
};

export const HOLIDAY_MODES = [
  { id: "normal", label: "Abro normal, como cualquier día" },
  { id: "domingo", label: "Abro con el horario del domingo" },
  { id: "cerrado", label: "No abro en festivos" },
] as const;
export type HolidayMode = (typeof HOLIDAY_MODES)[number]["id"];
export const isHolidayMode = (v: unknown): v is HolidayMode => HOLIDAY_MODES.some((m) => m.id === v);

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

// ---- Festivos y descanso corrido ----

const holidayCache = new Map<number, Map<number, string>>();
/** Nombre del festivo de Colombia en esa fecha (medianoche UTC, como colombiaDay) o null. */
export function holidayName(d: Date): string | null {
  const y = d.getUTCFullYear();
  let m = holidayCache.get(y);
  if (!m) holidayCache.set(y, (m = new Map(holidays(y).map((h) => [h.date.getTime(), h.name]))));
  return m.get(d.getTime()) ?? null;
}

const DAY_MS = 86_400_000;
type Hours = Pick<Shift, "open" | "close">;
/** Por qué un día no abre aunque normalmente sí: festivo cerrado o descanso corrido. */
export type DayInfo = { hours: Hours[]; holiday: string | null; movedRest: boolean };

/** Turnos de la semana para ese día (0 = domingo), sin tener en cuenta festivos. */
const weekHours = (shifts: Shift[], wd: number) => shifts.filter((s) => s.days.includes(String(wd)));

/**
 * Horas que abre en una fecha (medianoche UTC del día en Colombia), teniendo en cuenta festivos y el descanso corrido:
 * - En un festivo: «cerrado» no abre; «domingo» usa el horario del domingo; «normal» el de ese día de la semana.
 * - Con descanso corrido, si el festivo cae en su día de descanso abre ese día (con el horario del día siguiente,
 *   o el del domingo si eligió «domingo») y descansa el día siguiente.
 */
export function dayInfo(b: WithHours, d: Date): DayInfo {
  const shifts = shiftsOf(b);
  const mode = isHolidayMode(b.holidayMode) ? b.holidayMode : "normal";
  const wd = d.getUTCDay();
  const holiday = holidayName(d);
  if (holiday) {
    if (mode === "cerrado") return { hours: [], holiday, movedRest: false };
    let hours = weekHours(shifts, mode === "domingo" ? 0 : wd);
    if (!hours.length && b.restShift && mode === "normal") hours = weekHours(shifts, (wd + 1) % 7);
    return { hours, holiday, movedRest: false };
  }
  // ¿Ayer fue festivo en su día de descanso y abrió? Entonces hoy descansa.
  const y = new Date(d.getTime() - DAY_MS);
  if (b.restShift && mode !== "cerrado" && holidayName(y) && !weekHours(shifts, y.getUTCDay()).length && dayInfo(b, y).hours.length)
    return { hours: [], holiday: null, movedRest: true };
  return { hours: weekHours(shifts, wd), holiday: null, movedRest: false };
}

/** ¿Está abierto ahora? Cuenta los turnos de hoy y los de ayer que pasan de medianoche. */
export function isOpenNow(b: WithHours, date = new Date()) {
  const t = colombiaHour(date);
  const today = colombiaDay(0, date);
  const overnight = (h: Hours) => h.close <= h.open;
  if (dayInfo(b, today).hours.some((h) => t >= h.open && (overnight(h) || t < h.close))) return true;
  return dayInfo(b, colombiaDay(1, date)).hours.some((h) => overnight(h) && t < h.close);
}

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
export function scheduleLines(b: WithHours) {
  const lines = shiftsOf(b).map((s) => `${daysLabel(s.days)}: ${shiftHours(s)}`);
  if (b.holidayMode === "domingo") lines.push("Festivos: con el horario del domingo");
  if (b.holidayMode === "cerrado") lines.push("Festivos: cerrado");
  if (b.restShift && b.holidayMode !== "cerrado") lines.push("Si su día de descanso es festivo, abre ese día y descansa el siguiente");
  return lines;
}

/** Horario de hoy para la cabecera del perfil: "Hoy 9:00 a. m. a 2:00 p. m.", "Hoy festivo: no abre"… */
export function todayLabel(b: WithHours, date = new Date()) {
  const info = dayInfo(b, colombiaDay(0, date));
  const when = info.holiday ? "Hoy festivo" : "Hoy";
  if (info.movedRest) return "Hoy no abre (descanso corrido por el festivo)";
  return info.hours.length ? `${when} ${shiftHours(info.hours[0])}` : `${when}${info.holiday ? ":" : ""} no abre`;
}

/**
 * Aviso para mañana cuando un festivo cambia lo de siempre: "Mañana es festivo: no abre",
 * "Mañana festivo: 9:00 a. m. a 2:00 p. m." o "Mañana martes no abre (descanso corrido por el festivo)". Si no, null.
 */
export function tomorrowNotice(b: WithHours, date = new Date()): string | null {
  const d = new Date(colombiaDay(0, date).getTime() + DAY_MS);
  const info = dayInfo(b, d);
  const usual = weekHours(shiftsOf(b), d.getUTCDay());
  if (info.movedRest) return `Mañana ${DAY_NAMES[d.getUTCDay()]} no abre (descanso corrido por el festivo)`;
  if (!info.holiday) return null;
  const same = info.hours.length === usual.length && info.hours.every((h, i) => h.open === usual[i].open && h.close === usual[i].close);
  if (same) return null;
  return info.hours.length ? `Mañana festivo: ${shiftHours(info.hours[0])}` : "Mañana es festivo: no abre";
}

export type ScheduleResult =
  | { ok: true; shifts: Shift[]; openDays: string; openHour: number; closeHour: number; holidayMode: HolidayMode; restShift: boolean }
  | { ok: false; error: string };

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
    // Festivos (si el formulario no los trae, como cualquier día)
    holidayMode: isHolidayMode(fd.get("holidays")) ? (fd.get("holidays") as HolidayMode) : "normal",
    restShift: fd.get("restShift") === "on",
  };
}
