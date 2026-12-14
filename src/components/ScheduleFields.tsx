"use client";

import { useState } from "react";
import { WEEK } from "@/lib/format";
import { ampm, MAX_SHIFTS, type Shift } from "@/lib/schedule";

/**
 * Días y horas de atención, con uno o varios horarios (por ejemplo, entre semana y fines de semana).
 * Envía por cada horario i: days{i} (un valor por día marcado, 0 = domingo), open{i} y close{i} (1–24).
 * Al marcar un día en un horario se quita de los demás, para que no quede repetido.
 */
/** En la lista, las 12 del día y las de la noche dicen cuál es: "12:00 m." solo confunde. */
const optLabel = (h: number) => (h === 12 ? "12:00 m. (mediodía)" : h % 24 === 0 ? "12:00 a. m. (medianoche)" : ampm(h));

export function ScheduleFields({ initial }: { initial?: Shift[] }) {
  const [shifts, setShifts] = useState<Shift[]>(initial?.length ? initial : [{ days: "0123456", open: 8, close: 20 }]);

  const toggle = (i: number, d: string) =>
    setShifts((xs) => xs.map((s, j) => {
      if (j === i) return { ...s, days: s.days.includes(d) ? s.days.replace(d, "") : s.days + d };
      return { ...s, days: s.days.replace(d, "") };
    }));
  const set = (i: number, k: "open" | "close", v: number) => setShifts((xs) => xs.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  // El horario nuevo se lleva el sábado y el domingo (el caso más común); se pueden cambiar después
  const add = () => setShifts((xs) => [...xs.map((s) => ({ ...s, days: s.days.replace(/[60]/g, "") })), { days: "60", open: 9, close: 14 }]);

  return (
    <div className="shifts">
      {shifts.map((s, i) => {
        const overnight = s.close <= s.open && s.close !== 24;
        return (
          <fieldset className="shift" key={i}>
            <legend>{shifts.length > 1 ? `Horario ${i + 1}` : "Días que atiendes"}</legend>
            <div className="dayrow" role="group" aria-label={`Días del horario ${i + 1}`}>
              {WEEK.map((d) => (
                <label key={d.n} title={d.name}>
                  <input type="checkbox" name={`days${i}`} value={d.n} checked={s.days.includes(String(d.n))} onChange={() => toggle(i, String(d.n))} />
                  {d.short}
                </label>
              ))}
            </div>
            <div className="two">
              <label>Abre
                <select name={`open${i}`} value={s.open} onChange={(e) => set(i, "open", Number(e.target.value))}>
                  {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{optLabel(h)}</option>)}
                </select>
              </label>
              <label>Cierra
                <select name={`close${i}`} value={s.close} onChange={(e) => set(i, "close", Number(e.target.value))}>
                  {Array.from({ length: 24 }, (_, h) => <option key={h + 1} value={h + 1}>{optLabel(h + 1)}</option>)}
                </select>
              </label>
            </div>
            {s.close % 24 === s.open ? (
              <p className="err" style={{ margin: 0 }}>La hora de abrir y la de cerrar no pueden ser la misma.</p>
            ) : overnight ? (
              <p className="small warn-note">
                Abre a las {ampm(s.open)} y cierra a las {ampm(s.close)} <b>del día siguiente</b>.
                {s.open >= 5 && s.open <= 11 && s.close <= 11 ? ` ¿Querías decir ${ampm(s.close + 12)}?` : ""}
                {s.close === 12 ? " ¿Querías decir 12:00 a. m. (medianoche)? Las 12:00 m. son el mediodía." : ""}
              </p>
            ) : null}
            {!s.days && <p className="err" style={{ margin: 0 }}>Marca los días de este horario o quítalo.</p>}
            {i > 0 && (
              <button className="btn ghost sm" type="button" onClick={() => setShifts((xs) => xs.filter((_, j) => j !== i).map((x, j) => (j === 0 ? { ...x, days: x.days + s.days } : x)))}>Quitar este horario</button>
            )}
          </fieldset>
        );
      })}
      {shifts.length < MAX_SHIFTS && (
        <button className="btn ghost" type="button" onClick={add}>+ Agregar otro horario</button>
      )}
    </div>
  );
}
