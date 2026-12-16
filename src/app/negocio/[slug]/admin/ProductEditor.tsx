/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useRef, useTransition } from "react";
import { SECTION_SUGGESTIONS } from "@/lib/constants";
import { addProduct, removeProduct, setAvailable, setPrice } from "./actions";

type Item = { id: string; name: string; price: number; section: string; description: string; available: boolean };

/**
 * maxVisible: productos que el plan muestra al público (null = sin límite).
 * trial: si está en la prueba de Plus sin plan pagado, cuántos días le quedan y cuántos productos deja el plan Gratis
 * al terminar, para avisar cuáles se ocultan. upgradeHref: a dónde ir para activar Plus o Premium.
 */
export function ProductEditor({ slug, products, maxVisible, trial, upgradeHref }: {
  slug: string; products: Item[]; maxVisible: number | null;
  trial?: { daysLeft: number; freeMax: number } | null; upgradeHref?: string | null;
}) {
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const full = maxVisible !== null && products.length >= maxVisible;
  // Productos que dejan de verse: ya (plan Gratis) o al terminar la prueba
  const hiddenNow = maxVisible !== null ? Math.max(0, products.length - maxVisible) : 0;
  const hiddenLater = trial ? Math.max(0, products.length - trial.freeMax) : 0;
  const n = (k: number) => (k === 1 ? "1 producto" : `${k} productos`);
  const upgrade = upgradeHref && <> <a href={upgradeHref}>Activar Plus o Premium</a></>;

  return (
    <>
      {hiddenLater > 0 && trial && (
        <p className="small warn-note" role="note">
          ⚠️ Tienes {n(products.length)}. Tu prueba de Plus termina en {trial.daysLeft === 1 ? "1 día" : `${trial.daysLeft} días`}.
          Después, con el plan Gratis <b>solo quedan activos los primeros {trial.freeMax}</b>; los otros {n(hiddenLater)} quedan
          guardados y se activan de nuevo al activar el plan Plus o Premium.{upgrade}
        </p>
      )}
      {hiddenNow > 0 && (
        <p className="small warn-note" role="note">
          Tu plan Gratis muestra {maxVisible} de tus {n(products.length)}. Los otros {n(hiddenNow)} están guardados
          y se activan al activar el plan Plus o Premium.{upgrade}
        </p>
      )}
      <div className="box f" style={{ padding: 0, opacity: pending ? 0.7 : 1 }}>
        {products.length === 0 && <p className="small" style={{ padding: "14px 16px", margin: 0 }}>Aún no tienes productos.</p>}
        {products.map((p, i) => (
          <div className="arow" key={p.id}>
            <span>
              <b>{p.name}</b>
              <small className="small" style={{ display: "block" }}>{p.section}{p.description ? ` · ${p.description}` : ""}</small>
              {maxVisible !== null && i >= maxVisible && <span className="chip">No visible con tu plan</span>}
              {trial && i >= trial.freeMax && <span className="chip">Se oculta al terminar la prueba</span>}
            </span>
            <input
              type="number"
              min={1}
              aria-label={`Precio de ${p.name}`}
              defaultValue={p.price}
              onBlur={(e) => {
                const v = parseInt(e.target.value, 10);
                if (v > 0 && v !== p.price) start(() => setPrice(slug, p.id, v));
                else e.target.value = String(p.price);
              }}
            />
            <label>
              <input type="checkbox" defaultChecked={p.available} onChange={(e) => start(() => setAvailable(slug, p.id, e.target.checked))} /> Disponible
            </label>
            <button className="btn ghost" type="button" onClick={() => start(() => removeProduct(slug, p.id))}>Quitar</button>
          </div>
        ))}
      </div>

      {full ? (
        <p className="box small" style={{ margin: 0 }}>
          Tu plan muestra hasta {maxVisible} productos. Mejora a Plus para agregar más.
        </p>
      ) : (
      <form
        ref={formRef}
        className="box f"
        style={{ display: "grid", gap: 10 }}
        action={(fd) => start(async () => { await addProduct(slug, fd); formRef.current?.reset(); })}
      >
        <b>Agregar producto</b>
        <div className="two">
          <label>Nombre<input name="name" maxLength={50} required /></label>
          <label>Precio<input name="price" inputMode="numeric" maxLength={9} required /></label>
        </div>
        <div className="two">
          <label>Sección<input name="section" maxLength={30} list="secciones-admin" placeholder="Ej. Bebidas" /></label>
          <label>Descripción (opcional)<input name="description" maxLength={80} /></label>
        </div>
        <datalist id="secciones-admin">{SECTION_SUGGESTIONS.map((s) => <option key={s}>{s}</option>)}</datalist>
        <button className="btn" type="submit" disabled={pending}>Agregar</button>
      </form>
      )}
    </>
  );
}
