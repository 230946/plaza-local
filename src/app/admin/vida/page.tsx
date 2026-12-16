/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { dateLabel, eventLabel, kindIcon } from "@/lib/posts";
import { adminLogout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vida en el municipio · Administrador", robots: { index: false } };

export default async function AdminPosts({ searchParams }: { searchParams: Promise<{ ok?: string; borrada?: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const sp = await searchParams;
  const posts = await prisma.post.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { business: { select: { name: true } } } });

  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 900 }}>
        <div className="head">
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 800 }}>Vida en el municipio</h1>
            <p className="small">{posts.length} {posts.length === 1 ? "publicación" : "publicaciones"}</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link className="btn ghost" href="/admin/estadisticas">Estadísticas</Link>
            <Link className="btn hot" href="/admin/vida/nueva">+ Nueva publicación</Link>
            <form action={adminLogout}><button className="btn ghost" type="submit">Salir</button></form>
          </div>
        </div>
        {sp.ok && <p className="ok-box" role="status">Publicación guardada.</p>}
        {sp.borrada && <p className="ok-box" role="status">Publicación borrada.</p>}
        {posts.length === 0 ? (
          <div className="empty">Aún no hay publicaciones. Crea la primera: una noticia, un evento o un plan del fin de semana.</div>
        ) : (
          <div className="box" style={{ padding: 0 }}>
            {posts.map((p) => (
              <div key={p.id} className="arow" style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
                <span>
                  <b>{kindIcon(p.kind)} {p.title}</b>
                  <br />
                  <span className="small">
                    {p.zone === "Todos" ? "Toda la región" : p.zone} · {p.kind}
                    {p.eventDate ? ` · ${eventLabel(p.eventDate)}` : ` · ${dateLabel(p.createdAt)}`}
                    {p.business ? ` · por ${p.business.name}` : " · Plaza Local"}
                    {!p.published && " · OCULTA"}
                  </span>
                </span>
                {p.published ? <Link className="btn ghost" href={`/vida/${p.slug}`}>Ver</Link> : <span />}
                <Link className="btn" href={`/admin/vida/${p.id}`}>Editar</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
