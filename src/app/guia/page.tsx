/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import QRCode from "qrcode";
import {
  CATEGORIES, PAY_OPTIONS, PLAN_LIMITS, PLANS, PRIZES, REFERRAL_POINTS, SETUP_PRICE, TRIAL_DAYS, ZONES, ZONES_TEXT,
} from "@/lib/constants";
import { onlyDigits } from "@/lib/format";
import { PrintButton } from "./PrintButton";
import "./guia.css";

/**
 * Manual del comerciante: cómo crear y manejar la página. Se ve en pantalla y se imprime en hojas tamaño carta.
 * Los planes, precios, días de prueba y municipios salen de constants.ts, así que la guía cambia con la página.
 * El PDF (public/manual-plaza-local.pdf) se saca de esta misma página al imprimirla.
 */

export const metadata: Metadata = {
  title: "Guía: cómo crear la página de tu negocio",
  description: "Manual paso a paso para crear la página de tu negocio en Plaza Local en 10 minutos, desde el celular.",
};

const PDF_PATH = "/manual-plaza-local.pdf";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://plaza.djmpos.com").replace(/\/$/, "");
const SHORT_SITE = SITE.replace(/^https?:\/\//, "");

/** 3193844047 → "319 384 4047" */
const phone = (d: string) => (d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d);

function Page({ n, children, className = "" }: { n: number; children: React.ReactNode; className?: string }) {
  return (
    <section className={`gp ${className}`}>
      <div className="gp-in">{children}</div>
      {n > 1 && (
        <footer className="gp-foot">
          <span>Plaza Local · Manual del comerciante</span>
          <span>{n}</span>
        </footer>
      )}
    </section>
  );
}

function Head({ n, kicker, title }: { n?: number; kicker: string; title: string }) {
  return (
    <header className="gh">
      {n !== undefined && <span className="gh-n">{n}</span>}
      <div>
        <p className="kick">{kicker}</p>
        <h2>{title}</h2>
      </div>
    </header>
  );
}

function Phone({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="phone">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} />
    </figure>
  );
}

function Steps({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <ol className="gsteps">
      {items.map(([t, d], i) => (
        <li key={t}>
          <span>{i + 1}</span>
          <div><b>{t}</b><p>{d}</p></div>
        </li>
      ))}
    </ol>
  );
}

const Note = ({ kind, title, children }: { kind: "warn" | "tip" | "ok"; title: string; children: React.ReactNode }) => (
  <div className={`gnote ${kind}`}><b>{title}</b><p>{children}</p></div>
);

export default async function GuiaPage() {
  const wa = onlyDigits(process.env.PLAZA_WHATSAPP ?? "");
  const qr = await QRCode.toDataURL(SITE, { width: 300, margin: 1, color: { dark: "#10212d", light: "#ffffff" } });
  const free = PLAN_LIMITS.vitrina;
  const yearly = PAY_OPTIONS.find((o) => o.plan === "local" && o.period === "año");

  return (
    <main className="guia">
      <div className="guia-bar">
        <p>Guía para comerciantes · {ZONES_TEXT}</p>
        <div>
          <a className="btn" href={PDF_PATH} download>Descargar PDF</a>
          <PrintButton />
        </div>
      </div>

      {/* 1. Portada */}
      <Page n={1} className="cover">
        <div className="cover-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/djpos-logo.png" alt="" width={56} height={56} />
          <span>Plaza Local<small>por DJPOS</small></span>
        </div>
        <div className="cover-main">
          <p className="kick">Manual del comerciante</p>
          <h1>Crea la página de tu negocio <em>en 10 minutos.</em></h1>
          <p className="lead">
            Guía paso a paso, con fotos de cada pantalla, para tener tu menú, tus precios y tus pedidos por WhatsApp en internet.
            Desde el celular y gratis para empezar.
          </p>
          <ol className="cover-steps">
            {["Tu negocio", "Tus productos", "Fotos y detalles", "Publicar"].map((s, i) => (
              <li key={s}><span>{i + 1}</span>{s}</li>
            ))}
          </ol>
        </div>
        <div className="cover-foot">
          <span>{ZONES.join(" · ")}</span>
          <b>{SHORT_SITE}</b>
        </div>
      </Page>

      {/* 2. Antes de empezar */}
      <Page n={2}>
        <Head kicker="Antes de empezar" title="Ten esto a la mano" />
        <p className="glead">Con 6 datos creas tu página. Lo demás lo puedes agregar después, con calma, desde tu panel.</p>
        <div className="need">
          {[
            ["🏪", "Nombre del negocio", "Como lo conocen tus clientes."],
            ["🏷️", "Categoría", `${CATEGORIES.slice(0, 3).join(", ")}, ${CATEGORIES[9]}…`],
            ["🗺️", "Municipio", `${ZONES_TEXT}.`],
            ["🏘️", "Barrio", "Así te encuentran los clientes cercanos."],
            ["📍", "Dirección", "O una referencia: «Frente al parque»."],
            ["💬", "WhatsApp del negocio", "Aquí te llegan los pedidos."],
          ].map(([i, t, d]) => (
            <div key={t} className="need-it must"><span>{i}</span><div><b>{t}</b><p>{d}</p></div><em>Obligatorio</em></div>
          ))}
          {[
            ["📸", "Tu menú", "3 o 4 productos con precio, o una foto de tu carta."],
            ["🖼️", "Logo y portada", "Foto del letrero o la fachada."],
            ["📷", "Fotos", "Platos, productos o el local."],
            ["🕒", "Horario y domicilios", "Días, horas y si llevas a domicilio."],
          ].map(([i, t, d]) => (
            <div key={t} className="need-it"><span>{i}</span><div><b>{t}</b><p>{d}</p></div><em>Opcional</em></div>
          ))}
        </div>
        <div className="photos-tip">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/biz-pizza.jpg" alt="" />
          <div>
            <p className="kick">Fotos que venden</p>
            <ul>
              <li><b>Con luz de día</b>, cerca de una ventana o afuera.</li>
              <li><b>La portada en horizontal</b>, con el celular acostado.</li>
              <li><b>Fondo limpio</b>: que se vea el producto, no el desorden.</li>
              <li>Formato <b>JPG, PNG o WebP</b>. Las fotos del celular se achican solas.</li>
            </ul>
          </div>
        </div>
      </Page>

      {/* 3. Paso 1 */}
      <Page n={3}>
        <Head n={1} kicker={`Entra a ${SHORT_SITE} y toca «Crea tu página»`} title="Tu negocio" />
        <div className="gstep">
          <Phone src="/img/guia/paso1.webp" alt="Paso 1 del formulario: nombre, categoría, municipio, barrio, dirección y WhatsApp" />
          <div>
            <Steps items={[
              ["Nombre del negocio", "Escríbelo como lo conocen tus clientes."],
              ["Categoría", "Elige dónde te van a buscar. Si no encaja ninguna, «Otros sitios de interés»."],
              ["Municipio", "Así sales cuando alguien filtra por su municipio."],
              ["Barrio y dirección", "Si no tienes dirección exacta, escribe una referencia para llegar."],
              ["WhatsApp", "Es el número donde te llegan los pedidos."],
              ["Siguiente", "Toca para pasar a tus productos."],
            ]} />
            <Note kind="warn" title="Importante">Revisa bien el número de WhatsApp. Si queda mal escrito, los pedidos de tus clientes no te llegan.</Note>
          </div>
        </div>
      </Page>

      {/* 4. Paso 2 */}
      <Page n={4}>
        <Head n={2} kicker="Arma tu menú" title="Tus productos" />
        <div className="gstep">
          <Phone src="/img/guia/paso2.webp" alt="Paso 2: foto del menú y productos con precio" />
          <div>
            <Steps items={[
              ["Tómale una foto a tu menú", "¿Tienes la carta en papel? Tómale una foto: sacamos los productos con nombre y precio, y tú los revisas antes de guardar."],
              ["Producto", "El nombre como sale en tu carta."],
              ["Precio", "Solo el número, sin puntos ni signo: escribe 18000."],
              ["Sección y descripción", "Toca «Agregar sección o descripción». Escribe igual la sección de los productos que van juntos."],
              ["+ Agregar producto", "Lo guarda en la lista de abajo. Repite con los demás."],
            ]} />
            <Note kind="tip" title="Consejo">No tienes que subir todo hoy. Empieza con 3 o 4 productos y agrega los demás desde tu panel, en «Editar menú».</Note>
          </div>
        </div>
      </Page>

      {/* 5. Paso 3 */}
      <Page n={5}>
        <Head n={3} kicker="Hazla lucir" title="Fotos y detalles" />
        <div className="gstep">
          <div className="phones">
            <Phone src="/img/guia/paso3.webp" alt="Paso 3: logo, portada, fotos, frase y sobre nosotros" />
            <Phone src="/img/guia/paso3-horario.webp" alt="Horario de lunes a viernes y otro para el fin de semana" />
          </div>
          <div>
            <Steps items={[
              ["Logo, portada y fotos", "El logo sale en el círculo; la portada es la foto grande de arriba (mejor en horizontal). Hasta 12 fotos al registrarte."],
              ["Frase y «Sobre nosotros»", "Cuenta qué vendes y qué te hace especial."],
              ["Días que atiendes", "Toca los días: L M M J V S D. Las horas salen con a. m. y p. m."],
              ["+ Agregar otro horario", "Si el fin de semana abres distinto: este nuevo horario se lleva el sábado y el domingo. Si cierras después de medianoche, te avisamos que es del día siguiente."],
              ["Hago domicilios", "Márcalo si llevas pedidos a la casa."],
              ["Redes y página web", "Instagram, TikTok, Facebook y tu web (se muestran con Plus y Premium)."],
            ]} />
            <Note kind="tip" title="¿No tienes las fotos ahora?">Toca «Saltar» y súbelas después desde tu panel. Si no hay portada, armamos una con tu nombre.</Note>
          </div>
        </div>
      </Page>

      {/* 6. Paso 4 */}
      <Page n={6}>
        <Head n={4} kicker="Último paso" title="Publicar" />
        <div className="gstep">
          <Phone src="/img/guia/paso4.webp" alt="Paso 4: elegir plan y PIN" />
          <div>
            <Steps items={[
              ["Elige tu plan", `Todos empiezan con ${TRIAL_DAYS} días del plan Plus gratis, sin tarjeta. No se cobra nada ahora.`],
              ["Crea tu PIN", "4 números que solo tú conoces. Con él entras a tu panel."],
              ["Código de quien te invitó", "Si otro negocio te recomendó, escribe su código (opcional)."],
              ["Publicar mi página", "¡Listo! Tu página ya sale en el directorio."],
            ]} />
            <Note kind="warn" title="Importante">Anota tu PIN en un lugar seguro. Sin él no puedes editar tu página.</Note>
            <Note kind="tip" title="¿Elegiste Plus o Premium por error?">En tu panel, junto a tu plan, toca «Seguir con el plan Gratis». No se cobra nada y tu página sigue publicada.</Note>
            <Note kind="ok" title="🎉 ¡Tu página está publicada!">Comparte el enlace por WhatsApp, en tus estados y en tus redes ese mismo día.</Note>
          </div>
        </div>
      </Page>

      {/* 7. Panel */}
      <Page n={7}>
        <Head kicker="Tu panel" title="Maneja tu página día a día" />
        <div className="gstep">
          <div className="phones">
            <Phone src="/img/guia/soy-el-dueno.webp" alt="En tu página, la pestaña «Soy el dueño»" />
            <Phone src="/img/guia/panel.webp" alt="El panel del dueño: tu plan y tus números" />
          </div>
          <div>
            <div className="howin">
              <b>¿Cómo entro?</b>
              <p>Abre tu página, toca <b>«Soy el dueño»</b> y escribe tu PIN. También puedes agregar <code>/admin</code> al final de tu dirección:</p>
              <p className="url">{SHORT_SITE}/negocio/asadero-el-rio<b>/admin</b></p>
              <small>La sesión se cierra sola a las 2 horas, o cuando tocas «Salir».</small>
            </div>
            <ul className="secs">
              {[
                ["Tu plan", "Cuántos días de prueba te quedan, pagar o seguir gratis."],
                ["Tus números", "Visitas, pedidos por WhatsApp y lo más pedido."],
                ["Tu código QR", "Descarga el afiche listo para imprimir."],
                ["Vida local", "Publica eventos y promociones del municipio."],
                ["Gana puntos", "Invita negocios y cambia puntos por meses gratis."],
                ["Fotos de tu negocio", "Cambia el logo y la portada; sube o quita fotos."],
                ["Categoría · Barrio y dirección", "Cambia dónde sales y cómo llegar."],
                ["Horario y domicilios", "Días, horas, fin de semana y domicilios."],
                ["Editar menú", "Precios, productos agotados y productos nuevos."],
              ].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
            </ul>
          </div>
        </div>
      </Page>

      {/* 8. Trucos */}
      <Page n={8}>
        <Head kicker="Lo que más vas a usar" title="Trucos del panel" />
        <div className="tricks">
          <div className="trick">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/guia/agotado.webp" alt="Producto con «Disponible» apagado" />
            <h3>Marcar un producto agotado</h3>
            <p>En <b>Editar menú</b>, quita la marca de <b>Disponible</b>. Sigue en tu menú, pero el cliente ve que no lo hay. La pones de nuevo cuando llegue.</p>
          </div>
          <div className="trick">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/guia/afiche.webp" alt="Afiche con el nombre del negocio y su código QR" className="poster" />
            <h3>El afiche con tu QR</h3>
            <p>En <b>Tu código QR</b> toca <b>Descargar afiche</b>. Imprímelo y pégalo en mesas, mostrador o vitrina: el cliente lo escanea y ve tu menú.</p>
          </div>
          <div className="trick">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/guia/vida.webp" alt="Formulario para publicar un evento" className="crop" />
            <h3>Publicar en Vida local</h3>
            <p>Toca <b>+ Publicar un evento o plan</b>. Tu promoción sale en la sección de noticias y eventos del municipio, con enlace a tu página.</p>
          </div>
          <div className="trick">
            <div className="wa-chat">
              <p>Hola, quiero pedir:<br />1 × Hamburguesa doble — $18.000<br />1 × Limonada de coco — $7.000<br /><b>Total: $25.000</b></p>
            </div>
            <h3>Así te llegan los pedidos</h3>
            <p>El cliente arma su pedido en tu página y te llega a WhatsApp con productos, total y observaciones. Tú solo confirmas.</p>
          </div>
        </div>
      </Page>

      {/* 9. Planes */}
      <Page n={9}>
        <Head kicker="Planes" title="Empieza gratis, crece cuando quieras" />
        <p className="glead">
          Todo negocio empieza con <b>{TRIAL_DAYS} días de Plus gratis, sin tarjeta</b>. Si no pagas, sigues en Gratis sin perder tu página.
        </p>
        <div className="gplans">
          {PLANS.map((p) => (
            <div key={p.id} className={`gplan${p.highlight ? " hl" : ""}`}>
              {p.highlight && <span className="badge">Más elegido</span>}
              <h3>{p.name}</h3>
              <div className="pr">{p.price}<small>{p.period}</small></div>
              {p.id === "local" && yearly && <p className="yr">o {yearly.price} al año · 2 meses gratis</p>}
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="gextra">
          <div><span>🛠️</span><div><b>¿Te la montamos?</b><p>Nos mandas logo, fotos y menú, y la creamos por ti por <b>{SETUP_PRICE}</b>, una sola vez.</p></div></div>
          <div className="pts"><span>🎁</span><div><b>Gana puntos invitando negocios</b><p>+{REFERRAL_POINTS.signup} cuando se registra con tu código · +{REFERRAL_POINTS.paid} cuando paga. {PRIZES.map((x) => `${x.points} pts = ${x.name}`).join(" · ")}.</p></div></div>
        </div>
        <p className="small-print">Con el plan Gratis se ven {free.maxProducts} productos y {free.maxPhotos} fotos; lo demás queda guardado y vuelve a verse al pasar a Plus.</p>
      </Page>

      {/* 10. Ayuda */}
      <Page n={10}>
        <Head kicker="Ayuda" title="Si algo no funciona" />
        <div className="faqs">
          {[
            ["💬", "Tengo una duda", "En la página toca el botón «Pregúntame» (abajo a la derecha): responde al instante y te muestra las dudas de cada paso."],
            ["🔑", "Olvidé mi PIN", "Escríbenos desde el WhatsApp del negocio y te ayudamos a crear uno nuevo."],
            ["📭", "No me llegan los pedidos", "Revisa que el WhatsApp del negocio esté bien escrito."],
            ["🖼️", "Una foto no sube", "Usa JPG, PNG o WebP. Si es muy pesada, tómala de nuevo con el celular."],
            ["🙈", "Foto o producto «No visible con tu plan»", "Pasaste el límite de Gratis: borra uno o pasa a Plus."],
            ["⏱️", "El panel me sacó", "La sesión dura 2 horas. Entra de nuevo con tu PIN."],
          ].map(([i, t, d]) => <div key={t} className="faq-it"><span>{i}</span><div><b>{t}</b><p>{d}</p></div></div>)}
        </div>
        <div className="contact">
          <div>
            <p className="kick">Estamos para ayudarte</p>
            <h3>¿Dudas? Escríbenos.</h3>
            {wa && <a className="wa-btn" href={`https://wa.me/57${wa}`}>💬 WhatsApp {phone(wa)}</a>}
            <b className="site">{SHORT_SITE}</b>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`Código QR de ${SHORT_SITE}`} width={150} height={150} />
            <figcaption>Escanea y entra</figcaption>
          </figure>
        </div>
      </Page>
    </main>
  );
}
