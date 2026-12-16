/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import Link from "next/link";
import { eventLabel, kindIcon, type PostCardData } from "@/lib/posts";

/** Tarjeta de una publicación de "Vida en el municipio". */
export function PostCard({ p, big }: { p: PostCardData; big?: boolean }) {
  const upcoming = p.kind === "Eventos" && p.eventDate && p.eventDate.getTime() > Date.now() - 6 * 3600_000;
  return (
    <article className={`post${big ? " big" : ""}`}>
      <div className="post-cv">
        {p.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.coverUrl} alt="" loading="lazy" />
        ) : (
          <div className="post-ph" aria-hidden="true">{kindIcon(p.kind)}</div>
        )}
        <span className="post-kind">{kindIcon(p.kind)} {p.kind}</span>
      </div>
      <div className="post-b">
        <p className="post-meta">
          📍 {p.zone === "Todos" ? "Toda la región" : p.zone}
          {upcoming && p.eventDate && <span className="post-when">🗓 {eventLabel(p.eventDate)}</span>}
        </p>
        <h3>
          <Link href={`/vida/${p.slug}`}>{p.title}</Link>
        </h3>
        {p.summary && <p>{p.summary}</p>}
        {p.business && <p className="post-by">🏪 {p.business.name}</p>}
      </div>
    </article>
  );
}
