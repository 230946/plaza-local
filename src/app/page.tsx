import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CATEGORIES, limitsOf, PLANS, TRIAL_DAYS, ZONES } from "@/lib/constants";
import { isOpen } from "@/lib/format";
import { BusinessCard, type CardData } from "@/components/BusinessCard";
import { MyPlaza } from "@/components/MyPlaza";
import { ZoneSelect } from "@/components/ZoneSelect";

export const dynamic = "force-dynamic";

type Search = { q?: string; cat?: string; zona?: string };

/** Fotos de categoría (Pexels, licencia libre). Ver public/img/CREDITOS.md */
const CAT_IMG: Record<string, string> = {
  Comidas: "/img/cat-comidas.jpg",
  Antojos: "/img/cat-antojos.jpg",
  Panadería: "/img/cat-panaderia.jpg",
  Ferretería: "/img/cat-ferreteria.jpg",
  Droguería: "/img/cat-drogueria.jpg",
  Ropa: "/img/cat-ropa.jpg",
  Mascotas: "/img/cat-mascotas.jpg",
  Tecnología: "/img/cat-tecnologia.jpg",
};

const CRAVINGS = ["🍕 Pizza", "🍦 Helado", "🍗 Pollo asado", "🥐 Pan", "🔧 Ferretería"];

const select = {
  slug: true, name: true, slogan: true, category: true, color: true, coverUrl: true, zone: true, delivery: true,
  whatsapp: true, instagram: true, tiktok: true, facebook: true, openHour: true, closeHour: true,
  plan: true, planUntil: true, trialEndsAt: true, createdAt: true,
} satisfies Prisma.BusinessSelect;

type Row = Prisma.BusinessGetPayload<{ select: typeof select }>;

function toCard(b: Row, now: Date): CardData {
  return { ...b, open: isOpen(b.openHour, b.closeHour, now), featured: limitsOf(b, now).featured };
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
  const zona = ZONES.includes(sp.zona as never) ? sp.zona : undefined;
  const filtering = !!(q || cat || zona);

  const where: Prisma.BusinessWhereInput = {
    active: true,
    ...(cat ? { category: cat } : {}),
    ...(zona ? { zone: zona } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slogan: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { products: { some: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const now = new Date();
  const [rows, allRows, productCount] = await Promise.all([
    prisma.business.findMany({ where, orderBy: { createdAt: "desc" }, select, take: 120 }),
    prisma.business.findMany({ where: { active: true }, orderBy: { createdAt: "desc" }, select, take: 200 }),
    prisma.product.count({ where: { available: true, business: { active: true } } }),
  ]);
  // Destacados primero, luego los abiertos
  const rank = (c: CardData) => Number(!!c.featured) * 2 + Number(!!c.open);
  const list = rows.map((b) => toCard(b, now)).sort((a, b) => rank(b) - rank(a));
  const all = allRows.map((b) => toCard(b, now));
  const openNow = all.filter((b) => b.open);
  const featured = all.filter((b) => b.featured);
  // "Nuevo": creados en los últimos 14 días, solo si son pocos (si casi todos son nuevos, la etiqueta no dice nada)
  const recentSlugs = allRows.filter((b) => now.getTime() - b.createdAt.getTime() < 14 * 864e5).map((b) => b.slug);
  const fresh = recentSlugs.length <= all.length / 3 ? recentSlugs : [];
  const perCat = Object.fromEntries(CATEGORIES.map((c) => [c, all.filter((b) => b.category === c).length]));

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
            {openNow.length
              ? `${openNow.length} ${openNow.length === 1 ? "negocio abierto" : "negocios abiertos"} ahora en Girardot, Flandes y Ricaurte`
              : "Los negocios de Girardot, Flandes y Ricaurte"}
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
            {zona && <input type="hidden" name="zona" value={zona} />}
            <button className="btn hot" type="submit">Buscar</button>
          </form>
          <div className="cravings" aria-label="Búsquedas rápidas">
            {CRAVINGS.map((c) => (
              <Link key={c} href={hrefWith({}, { q: c.split(" ").slice(1).join(" ") })}>{c}</Link>
            ))}
          </div>
          <dl className="stats">
            <div><dt>Negocios</dt><dd>{all.length}</dd></div>
            <div><dt>Productos para pedir</dt><dd>{productCount}</dd></div>
            <div><dt>Comisión por pedido</dt><dd>$0</dd></div>
          </dl>
        </div>
      </section>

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
                  <b>{c}</b>
                  <small>{perCat[c] ? `${perCat[c]} ${perCat[c] === 1 ? "negocio" : "negocios"}` : "Muy pronto"}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <MyPlaza all={all} />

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
              <h2>{filtering ? "Resultados" : "Todos los negocios"}</h2>
              <p className="small">
                {list.length} {list.length === 1 ? "negocio" : "negocios"}
                {cat ? ` de ${cat}` : ""}
                {zona ? ` en ${zona}` : ""}
                {q ? ` para “${q}”` : ""}
                {filtering && <> · <Link href="/#explorar">Ver todos</Link></>}
              </p>
            </div>
          </div>
          <div className="filters">
            <div className="cats" aria-label="Categorías">
              <Link href={hrefWith(sp, { cat: undefined })} aria-current={!cat}>Todas</Link>
              {CATEGORIES.map((c) => (
                <Link key={c} href={hrefWith(sp, { cat: c })} aria-current={cat === c}>{c}</Link>
              ))}
            </div>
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
                {filtering ? (
                  <>
                    <p style={{ fontSize: 40, margin: 0 }}>🤷</p>
                    No encontramos negocios con esa búsqueda. Prueba otra palabra o cambia la zona.
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: 40, margin: 0 }}>🏪</p>
                    <p style={{ margin: "0 0 14px" }}>Muy pronto verás aquí los negocios de tu ciudad. ¿Tienes uno? Sé de los primeros.</p>
                    <Link className="btn hot" href="/crear">Crear mi página gratis</Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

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

      <section className="band biz-sec" id="planes">
        <div className="biz-glow" aria-hidden="true" />
        <div className="wrap">
          <p className="kicker">¿Tienes un negocio?</p>
          <h2>Impulsa tu negocio en internet en tan solo minutos</h2>
          <p className="lead">
            Sube tu menú desde el celular y recibe pedidos por WhatsApp, sin comisiones. Tus clientes te encuentran, ven tus
            precios y te escriben directo.
          </p>
          <div className="plans">
            {PLANS.map((p) => (
              <div key={p.id} className={`plan${p.highlight ? " hl" : ""}`}>
                {p.highlight && <span className="badge">Más elegido</span>}
                <h3>{p.name}</h3>
                <div className="pr">
                  {p.price} <small>{p.period}</small>
                </div>
                {p.extra && <p style={{ margin: "-6px 0 0", fontWeight: 600 }}>{p.extra}</p>}
                <ul>
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link className="btn" href={`/crear?plan=${p.id}`}>{p.cta}</Link>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 18 }}>
            <b>Prueba el plan Local {TRIAL_DAYS} días gratis, sin tarjeta.</b> Sin costo de implementación: te registras y publicas hoy mismo.
            ¿Prefieres que te lo montemos? Montaje opcional por $99.900.
          </p>
          <p style={{ marginTop: 18 }}>
            <Link className="btn hot" href="/crear">Crear mi página</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
