/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { PLANS, SETUP_PRICE, TRIAL_DAYS, ZONES_TEXT } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Para negocios",
  description: `Tu negocio en internet en minutos: menú, pedidos por WhatsApp y sin comisiones. Prueba ${TRIAL_DAYS} días gratis.`,
};

const BENEFITS = [
  ["📱", "Tu página propia", "Con tu logo, fotos, menú, horario, ubicación y redes. Lista para compartir en WhatsApp e Instagram."],
  ["🛒", "Pedidos por WhatsApp", "El cliente arma su pedido y te llega completo a tu WhatsApp. Sin apps ni intermediarios."],
  ["💸", "Cero comisiones", "Pagas un plan fijo. Lo que vendes es tuyo: no te cobramos por pedido."],
  ["📈", "Sabes cómo te va", "Mira cuántas personas ven tu página y qué es lo más pedido."],
] as const;

const FAQ = [
  ["¿Necesito saber de tecnología?", "No. Creas tu página desde el celular en unos minutos: nombre, WhatsApp, productos y listo. Si prefieres, te la montamos nosotros."],
  ["¿Cómo me pagan los clientes?", "Como siempre: el pedido te llega por WhatsApp y acuerdas el pago directo con el cliente (efectivo, Nequi, transferencia…)."],
  ["¿Qué pasa al terminar la prueba gratis?", `Durante ${TRIAL_DAYS} días tienes el plan Plus completo. Si no pagas, tu página sigue publicada en el plan Gratis; no se borra nada.`],
  ["¿Puedo cambiar mis precios y productos?", "Sí, cuando quieras, desde tu panel con tu PIN. Los cambios se ven al instante."],
] as const;

export default async function Comerciantes() {
  const count = await prisma.business.count({ where: { active: true } });

  return (
    <main>
      <section className="band biz-sec biz-hero">
        <div className="biz-glow" aria-hidden="true" />
        <div className="wrap biz-hero-in">
          <div>
            <p className="kicker">Para negocios de {ZONES_TEXT}</p>
            <h1>
              Tu negocio en internet, <span className="grad">en minutos</span>
            </h1>
            <p className="lead">
              Sube tu menú desde el celular y recibe pedidos por WhatsApp, sin comisiones. Tus clientes te encuentran, ven tus
              precios y te escriben directo.
            </p>
            <p className="cta-row">
              <Link className="btn hot" href="/crear?plan=local">Probar {TRIAL_DAYS} días gratis</Link>
              <a className="btn ghost light" href="#planes">Ver planes</a>
            </p>
            <p className="small light">
              Sin tarjeta · Sin costo de implementación{count > 0 ? ` · ${count} ${count === 1 ? "negocio ya publicado" : "negocios ya publicados"}` : ""}
            </p>
          </div>
          <div className="biz-visual">
            {/* Foto: Pexels 40091036 (licencia libre de Pexels). Ver public/img/CREDITOS.md */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/comerciante.jpg" alt="Comerciante sonriendo en su tienda con el celular en la mano" width={1100} height={774} fetchPriority="high" />
            <div className="float-card order" aria-hidden="true">
              <span className="fc-ic wa">
                <svg viewBox="0 0 24 24"><path fill="#fff" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>
              </span>
              <span>
                <b>Nuevo pedido</b>
                <small>2 × Blusa estampada · $96.000</small>
              </span>
            </div>
            <div className="float-card views" aria-hidden="true">
              <span className="fc-ic">📈</span>
              <span>
                <b>+128 visitas</b>
                <small>esta semana en tu página</small>
              </span>
            </div>
            <div className="float-card zero" aria-hidden="true">
              <b>$0</b>
              <small>comisión</small>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="rail-head">
            <h2>Lo que ganas</h2>
          </div>
          <div className="benefits">
            {BENEFITS.map(([ic, t, d]) => (
              <div key={t} className="benefit">
                <span aria-hidden="true">{ic}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band how">
        <div className="wrap">
          <h2>Publica en 3 pasos</h2>
          <ol className="how-steps">
            <li><b>1</b><h3>Crea tu página</h3><p>Nombre, categoría, municipio y tu WhatsApp.</p></li>
            <li><b>2</b><h3>Sube tus productos</h3><p>Nombre y precio de cada uno. Fotos si quieres.</p></li>
            <li><b>3</b><h3>Comparte y vende</h3><p>Pon tu enlace en WhatsApp, Instagram y en tu local con el código QR.</p></li>
          </ol>
        </div>
      </section>

      <section className="band biz-sec" id="planes">
        <div className="biz-glow" aria-hidden="true" />
        <div className="wrap">
          <h2>Elige tu plan</h2>
          <p className="lead">Empieza gratis y sube de plan cuando quieras.</p>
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
            <b>Prueba el plan Plus {TRIAL_DAYS} días gratis, sin tarjeta.</b> Sin costo de implementación: te registras y publicas hoy mismo.
            ¿Prefieres que te lo montemos? Montaje opcional por {SETUP_PRICE}.
          </p>
        </div>
      </section>

      <section className="band">
        <div className="wrap faq">
          <h2>Preguntas frecuentes</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="box">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <p style={{ marginTop: 22 }}>
            <Link className="btn hot" href="/crear">Crear mi página</Link>{" "}
            <Link className="btn ghost" href="/guia">Ver la guía paso a paso</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
