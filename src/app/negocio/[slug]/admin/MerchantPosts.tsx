/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import Link from "next/link";
import { MERCHANT_POST_KINDS } from "@/lib/constants";
import { eventLabel, kindIcon } from "@/lib/posts";
import { addPost, removePost } from "./actions";

type Item = { id: string; slug: string; title: string; kind: string; eventDate: Date | null; published: boolean };

/** Panel del dueño: sus eventos y planes en «Vida en el municipio» (sin JavaScript). */
export function MerchantPosts({
  slug, zone, posts, max, msg, upgradeHref,
}: {
  slug: string; zone: string; posts: Item[]; max: number; msg?: string; upgradeHref: string | null;
}) {
  const active = posts.filter((p) => p.published).length;
  const full = active >= max;
  const ok = msg === "ok" || msg === "borrada";

  return (
    <>
      <h3 id="vida" style={{ scrollMarginTop: 90 }}>🌴 Vida en {zone}</h3>
      <p className="small" style={{ margin: "-4px 0 6px" }}>
        Publica tus eventos y planes (noche de música, feria, promo del fin de semana). Salen al instante en «Vida local» con
        enlace a tu página. Llevas {active} de {max}.
      </p>
      {msg && (
        <p className={ok ? "ok-box" : "err"} role={ok ? "status" : "alert"}>
          {msg === "ok" ? "¡Publicado! Ya lo ven los clientes de " + zone + "." : msg === "borrada" ? "Publicación borrada." : msg}
        </p>
      )}

      {posts.length > 0 && (
        <div className="box" style={{ padding: 0 }}>
          {posts.map((p) => (
            <div key={p.id} className="arow" style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
              <span>
                <b>{kindIcon(p.kind)} {p.title}</b>
                <br />
                <span className="small">
                  {p.kind}
                  {p.eventDate ? ` · ${eventLabel(p.eventDate)}` : ""}
                  {!p.published && " · oculta por Plaza Local"}
                </span>
              </span>
              {p.published ? <Link className="btn ghost" href={`/vida/${p.slug}`}>Ver</Link> : <span />}
              <form action={removePost.bind(null, slug)}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn ghost" type="submit" style={{ color: "var(--err)" }}>Borrar</button>
              </form>
            </div>
          ))}
        </div>
      )}

      {full ? (
        <div className="box locked">
          <span className="small">Llegaste al límite de tu plan ({max}). Borra una publicación{upgradeHref ? " o mejora tu plan para publicar más" : ""}.</span>
          {upgradeHref && <Link className="btn ghost" href={upgradeHref}>Mejorar plan</Link>}
        </div>
      ) : (
        <details className="box">
          <summary style={{ fontWeight: 800, cursor: "pointer" }}>+ Publicar un evento o plan</summary>
          <form action={addPost.bind(null, slug)} className="f" style={{ display: "grid", gap: 12, marginTop: 12 }}>
            <label>
              Título
              <input name="title" required minLength={4} maxLength={120} placeholder="Ej: Noche de pizzas y música en vivo" />
            </label>
            <div className="two">
              <label>
                Tipo
                <select name="kind" defaultValue="Eventos">
                  {MERCHANT_POST_KINDS.map((k) => <option key={k} value={k}>{kindIcon(k)} {k === "Eventos" ? "Evento (con fecha)" : "Plan o promoción"}</option>)}
                </select>
              </label>
              <label>
                Fecha y hora <span className="small">(solo eventos)</span>
                <input name="eventDate" type="datetime-local" />
              </label>
            </div>
            <label>
              Resumen <span className="small">(lo que se ve en la tarjeta)</span>
              <textarea name="summary" maxLength={240} rows={2} placeholder="Ej: 2x1 en pizzas medianas desde las 7 p. m." />
            </label>
            <label>
              Detalles <span className="small">(opcional)</span>
              <textarea name="body" maxLength={4000} rows={4} />
            </label>
            <label>
              Foto <span className="small">(opcional, JPG/PNG/WebP, máx. 3 MB)</span>
              <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <button className="btn hot" type="submit">Publicar ahora</button>
          </form>
        </details>
      )}
    </>
  );
}
