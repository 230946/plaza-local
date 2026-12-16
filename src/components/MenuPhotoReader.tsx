/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useRef, useState } from "react";
import type { MenuItem, ReadResult } from "@/lib/menuReader";
import { onlyDigits } from "@/lib/format";
import { shrinkImage } from "@/lib/shrinkImage";

type Row = MenuItem & { on: boolean };

type Props = {
  read: (fd: FormData) => Promise<ReadResult>;
  /** Recibe los productos que el dueño dejó marcados. Puede devolver un error para mostrarlo. */
  onConfirm: (items: MenuItem[]) => Promise<string | void> | string | void;
};

/** "Tómale foto a tu menú": Claude lee la foto y el dueño revisa la lista antes de agregarla. */
export function MenuPhotoReader({ read, onConfirm }: Props) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function pick(file?: File) {
    if (!file) return;
    setError(null);
    setDone(null);
    setBusy("Leyendo tu menú… puede tardar unos segundos.");
    try {
      const fd = new FormData();
      fd.set("file", await shrinkImage(file, 2000, 0.85)); // más grande que las demás fotos: la letra debe leerse
      const r = await read(fd);
      if ("error" in r) setError(r.error);
      else setRows(r.items.map((x) => ({ ...x, on: true })));
    } catch {
      setError("No se pudo leer la foto. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  const chosen = rows?.filter((r) => r.on && r.name.trim() && r.price > 0) ?? [];
  const edit = (i: number, patch: Partial<Row>) => setRows((xs) => xs && xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function confirm() {
    if (!chosen.length) return;
    setBusy("Agregando productos…");
    const err = await onConfirm(chosen.map(({ on: _on, ...x }) => x));
    setBusy(null);
    if (err) setError(err);
    else {
      setDone(`Listo: se agregaron ${chosen.length} ${chosen.length === 1 ? "producto" : "productos"}.`);
      setRows(null);
    }
  }

  return (
    <div className="mread">
      {!rows && (
        <label className="mread-pick" aria-busy={!!busy}>
          <span aria-hidden="true">📸</span>
          <span>
            <b>¿Tienes tu menú en papel? Tómale una foto</b>
            <small>Lo pasamos a productos con nombre y precio. Tú lo revisas antes de guardar.</small>
          </span>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" disabled={!!busy} onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      )}

      {rows && (
        <div className="mread-list">
          <p className="small" style={{ margin: 0 }}>
            Encontré <b>{rows.length}</b> {rows.length === 1 ? "producto" : "productos"}. <b>Revisa nombres y precios</b>: la foto puede leerse mal.
            Quita la marca de lo que no quieras agregar.
          </p>
          {rows.map((r, i) => (
            <div key={i} className={`mread-row${r.on ? "" : " off"}`}>
              <input type="checkbox" checked={r.on} onChange={(e) => edit(i, { on: e.target.checked })} aria-label={`Agregar ${r.name}`} />
              <span>
                <input value={r.name} maxLength={50} onChange={(e) => edit(i, { name: e.target.value })} aria-label="Nombre" />
                <small className="small">{r.section}{r.description ? ` · ${r.description}` : ""}</small>
              </span>
              <input
                className="mread-price"
                inputMode="numeric"
                value={r.price ? String(r.price) : ""}
                onChange={(e) => edit(i, { price: parseInt(onlyDigits(e.target.value) || "0", 10) })}
                aria-label={`Precio de ${r.name}`}
              />
            </div>
          ))}
          <div className="mread-acts">
            <button className="btn" type="button" disabled={!chosen.length || !!busy} onClick={confirm}>
              Agregar {chosen.length} {chosen.length === 1 ? "producto" : "productos"}
            </button>
            <button className="btn ghost" type="button" disabled={!!busy} onClick={() => setRows(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {busy && <p className="small" role="status" style={{ margin: 0 }}>⏳ {busy}</p>}
      {error && <p className="err" role="alert" style={{ margin: 0 }}>{error}</p>}
      {done && <p className="ok-box" role="status" style={{ margin: 0 }}>{done}</p>}
    </div>
  );
}
