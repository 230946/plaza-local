import { WEEK } from "@/lib/format";

const hh = (h: number) => String(h % 24).padStart(2, "0") + ":00";

/**
 * Días de atención (botones) y horas de abrir y cerrar. Sirve en el formulario de crear y en el panel.
 * Envía: days (uno por día marcado, 0 = domingo), openHour y closeHour (1–24; si es menor que openHour, cierra al día siguiente).
 */
export function ScheduleFields({ days = "0123456", open = 8, close = 20 }: { days?: string; open?: number; close?: number }) {
  return (
    <>
      <fieldset className="days" aria-label="Días que atiendes">
        <legend>Días que atiendes</legend>
        <div className="dayrow">
        {WEEK.map((d) => (
          <label key={d.n} title={d.name}>
            <input type="checkbox" name="days" value={d.n} defaultChecked={days.includes(String(d.n))} />
            {d.short}
          </label>
        ))}
        </div>
      </fieldset>
      <div className="two">
        <label>Abre
          <select name="openHour" defaultValue={String(open)}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{hh(i)}</option>)}</select>
        </label>
        <label>Cierra
          <select name="closeHour" defaultValue={String(close)}>{Array.from({ length: 24 }, (_, i) => <option key={i + 1} value={i + 1}>{hh(i + 1)}</option>)}</select>
        </label>
      </div>
      <p className="small" style={{ margin: "-4px 0 0" }}>¿Cierras después de medianoche? Elige la hora en que cierras, por ejemplo 02:00.</p>
    </>
  );
}
