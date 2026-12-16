/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Un paso del recorrido: el elemento que señala (selector CSS), el título y el texto de la burbuja. */
export type TourStep = { sel: string; title: string; text: string };

const BUBBLE_W = 320;
const GAP = 14; // espacio entre el elemento y la burbuja (ahí va la flecha)

/**
 * Recorrido guiado: una burbuja que señala cada sección con «Siguiente», «Anterior» y «Saltar».
 * Sale solo la primera vez (se recuerda en el celular con storageKey). El botón «Ver recorrido» lo vuelve a abrir.
 */
export function GuideTour({ steps, storageKey, replayLabel = "🧭 Ver recorrido" }: { steps: TourStep[]; storageKey: string; replayLabel?: string }) {
  const [list, setList] = useState<TourStep[]>([]);
  const [i, setI] = useState(-1); // -1 = cerrado
  const [rect, setRect] = useState<DOMRect | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  const start = useCallback(() => {
    // Solo los pasos cuyo elemento está en pantalla (depende del plan, y en «Crear» los otros pasos están ocultos)
    const found = steps.filter((s) => {
      const el = document.querySelector(s.sel);
      return !!el && el.getClientRects().length > 0;
    });
    if (!found.length) return;
    setList(found);
    setI(0);
  }, [steps]);

  const close = useCallback(() => {
    setI(-1);
    try { localStorage.setItem(storageKey, "1"); } catch { /* modo privado */ }
  }, [storageKey]);

  // La primera vez, abrir solo
  useEffect(() => {
    let seen = "1";
    try { seen = localStorage.getItem(storageKey) ?? ""; } catch { /* modo privado */ }
    if (!seen) {
      const t = setTimeout(() => {
        // Se marca como visto al abrirse: si la persona sigue de largo, no vuelve a salir solo
        try { localStorage.setItem(storageKey, "1"); } catch { /* modo privado */ }
        start();
      }, 700);
      return () => clearTimeout(t);
    }
  }, [start, storageKey]);

  const step = i >= 0 ? list[i] : null;

  // Llevar el elemento a la vista y medirlo (y volver a medir si la pantalla se mueve)
  useEffect(() => {
    if (!step) return;
    const el = document.querySelector(step.sel);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const measure = () => setRect(el.getBoundingClientRect());
    const t = setTimeout(measure, 450);
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useLayoutEffect(() => {
    if (step) bubble.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setI((x) => (x < list.length - 1 ? x + 1 : x));
      if (e.key === "ArrowLeft") setI((x) => (x > 0 ? x - 1 : x));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, list.length, close]);

  const replay = (
    <button type="button" className="btn ghost tour-replay" title="Ver otra vez el recorrido guiado" onClick={start}>{replayLabel}</button>
  );
  if (!step || !rect) return replay;

  // Burbuja debajo del elemento; si no cabe, arriba
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.min(BUBBLE_W, vw - 24);
  const below = rect.bottom + GAP + 190 < vh || rect.top < 220;
  const left = Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), vw - w - 12);
  const arrowX = Math.min(Math.max(18, rect.left + rect.width / 2 - left), w - 18);
  const pos = below ? { top: rect.bottom + GAP } : { bottom: vh - rect.top + GAP };
  const last = i === list.length - 1;

  return (
    <>
      {replay}
      <div className="tour-spot" aria-hidden="true" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }} />
      <div
        ref={bubble}
        className={`tour-bubble ${below ? "down" : "up"}`}
        role="dialog"
        aria-labelledby="tour-t"
        aria-describedby="tour-d"
        tabIndex={-1}
        style={{ left, width: w, ...pos, ["--ax" as string]: `${arrowX}px` }}
      >
        <button type="button" className="tour-x" aria-label="Cerrar el recorrido" onClick={close}>✕</button>
        <b id="tour-t">{step.title}</b>
        <p id="tour-d">{step.text}</p>
        <div className="tour-foot">
          <span>{i + 1} de {list.length}</span>
          <span style={{ display: "flex", gap: 8 }}>
            {i > 0 ? (
              <button type="button" className="tour-btn ghost" onClick={() => setI(i - 1)}>Anterior</button>
            ) : (
              <button type="button" className="tour-btn ghost" onClick={close}>Saltar</button>
            )}
            <button type="button" className="tour-btn" onClick={() => (last ? close() : setI(i + 1))}>{last ? "¡Listo!" : "Siguiente"}</button>
          </span>
        </div>
      </div>
    </>
  );
}
