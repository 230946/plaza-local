/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { dateLabel, eventLabel, kindIcon, paragraphs, postCardSelect, visiblePost } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.post.findUnique({ where: { slug, ...visiblePost }, select: { title: true, summary: true, coverUrl: true } });
  if (!p) return {};
  return { title: p.title, description: p.summary, openGraph: p.coverUrl ? { images: [p.coverUrl] } : undefined };
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const p = await prisma.post.findUnique({ where: { slug }, include: { business: { select: { name: true, slug: true, active: true } } } });
  const visible = !!p && p.published && (!p.business || p.business.active);
  if (!p || (!visible && !(await isAdmin()))) notFound();

  const zoneName = p.zone === "Todos" ? "la región" : p.zone;
  const more = await prisma.post.findMany({
    where: { ...visiblePost, slug: { not: p.slug }, zone: p.zone === "Todos" ? undefined : { in: [p.zone, "Todos"] } },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: postCardSelect,
  });

  return (
    <main>
      <article className="art">
        {p.coverUrl && (
          <div className="art-cv">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.coverUrl} alt="" />
          </div>
        )}
        <div className="art-in">
          <p className="art-meta">
            <span className="chip">{kindIcon(p.kind)} {p.kind.toUpperCase()}</span>
            <span>📍 {p.zone === "Todos" ? "Toda la región" : p.zone}</span>
            <span>{dateLabel(p.createdAt)}</span>
            {p.business && <span>por <Link href={`/negocio/${p.business.slug}`}>{p.business.name}</Link></span>}
          </p>
          <h1>{p.title}</h1>
          {p.kind === "Eventos" && p.eventDate && <p className="art-when">🗓 {eventLabel(p.eventDate)}</p>}
          {p.summary && <p className="art-lead">{p.summary}</p>}
          {paragraphs(p.body).map((t, i) => <p key={i}>{t}</p>)}
          {!visible && <p className="chip">Oculta: solo tú la ves</p>}
          {p.business ? (
            <div className="art-cta">
              <span>Publicado por <b>{p.business.name}</b>. Mira su menú y pide por WhatsApp.</span>
              <Link className="btn hot" href={`/negocio/${p.business.slug}`}>Ver {p.business.name}</Link>
            </div>
          ) : (
            <div className="art-cta">
              <span>¿Antojo después del plan? Mira los negocios de {zoneName}.</span>
              <Link className="btn hot" href={p.zone === "Todos" ? "/#explorar" : `/?zona=${encodeURIComponent(p.zone)}#explorar`}>
                Ver negocios
              </Link>
            </div>
          )}
        </div>
      </article>

      {more.length > 0 && (
        <section className="band">
          <div className="wrap">
            <div className="rail-head"><h2>Más de Vida en {zoneName}</h2></div>
            <div className="posts">{more.map((m) => <PostCard key={m.slug} p={m} />)}</div>
            <p style={{ marginTop: 16 }}><Link href="/vida">← Ver todo</Link></p>
          </div>
        </section>
      )}
    </main>
  );
}
