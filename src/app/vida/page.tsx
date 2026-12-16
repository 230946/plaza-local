/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { POST_KINDS, ZONES } from "@/lib/constants";
import { kindIcon, postCardSelect, visiblePost } from "@/lib/posts";
import { clientZone } from "@/lib/zone";
import { PostCard } from "@/components/PostCard";
import { ZonePicker } from "@/components/ZoneSelect";
import { ChipRow } from "@/components/ChipRow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Vida en el municipio",
  description: "Noticias, eventos y planes de Girardot, Flandes, Ricaurte y Melgar.",
};

export default async function Vida({ searchParams }: { searchParams: Promise<{ zona?: string; tipo?: string }> }) {
  const sp = await searchParams;
  const { zona, chosen } = await clientZone(sp.zona);
  const tipo = POST_KINDS.includes(sp.tipo as never) ? sp.tipo : undefined;

  const where: Prisma.PostWhereInput = {
    ...visiblePost,
    ...(zona ? { zone: { in: [zona, "Todos"] } } : {}),
    ...(tipo ? { kind: tipo } : {}),
  };
  const soon = new Date(Date.now() - 6 * 3600_000);
  const [events, posts] = await Promise.all([
    tipo && tipo !== "Eventos"
      ? Promise.resolve([])
      : prisma.post.findMany({
          where: { ...where, kind: "Eventos", eventDate: { gte: soon } },
          orderBy: { eventDate: "asc" },
          take: 6,
          select: postCardSelect,
        }),
    prisma.post.findMany({ where, orderBy: { createdAt: "desc" }, take: 60, select: postCardSelect }),
  ]);
  const eventSlugs = new Set(events.map((e) => e.slug));
  const rest = posts.filter((p) => !eventSlugs.has(p.slug));
  const place = zona ?? "tu municipio";
  const href = (t?: string) => `/vida${t ? `?tipo=${encodeURIComponent(t)}` : ""}`;

  return (
    <main>
      <section className="vida-hero">
        <div className="hero2-glow" aria-hidden="true"><i /><i /><i /></div>
        <div className="wrap">
          <p className="live">
            {chosen ? "Lo que pasa en" : "¿Dónde estás?"}
            <ZonePicker value={zona ?? ""} chosen={chosen} zones={[...ZONES]} />
          </p>
          <h1>
            Vida en <span className="grad">{place}</span>
          </h1>
          <p className="lead">Noticias, eventos y planes para disfrutar tu municipio. Y cuando te dé hambre, los negocios están a un toque.</p>
          <ChipRow className="cats vida-kinds" label="Tipo de publicación">
            <Link href={href()} aria-current={!tipo}>Todo</Link>
            {POST_KINDS.map((k) => (
              <Link key={k} href={href(k)} aria-current={tipo === k}>{kindIcon(k)} {k}</Link>
            ))}
          </ChipRow>
        </div>
      </section>

      {events.length > 0 && (
        <section className="band">
          <div className="wrap">
            <div className="rail-head">
              <h2>🎉 Próximos eventos</h2>
              <p className="small">No te los pierdas</p>
            </div>
            <div className="rail">
              {events.map((p) => <PostCard key={p.slug} p={p} />)}
            </div>
          </div>
        </section>
      )}

      <section className="band">
        <div className="wrap">
          <div className="rail-head">
            <h2>{tipo ? `${kindIcon(tipo)} ${tipo}` : "Lo último"}</h2>
          </div>
          {rest.length ? (
            <div className="posts">
              {rest.map((p, i) => <PostCard key={p.slug} p={p} big={i === 0 && !tipo} />)}
            </div>
          ) : events.length === 0 ? (
            <div className="empty">
              <div className="soon">
                <span className="soon-badge">Próximamente</span>
                <h3>Muy pronto: noticias, eventos y planes de {place}</h3>
                <p>Mientras tanto, mira qué hay para pedir cerca de ti.</p>
                <Link className="btn hot" href="/#explorar">Ver negocios</Link>
              </div>
            </div>
          ) : (
            <p className="small">No hay más publicaciones por ahora.</p>
          )}
        </div>
      </section>
    </main>
  );
}
