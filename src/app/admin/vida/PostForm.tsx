/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import Link from "next/link";
import { POST_KINDS, ZONES } from "@/lib/constants";
import { toLocalInput } from "@/lib/posts";
import { deletePost, savePost } from "../actions";

type P = {
  id: string; title: string; summary: string; body: string; kind: string; zone: string;
  coverUrl: string | null; eventDate: Date | null; published: boolean;
};

/** Formulario para crear o editar una publicación (sin JavaScript: funciona en cualquier celular). */
export function PostForm({ p, error }: { p?: P; error?: string }) {
  return (
    <>
      <form action={savePost} className="f">
        {p && <input type="hidden" name="id" value={p.id} />}
        <fieldset>
          <label>
            Título
            <input name="title" defaultValue={p?.title} required minLength={4} maxLength={120} placeholder="Ej: Festival del río este sábado en el malecón" />
          </label>
          <div className="two">
            <label>
              Tipo
              <select name="kind" defaultValue={p?.kind ?? "Noticias"}>
                {POST_KINDS.map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label>
              Municipio
              <select name="zone" defaultValue={p?.zone ?? ZONES[0]}>
                {ZONES.map((z) => <option key={z}>{z}</option>)}
                <option value="Todos">Toda la región</option>
              </select>
            </label>
          </div>
          <label>
            Fecha y hora del evento <span className="small">(solo para eventos; hora de Colombia)</span>
            <input name="eventDate" type="datetime-local" defaultValue={toLocalInput(p?.eventDate ?? null)} />
          </label>
          <label>
            Resumen <span className="small">(aparece en la tarjeta, máx. 240)</span>
            <textarea name="summary" defaultValue={p?.summary} maxLength={240} rows={2} />
          </label>
          <label>
            Texto completo <span className="small">(deja una línea en blanco entre párrafos)</span>
            <textarea name="body" defaultValue={p?.body} maxLength={10000} rows={10} />
          </label>
          <label>
            Foto de portada <span className="small">(JPG, PNG o WebP, máx. 3 MB{p?.coverUrl ? "; déjala vacía para conservar la actual" : ""})</span>
            <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
          {p?.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.coverUrl} alt="Portada actual" style={{ maxWidth: 240, borderRadius: 12 }} />
          )}
          <label className="chk">
            <input name="published" type="checkbox" defaultChecked={p?.published ?? true} />
            Publicada (visible para todos)
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="step-nav">
            <Link className="btn ghost" href="/admin/vida">Cancelar</Link>
            <button className="btn hot" type="submit">{p ? "Guardar cambios" : "Publicar"}</button>
          </div>
        </fieldset>
      </form>
      {p && (
        <form action={deletePost} style={{ marginTop: 10 }}>
          <input type="hidden" name="id" value={p.id} />
          <button className="btn ghost" type="submit" style={{ color: "var(--err)" }}>Borrar publicación</button>
        </form>
      )}
    </>
  );
}
