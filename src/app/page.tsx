/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CATEGORIES, CATEGORY_ICON, categoryLabel, categoryOf, limitsOf, OTHER_CATEGORY, TRIAL_DAYS, ZONES } from "@/lib/constants";
import { postCardSelect, visiblePost } from "@/lib/posts";
import { clientZone, isZone } from "@/lib/zone";
import { PostCard } from "@/components/PostCard";
import { isOpenNow } from "@/lib/schedule";
import { seasonOn } from "@/lib/temporada";
import { matches, parseQuery, tokensOf } from "@/lib/search";
import { BusinessCard, type CardData } from "@/components/BusinessCard";
import { ChipRow } from "@/components/ChipRow";
import { MyPlaza } from "@/components/MyPlaza";
import { ZonePicker, ZoneSelect } from "@/components/ZoneSelect";

export const dynamic = "force-dynamic";

type Search = { q?: string; cat?: string; zona?: string; fecha?: string };

/** Fotos de categoría (Pexels, licencia libre). Ver public/img/CREDITOS.md */
const CAT_IMG: Record<string, string> = {
  Comidas: "/img/cat-comidas.jpg",
  Antojos: "/img/cat-antojos.jpg",
  Bares: "/img/cat-bares.jpg",
  Hoteles: "/img/cat-hoteles.jpg",
  Panadería: "/img/cat-panaderia.jpg",
  Supermercados: "/img/cat-supermercados.jpg",
  Ferretería: "/img/cat-ferreteria.jpg",
  Talleres: "/img/cat-talleres.jpg",
  Droguería: "/img/cat-drogueria.jpg",
  Peluquerías: "/img/cat-peluquerias.jpg",
  Barberías: "/img/cat-barberias.jpg",
  Ropa: "/img/cat-ropa.jpg",
  Mascotas: "/img/cat-mascotas.jpg",
  Tecnología: "/img/cat-tecnologia.jpg",
  "Otros sitios de interés": "/img/cat-otros.jpg",
};

/** Guion opcional para nombres largos: en celulares pequeños parten como «Super-mercados». */
const SOFT_BREAK: Record<string, string> = { Supermercados: "Super\u00admercados", Peluquerías: "Pelu\u00adquerías" };

const CRAVINGS = ["🍕 Pizza", "🍦 Helado", "🍗 Pollo asado", "🥐 Pan", "🔧 Ferretería"];

const select = {
  slug: true, name: true, slogan: true, category: true, color: true, coverUrl: true, zone: true, delivery: true,
  whatsapp: true, instagram: true, tiktok: true, facebook: true, openHour: true, closeHour: true, openDays: true, schedule: true, holidayMode: true, restShift: true,
  plan: true, planUntil: true, trialEndsAt: true, createdAt: true,
} satisfies Prisma.BusinessSelect;

type Row = Prisma.BusinessGetPayload<{ select: typeof select }>;

function toCard(b: Row, now: Date): CardData {
  const l = limitsOf(b, now);
  const social = l.social ? {} : { instagram: "", tiktok: "", facebook: "" }; // redes desde el plan Plus
  return { ...b, ...social, open: isOpenNow(b, now), featured: l.featured };
}

function hrefWith(current: Search, patch: Partial<Search>) {
  const p = new URLSearchParams();
  const next = { ...current, ...patch };
  for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
  const qs = p.toString();
  return (qs ? `/?${qs}` : "/") + "#explorar";
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const cat = CATEGORIES.includes(sp.cat as never) ? sp.cat : undefined;
  // Municipio del cliente: el de la URL o el que eligió antes (cookie)
  const { zona, chosen: zoneChosen } = await clientZone(sp.zona);
  const filtering = !!(q || cat);

  const where: Prisma.BusinessWhereInput = {
    active: true,
    // «Otros sitios de interés» también recoge los negocios cuya categoría ya no está en la lista
    ...(cat === OTHER_CATEGORY ? { AND: [{ OR: [{ category: cat }, { category: { notIn: [...CATEGORIES] } }] }] } : cat ? { category: cat } : {}),
    ...(zona ? { zone: zona } : {}),
  };
  // La palabra buscada se revisa aquí y no en la base de datos: sin tildes, singular o plural y sinónimos (ver lib/search)
  const terms = q ? parseQuery(q) : [];

  const now = new Date();
  const [rows, allRows, productCount, vida] = await Promise.all([
    terms.length
      ? prisma.business
          .findMany({
            where,
            orderBy: { createdAt: "desc" },
            select: { ...select, about: true, barrio: true, products: { where: { available: true }, select: { name: true, description: true, section: true } } },
            take: 1000,
          })
          .then((found) =>
            found
              .filter((b) =>
                matches(terms, tokensOf(b.name, b.slogan, b.about, b.category, categoryLabel(b.category), b.barrio, ...b.products.flatMap((p) => [p.name, p.description, p.section]))),
              )
              .slice(0, 120)
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              .map(({ about, barrio, products, ...b }) => b),
          )
      : prisma.business.findMany({ where, orderBy: { createdAt: "desc" }, select, take: 120 }),
    prisma.business.findMany({ where: { active: true }, orderBy: { createdAt: "desc" }, select, take: 200 }),
    prisma.product.count({ where: { available: true, business: { active: true, ...(zona ? { zone: zona } : {}) } } }),
    prisma.post.findMany({
      where: { ...visiblePost, ...(zona ? { zone: { in: [zona, "Todos"] } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: postCardSelect,
    }),
  ]);
  // Destacados primero, luego los abiertos
  const rank = (c: CardData) => Number(!!c.featured) * 2 + Number(!!c.open);
  const list = rows.map((b) => toCard(b, now)).sort((a, b) => rank(b) - rank(a));
  const all = allRows.map((b) => toCard(b, now)); // todas las zonas (para favoritos y vistos)
  const near = zona ? all.filter((b) => b.zone === zona) : all; // lo de la zona del cliente
  const openNow = near.filter((b) => b.open);
  const featured = near.filter((b) => b.featured);
  // "Nuevo": creados en los últimos 14 días, solo si son pocos (si casi todos son nuevos, la etiqueta no dice nada)
  const recentSlugs = allRows.filter((b) => now.getTime() - b.createdAt.getTime() < 14 * 864e5).map((b) => b.slug);
  const fresh = recentSlugs.length <= all.length / 3 ? recentSlugs : [];
  // Municipios que sí tienen negocios (para sugerirlos cuando el elegido aún no tiene)
  const otherZones = ZONES.filter((z) => z !== zona)
    .map((z) => [z, all.filter((b) => b.zone === z).length] as const)
    .filter(([, n]) => n > 0);
  // Banner de temporada (puentes festivos, Semana Santa, vacaciones): solo negocios Premium.
  // En desarrollo, ?fecha=2027-03-22 permite ver cómo se vería otro día.
  const seasonDate = process.env.NODE_ENV !== "production" && sp.fecha ? new Date(`${sp.fecha}T17:00:00Z`) : now;
  const season = !filtering ? seasonOn(seasonDate) : null;
  const seasonal = featured.length ? featured : all.filter((b) => b.featured); // si en su municipio no hay, los de la región
  const perCat = Object.fromEntries(CATEGORIES.map((c) => [c, near.filter((b) => categoryOf(b.category) === c).length]));

  return (
    <main>
      <section className="hero2">
        {/* Foto: Jairo Beiza, Pexels (licencia libre de Pexels). https://www.pexels.com/photo/29285024/ */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero2-bg" src="/img/hero-calle.jpg" alt="" fetchPriority="high" />
        <div className="hero2-glow" aria-hidden="true">
          <i /><i /><i />
        </div>
        <div className="wrap hero2-in">
          <p className="live">
            <span className="dot" aria-hidden="true" />
            {!zoneChosen
              ? "¿Dónde estás?"
              : openNow.length
                ? `${openNow.length} ${openNow.length === 1 ? "abierto" : "abiertos"} ahora en`
                : "Negocios en"}
            <ZonePicker value={zona ?? ""} chosen={zoneChosen} zones={[...ZONES]} />
          </p>
          <h1>
            ¿Qué se te <span className="grad">antoja</span> hoy?
          </h1>
          <p className="lead">
            Mira el menú, arma tu pedido y envíalo directo por WhatsApp. Sin apps, sin registros, sin comisiones.
          </p>
          <form className="search glass" role="search" action="/#explorar">
            <span aria-hidden="true" className="search-ic">🔎</span>
            <input name="q" type="search" defaultValue={q} placeholder="Busca pizza, helado, ferretería…" aria-label="Buscar negocios o productos" />
            {cat && <input type="hidden" name="cat" value={cat} />}
            {isZone(sp.zona) && <input type="hidden" name="zona" value={sp.zona} />}
            <button className="btn hot" type="submit">Buscar</button>
          </form>
          <div className="cravings" aria-label="Búsquedas rápidas">
            {CRAVINGS.map((c) => (
              <Link key={c} href={hrefWith({}, { q: c.split(" ").slice(1).join(" ") })}>{c}</Link>
            ))}
          </div>
          <dl className="stats">
            <div><dt>{zona ? `Negocios en ${zona}` : "Negocios"}</dt><dd>{near.length}</dd></div>
            <div><dt>Productos para pedir</dt><dd>{productCount}</dd></div>
            <div><dt>Comisión por pedido</dt><dd>$0</dd></div>
          </dl>
        </div>
      </section>

      {season && seasonal.length > 0 && (
        <section className="season" aria-label={season.title}>
          <div className="wrap">
            <div className="season-head">
              <span className="season-emoji" aria-hidden="true">{season.emoji}</span>
              <div>
                <h2>{season.title}</h2>
                <p>{season.subtitle}</p>
              </div>
            </div>
            <div className="season-rail">
              {seasonal.map((b) => (
                <Link key={b.slug} href={`/negocio/${b.slug}`} className="season-card" style={{ "--brand": b.color } as React.CSSProperties}>
                  {b.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.coverUrl} alt="" loading="lazy" />
                  ) : (
                    <span className="season-ph" aria-hidden="true">{CATEGORY_ICON[categoryOf(b.category)] ?? "⭐"}</span>
                  )}
                  <span className="season-txt">
                    <small>★ Destacado · {categoryLabel(b.category)}{b.zone ? ` · ${b.zone}` : ""}</small>
                    <b>{b.name}</b>
                    {b.slogan && <em>{b.slogan}</em>}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="band cats-sec">
        <div className="wrap">
          <div className="rail-head">
            <h2>Explora por categoría</h2>
            <p className="small">Toca una y descubre lo que hay cerca</p>
          </div>
          <div className="cat-tiles">
            {CATEGORIES.map((c, i) => (
              <Link key={c} href={hrefWith(sp, { cat: cat === c ? undefined : c })} className="tile" aria-current={cat === c} style={{ animationDelay: `${i * 60}ms` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CAT_IMG[c]} alt="" loading="lazy" />
                <span>
                  <b>{SOFT_BREAK[c] ?? c}</b>
                  <small>{perCat[c] ? `${perCat[c]} ${perCat[c] === 1 ? "negocio" : "negocios"}` : "Muy pronto"}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <MyPlaza all={all} zone={zona ?? null} />

      {!filtering && featured.length > 0 && (
        <section className="band feat-sec">
          <div className="wrap">
            <div className="rail-head">
              <h2>⭐ Los favoritos de la ciudad</h2>
              <p className="small">Negocios destacados que no te puedes perder</p>
            </div>
            <div className="rail">
              {featured.map((b) => <BusinessCard key={b.slug} b={b} compact />)}
            </div>
          </div>
        </section>
      )}

      {!filtering && openNow.length > 0 && (
        <section className="band">
          <div className="wrap">
            <div className="rail-head">
              <h2><span className="dot" aria-hidden="true" /> Abiertos ahora</h2>
              <p className="small">Pide ya, te atienden en este momento</p>
            </div>
            <div className="rail">
              {openNow.map((b) => <BusinessCard key={b.slug} b={b} compact />)}
            </div>
          </div>
        </section>
      )}

      <section className="band" id="explorar">
        <div className="wrap">
          <div className="head">
            <div>
              <h2>{filtering ? "Resultados" : zona ? `Negocios en ${zona}` : "Todos los negocios"}</h2>
              <p className="small">
                {!list.length && !filtering ? "Próximamente" : <>{list.length} {list.length === 1 ? "negocio" : "negocios"}</>}
                {cat ? ` de ${cat}` : ""}
                {zona ? ` en ${zona}` : ""}
                {q ? ` para “${q}”` : ""}
                {filtering && <> · <Link href="/#explorar">Ver todos</Link></>}
              </p>
            </div>
          </div>
          <div className="filters">
            <ChipRow label="Categorías">
              <Link href={hrefWith(sp, { cat: undefined })} aria-current={!cat}>🏪 Todas</Link>
              {CATEGORIES.map((c) => (
                <Link key={c} href={hrefWith(sp, { cat: c })} aria-current={cat === c}>{CATEGORY_ICON[c]} {c}</Link>
              ))}
            </ChipRow>
            <ZoneSelect value={zona ?? ""} zones={[...ZONES]} />
          </div>
          <div className="grid">
            {list.length ? (
              list.map((b) => (
                <div key={b.slug} className="grid-item">
                  {fresh.includes(b.slug ?? "") && <span className="new-tag">Nuevo</span>}
                  <BusinessCard b={b} />
                </div>
              ))
            ) : (
              <div className="empty">
                {cat && !q ? (
                  // Categoría sin negocios todavía: invitar a publicar en vez de mostrarlo como búsqueda fallida
                  <div className="soon">
                    <span className="soon-badge">Próximamente</span>
                    <h3>Aún no hay negocios de {cat}{zona ? ` en ${zona}` : ""}</h3>
                    <p>¿Tienes uno o conoces alguno? Publícalo gratis en minutos y sé el primero que encuentran tus clientes.</p>
                    <div className="soon-zones">
                      <Link href="/crear?plan=local">Publicar mi negocio</Link>
                      <Link href={hrefWith(sp, { cat: undefined })}>Ver todas las categorías</Link>
                    </div>
                  </div>
                ) : filtering ? (
                  <>
                    <p style={{ fontSize: 40, margin: 0 }}>🤷</p>
                    No encontramos negocios con esa búsqueda. Prueba otra palabra o cambia el municipio.
                  </>
                ) : (
                  <div className="soon">
                    <span className="soon-badge">Próximamente</span>
                    <h3>{zona ? `Los negocios de ${zona} vienen en camino` : "Los negocios de tu ciudad vienen en camino"}</h3>
                    <p>Estamos sumando restaurantes, antojos y tiendas. Muy pronto podrás ver sus menús y pedir por WhatsApp.</p>
                    {otherZones.length > 0 && (
                      <>
                        <p className="small">Mientras tanto, explora:</p>
                        <div className="soon-zones">
                          {otherZones.map(([z, n]) => (
                            <Link key={z} href={`/?zona=${encodeURIComponent(z)}#explorar`}>
                              📍 {z} <small>{n} {n === 1 ? "negocio" : "negocios"}</small>
                            </Link>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {vida.length > 0 && (
        <section className="band vida-sec">
          <div className="wrap">
            <div className="head">
              <div className="rail-head" style={{ margin: 0 }}>
                <h2>🌴 Vida en {zona ?? "tu municipio"}</h2>
                <p className="small">Noticias, eventos y planes</p>
              </div>
              <Link className="btn ghost" href="/vida">Ver todo →</Link>
            </div>
            <div className="posts">
              {vida.map((p) => <PostCard key={p.slug} p={p} />)}
            </div>
          </div>
        </section>
      )}

      <section className="band how">
        <div className="wrap">
          <h2>Pedir es así de fácil</h2>
          <ol className="how-steps">
            <li><b>1</b><h3>Elige</h3><p>Busca un negocio o explora por categoría.</p></li>
            <li><b>2</b><h3>Arma tu pedido</h3><p>Toca + en lo que se te antoje y escribe tus observaciones.</p></li>
            <li><b>3</b><h3>Envía por WhatsApp</h3><p>El pedido llega listo al negocio. Tú hablas directo con ellos.</p></li>
          </ol>
        </div>
      </section>

      <section className="band biz-cta">
        <div className="wrap biz-cta-in">
          <div>
            <p className="kicker">¿Tienes un negocio?</p>
            <h2>Aparece en Plaza Local y recibe pedidos por WhatsApp</h2>
            <p className="small">Sin comisiones por pedido. Pruébalo {TRIAL_DAYS} días gratis.</p>
          </div>
          <Link className="btn hot" href="/comerciantes">Conoce cómo funciona</Link>
        </div>
      </section>
    </main>
  );
}
