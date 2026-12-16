/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useState } from "react";
import { WEEK } from "@/lib/format";
import { ampm, HOLIDAY_MODES, MAX_SHIFTS, MINUTES, type Shift } from "@/lib/schedule";

/**
 * Días y horas de atención, con uno o varios horarios (por ejemplo, entre semana y fines de semana).
 * Envía por cada horario i: days{i} (un valor por día marcado, 0 = domingo), open{i} (0–23) y close{i} (1–24) con la hora,
 * y openm{i} y closem{i} con los minutos (0, 15, 30 o 45).
 * Al marcar un día en un horario se quita de los demás, para que no quede repetido.
 */
/** Hora sin minutos para la lista. Las 12 del día y las de la noche dicen cuál es: "12 m." solo confunde. */
const hourLabel = (h: number) =>
  h === 12 ? "12 m. (mediodía)" : h % 24 === 0 ? "12 a. m. (medianoche)" : `${h % 12 || 12} ${h < 12 ? "a. m." : "p. m."}`;

/** Hora y minutos en dos listas. value va en horas con decimales (16.5 = 4:30 p. m.). */
function TimePick({ name, value, close, onChange }: { name: string; value: number; close?: boolean; onChange: (v: number) => void }) {
  // Para el cierre, las 0:xx se muestran como «12 a. m. (medianoche)» y sus minutos
  const hour = close && Math.floor(value) === 0 ? 24 : Math.floor(value);
  const min = Math.round((value - Math.floor(value)) * 60);
  const pick = (h: number, m: number) => {
    const v = h + m / 60;
    onChange(v > 24 ? v - 24 : v);
  };
  return (
    <span className="hm">
      <select name={name} value={hour} onChange={(e) => pick(Number(e.target.value), min)}>
        {Array.from({ length: 24 }, (_, i) => (close ? i + 1 : i)).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
      </select>
      <select name={name.replace(/(\d+)$/, "m$1")} value={min} onChange={(e) => pick(hour, Number(e.target.value))} aria-label="Minutos">
        {MINUTES.map((m) => <option key={m} value={m}>:{String(m).padStart(2, "0")}</option>)}
      </select>
    </span>
  );
}

export function ScheduleFields({ initial, holidayMode = "normal", restShift = false }: { initial?: Shift[]; holidayMode?: string; restShift?: boolean }) {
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
                <TimePick name={`open${i}`} value={s.open} onChange={(v) => set(i, "open", v)} />
              </label>
              <label>Cierra
                <TimePick name={`close${i}`} value={s.close} close onChange={(v) => set(i, "close", v)} />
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
      <label>¿Qué haces en los festivos?
        <select name="holidays" defaultValue={holidayMode}>
          {HOLIDAY_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <label className="chk" style={{ alignItems: "flex-start" }}>
        <input type="checkbox" name="restShift" defaultChecked={restShift} />
        <span>Si mi día de descanso cae en festivo, abro ese día y descanso el día siguiente <small className="small">(ej.: descanso los lunes; si el lunes es festivo, abro el lunes y descanso el martes)</small></span>
      </label>
    </div>
  );
}
