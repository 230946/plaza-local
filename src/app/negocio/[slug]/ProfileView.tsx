/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Cover, Logo } from "@/components/Cover";
import { FavButton } from "@/components/FavButton";
import { Icon } from "@/components/Icons";
import { addRecent } from "@/lib/mine";
import { mapsUrl } from "@/lib/location";
import { cop, shortWebsite, waNumber } from "@/lib/format";
import { isOpenNow, scheduleLines, todayLabel, tomorrowNotice } from "@/lib/schedule";
import { categoryLabel } from "@/lib/constants";

export type ProfileProduct = {
  id: string; name: string; price: number; section: string; description: string; available: boolean;
};

export type ProfileData = {
  slug: string; name: string; slogan: string; about: string; category: string; zone: string; color: string;
  coverUrl: string | null; logoUrl: string | null; whatsapp: string; address: string; barrio: string; lat: number | null; lng: number | null; instagram: string;
  tiktok: string; facebook: string; website: string; openHour: number; closeHour: number; openDays: string; schedule: string; holidayMode: string; restShift: boolean; delivery: boolean;
  products: ProfileProduct[]; gallery: string[];
};

/** Funciones que dependen del plan del negocio (ver PLAN_LIMITS). */
export type ProfileFeatures = { cart: boolean; sections: boolean };

export function ProfileView({ b, siteUrl, features }: { b: ProfileData; siteUrl: string; features: ProfileFeatures }) {
  // Se abre en el menú: casi todos entran a ver qué venden y a pedir. Sin productos, en la información.
  const [tab, setTab] = useState<"info" | "menu">(b.products.length ? "menu" : "info");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => addRecent(b.slug), [b.slug]);
  const [bump, setBump] = useState(0);

  const open = isOpenNow(b);
  const wa = waNumber(b.whatsapp);
  const qty = (id: string) => cart[id] ?? 0;
  const total = b.products.reduce((s, p) => s + p.price * qty(p.id), 0);
  // Con secciones: un grupo por sección. Sin ellas (plan Gratis): una sola lista sin título.
  const groups = useMemo(
    () =>
      features.sections
        ? [...new Set(b.products.map((p) => p.section))].map((s) => ({ title: s, items: b.products.filter((p) => p.section === s) }))
        : [{ title: "", items: b.products }],
    [b.products, features.sections],
  );
  const pageUrl = `${siteUrl || (typeof window !== "undefined" ? window.location.origin : "")}/negocio/${b.slug}`;

  const hello = `https://wa.me/${wa}?text=${encodeURIComponent(`Hola ${b.name}, los vi en Plaza Local.`)}`;
  const orderText = () => {
    const lines = b.products.filter((p) => qty(p.id)).map((p) => `- ${qty(p.id)} x ${p.name} (${cop(p.price * qty(p.id))})`);
    return [
      `Hola ${b.name}, quiero hacer este pedido desde Plaza Local:`,
      ...lines,
      `Subtotal: ${cop(total)}`,
      notes.trim() ? `Observaciones: ${notes.trim()}` : "",
      b.delivery ? "Domicilio a: (dirección)\nEntiendo que el valor del domicilio me lo confirman por aquí." : "Paso a recoger.",
      "Nombre: ",
    ].filter(Boolean).join("\n");
  };

  function flash(t: string) {
    setToast(t);
    setTimeout(() => setToast(""), 2400);
  }

  function registerOrder() {
    const items = b.products.filter((p) => qty(p.id)).map((p) => ({ id: p.id, qty: qty(p.id) }));
    fetch(`/api/negocios/${b.slug}/pedido`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      keepalive: true,
    }).catch(() => {});
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(pageUrl);
      flash("Enlace copiado");
    } catch {
      flash(pageUrl);
    }
  }

  // La dirección vieja a veces ya trae el municipio («Cra 10 # 16-24, Girardot»): no repetirlo
  const zoneInAddress = b.address.toLowerCase().includes(b.zone.toLowerCase());
  const place = [b.address, b.barrio && `Barrio ${b.barrio}`, !zoneInAddress && b.zone].filter(Boolean).join(" · ");
  const links = {
    maps: mapsUrl(b),
    ig: `https://instagram.com/${encodeURIComponent(b.instagram)}`,
    tt: `https://www.tiktok.com/@${encodeURIComponent(b.tiktok)}`,
    fb: `https://facebook.com/${encodeURIComponent(b.facebook)}`,
  };

  return (
    <main>
      <div className="pcov" style={{ "--brand": b.color } as React.CSSProperties}><Cover b={b} /></div>
      <div className="phead">
        <div className="plogo"><Logo b={b} /></div>
        <div style={{ flex: 1 }}>
          <span className="chip">{categoryLabel(b.category).toUpperCase()}</span>
          <span className={`tag ${open ? "open" : "closed"}`} style={{ marginLeft: 8 }}>{open ? "● Abierto ahora" : "Cerrado ahora"}</span>
          <h1>{b.name}</h1>
          <p>{b.slogan}</p>
          <p className="small">
            📍 {b.barrio ? `${b.barrio}, ${b.zone}` : b.zone} · {todayLabel(b)} ·{" "}
            {b.delivery ? "🛵 Domicilios" : "Recoger en tienda"}
          </p>
          {tomorrowNotice(b) && <p className="small" style={{ margin: 0 }}>📅 {tomorrowNotice(b)}</p>}
        </div>
        <FavButton slug={b.slug} name={b.name} big />
      </div>

      {b.products.length > 0 && (
        <div className="menu-cta-wrap">
          <button
            type="button"
            className="menu-cta"
            onClick={() => {
              setTab("menu");
              document.getElementById("carta")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            🛒 {features.cart ? "Ver menú y pedir" : "Ver productos"} <span className="tab-count">{b.products.length}</span>
          </button>
        </div>
      )}

      <div className="acts">
        <a className="act" href={hello} target="_blank" rel="noopener noreferrer"><Icon name="wa" />WhatsApp</a>
        <a className="act" href={`tel:+${wa}`}><Icon name="tel" />Llamar</a>
        {(b.address || b.barrio || b.lat != null) && <a className="act" href={links.maps} target="_blank" rel="noopener noreferrer"><Icon name="map" />Google Maps</a>}
        {b.instagram && <a className="act" href={links.ig} target="_blank" rel="noopener noreferrer"><Icon name="ig" />Instagram</a>}
        {b.tiktok && <a className="act" href={links.tt} target="_blank" rel="noopener noreferrer"><Icon name="tt" />TikTok</a>}
        {b.facebook && <a className="act" href={links.fb} target="_blank" rel="noopener noreferrer"><Icon name="fb" />Facebook</a>}
        {b.website && <a className="act" href={b.website} target="_blank" rel="noopener noreferrer"><Icon name="web" />Página web</a>}
        <button className="act" type="button" onClick={share}><Icon name="share" />Compartir</button>
      </div>

      <div className="tabs" role="tablist" id="carta">
        <button type="button" role="tab" className="tab-menu" aria-selected={tab === "menu"} onClick={() => setTab("menu")}>
          🛒 {features.cart ? "Menú y pedido" : "Productos"}
          {b.products.length > 0 && <span className="tab-count">{b.products.length}</span>}
        </button>
        <button type="button" role="tab" aria-selected={tab === "info"} onClick={() => setTab("info")}>Información</button>
        <Link href={`/negocio/${b.slug}/admin`}>Soy el dueño</Link>
      </div>

      {tab === "info" ? (
        <div className="tb">
          <h3>Sobre nosotros</h3>
          <div className="box">{b.about || "Este negocio aún no ha escrito su descripción."}</div>
          <h3>Contacto</h3>
          <div className="box clist" style={{ padding: 0 }}>
            <a href={hello} target="_blank" rel="noopener noreferrer"><Icon name="wa" />{b.whatsapp}</a>
            <div><Icon name="tel" />{b.whatsapp}</div>
            {(b.address || b.barrio) && <div><Icon name="map" />{place}</div>}
            <div><Icon name="clock" /><span>{scheduleLines(b).map((l) => <span key={l} style={{ display: "block" }}>{l}</span>)}</span></div>
            {b.instagram && <a href={links.ig} target="_blank" rel="noopener noreferrer"><Icon name="ig" />@{b.instagram}</a>}
            {b.tiktok && <a href={links.tt} target="_blank" rel="noopener noreferrer"><Icon name="tt" />@{b.tiktok}</a>}
            {b.facebook && <a href={links.fb} target="_blank" rel="noopener noreferrer"><Icon name="fb" />{b.facebook}</a>}
            {b.website && <a href={b.website} target="_blank" rel="noopener noreferrer"><Icon name="web" />{shortWebsite(b.website)}</a>}
          </div>
          <h3>Galería</h3>
          {b.gallery.length ? (
            <div className="gal">
              {b.gallery.map((u) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={u} src={u} alt={`Foto de ${b.name}`} />
              ))}
            </div>
          ) : (
            <p className="small">Este negocio aún no ha subido fotos.</p>
          )}
        </div>
      ) : (
        <div className="tb">
          {b.products.length === 0 && <div className="box">Este negocio aún no ha subido productos.</div>}
          {groups.map((g) => (
            <section key={g.title || "todos"}>
              {g.title && <h4>{g.title}</h4>}
              <div className="box" style={{ padding: 0, marginTop: 6 }}>
                {g.items.map((p) => (
                  <div key={p.id} className={`prod${p.available ? "" : " off"}`}>
                    <span>
                      <b>{p.name}</b>
                      {features.sections && p.description && <small>{p.description}</small>}
                    </span>
                    <span className="price">{cop(p.price)}</span>
                    {!features.cart ? (
                      !p.available && <span className="ago">Agotado</span>
                    ) : p.available ? (
                      <div className="qty">
                        <button type="button" aria-label={`Quitar un ${p.name}`} onClick={() => setCart((c) => ({ ...c, [p.id]: Math.max(0, qty(p.id) - 1) }))}>−</button>
                        <span>{qty(p.id)}</span>
                        <button type="button" aria-label={`Agregar un ${p.name}`} onClick={() => { setCart((c) => ({ ...c, [p.id]: qty(p.id) + 1 })); setBump((n) => n + 1); }}>+</button>
                      </div>
                    ) : (
                      <span className="ago">Agotado</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
          {!features.cart ? (
            b.products.length > 0 && (
              <div className="tot">
                <span className="small">¿Te interesa algo? Pregunta por WhatsApp.</span>
                <a className="btn wa" href={hello} target="_blank" rel="noopener noreferrer">
                  <Icon name="wa" color="#fff" />
                  Escribir por WhatsApp
                </a>
              </div>
            )
          ) : (<>
          <label className="notes">
            Observaciones para el negocio
            <textarea maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. sin cebolla, salsa aparte" />
          </label>
          <div className={`tot${total > 0 ? " has" : ""}`} key={bump} data-bump={bump > 0 || undefined}>
            <div>
              <span className="small">Subtotal</span>
              <br />
              <b>{cop(total)}</b>
              <br />
              <span className="small">{b.delivery ? "El domicilio se confirma por WhatsApp" : "Para recoger en tienda"}</span>
            </div>
            {total > 0 ? (
              <a className="btn wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(orderText())}`} target="_blank" rel="noopener noreferrer" onClick={registerOrder}>
                <Icon name="wa" color="#fff" />
                Enviar pedido por WhatsApp
              </a>
            ) : (
              <span className="small">Agrega productos con +</span>
            )}
          </div>
          </>)}
        </div>
      )}

      <Link className="btn dark back" href="/#explorar">← Volver</Link>
      {toast && (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", background: "var(--ink)", color: "var(--bg)", padding: "10px 16px", borderRadius: 10, fontWeight: 600, zIndex: 9 }}>
          {toast}
        </div>
      )}
    </main>
  );
}
