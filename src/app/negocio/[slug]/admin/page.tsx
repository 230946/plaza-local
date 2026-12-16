/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { isOwner } from "@/lib/auth";
import { PinForm } from "./PinForm";
import { MerchantPosts } from "./MerchantPosts";
import { ProductEditor } from "./ProductEditor";
import { Referrals } from "./Referrals";
import { PhotoEditor } from "./PhotoEditor";
import { MenuImport } from "./MenuImport";
import { LocationPicker } from "./LocationPicker";
import { GuideTour, type TourStep } from "@/components/GuideTour";
import { menuReaderEnabled } from "@/lib/menuReader";
import { keepFreePlan, lock, setAddress, setCategory, setInfo, setSchedule, setWebsite } from "./actions";
import { ScheduleFields } from "@/components/ScheduleFields";
import { HelpLink } from "@/components/HelpLinks";
import { shiftsOf } from "@/lib/schedule";
import { CATEGORIES, ZONES, effectivePlan, limitsOf, PLAN_LIMITS, planExpired, PLANS, planName, trialDaysLeft } from "@/lib/constants";
import { colombiaDay } from "@/lib/format";
import { ensureReferralCode } from "@/lib/referrals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel del dueño", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ nuevo?: string; pagado?: string; vida?: string; canje?: string; web?: string; dir?: string; hor?: string; gratis?: string; cat?: string; info?: string; ubi?: string }> };

/** Recorrido guiado del panel: sale solo la primera vez; «Ver recorrido» lo repite. Los pasos sin su sección en pantalla se saltan. */
const PANEL_TOUR: TourStep[] = [
  { sel: "#ver-pagina", title: "Tu página", text: "Así te ven tus clientes. Ábrela cuando quieras para revisar cómo quedó." },
  { sel: "#plan", title: "Tu plan", text: "Aquí ves tu plan y los días de prueba que te quedan. Desde aquí lo activas o lo mejoras." },
  { sel: "#numeros", title: "Tus números", text: "Cuántas personas visitan tu página y cuántos pedidos te llegan por WhatsApp." },
  { sel: "#qr", title: "Tu código QR", text: "Descarga el afiche con tu QR, imprímelo y pégalo en tu local: tus clientes lo escanean y ven tu menú." },
  { sel: "#vida", title: "Promociones y eventos", text: "Publica tus promociones y eventos. Salen en «Vida local» de tu municipio." },
  { sel: "#datos", title: "Datos del negocio", text: "Cambia el nombre, el WhatsApp, la descripción y tus redes sociales." },
  { sel: "#fotos", title: "Fotos", text: "Sube tu logo, tu portada y fotos de tus productos. Una buena foto vende más." },
  { sel: "#ubicacion", title: "Ubicación en el mapa", text: "Marca el punto exacto de tu local para que el botón de Google Maps lleve justo a tu puerta." },
  { sel: "#horario", title: "Horario y domicilios", text: "Tus días y horas, qué haces en los festivos y si haces domicilios. Con esto sale «Abierto ahora»." },
  { sel: "#menu", title: "Tu menú", text: "Cambia precios, marca un producto agotado quitando «Disponible» y agrega productos nuevos." },
  { sel: ".sup-fab", title: "¿Tienes dudas?", text: "Toca «Pregúntame» cuando quieras: te responde al instante cómo hacer cualquier cosa." },
];

export default async function AdminPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { nuevo, pagado, vida, canje, web, dir, hor, gratis, cat, info, ubi } = await searchParams;
  const b = await prisma.business.findUnique({
    where: { slug },
    include: {
      products: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      gallery: { orderBy: { position: "asc" }, select: { id: true, url: true } },
      posts: { orderBy: { createdAt: "desc" }, select: { id: true, slug: true, title: true, kind: true, eventDate: true, published: true } },
      pointEntries: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, points: true, note: true, createdAt: true } },
      _count: { select: { referrals: true } },
    },
  });
  if (!b) notFound();

  const header = (owner: boolean) => (
    <div className="head" style={{ marginBottom: 8 }}>
      <div>
        <p className="small" style={{ margin: 0 }}>Panel del dueño</p>
        <h1 style={{ fontSize: 32, fontWeight: 800 }}>{b.name}</h1>
      </div>
      <div className="head-acts">
        <Link className="btn ghost" id="ver-pagina" href={`/negocio/${b.slug}`}>Ver mi página</Link>
        {owner && <GuideTour steps={PANEL_TOUR} storageKey="pl_tour_panel" replayLabel="🧭 Recorrido" />}
        {owner && (
          <form action={lock.bind(null, b.slug)}>
            <button className="btn ghost" type="submit" title="Cerrar el panel en este dispositivo">Salir</button>
          </form>
        )}
      </div>
    </div>
  );

  if (!(await isOwner(b.id))) {
    return (
      <main className="tb">
        {header(false)}
        <div className="box f">
          <h3 style={{ margin: "0 0 6px" }}>Acceso del dueño</h3>
          <p className="small" style={{ marginTop: 0 }}>Ingresa el PIN de tu negocio para editar el menú y ver tus indicadores.</p>
          <PinForm slug={b.slug} />
        </div>
      </main>
    );
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const url = `${site.replace(/\/$/, "")}/negocio/${b.slug}`;
  const limits = limitsOf(b);
  const daysLeft = trialDaysLeft(b);
  const trialOver = b.plan === "vitrina" && !!b.trialEndsAt && daysLeft === 0;
  const qr = limits.qr
    ? await QRCode.toDataURL(url, { width: 300, margin: 1, color: { dark: "#10212d", light: "#ffffff" } })
    : null;
  const top = [...b.products].sort((x, y) => y.hits - x.hits).slice(0, 5);
  const max = Math.max(1, ...top.map((p) => p.hits));
  const lockAction = lock.bind(null, b.slug);

  const week = await prisma.dailyStat.aggregate({
    where: { businessId: b.id, day: { gte: colombiaDay(6) } },
    _sum: { views: true },
  });
  const weekViews = week._sum.views ?? 0;
  const refCode = await ensureReferralCode(b);
  const now = effectivePlan(b);
  const paid = now !== "vitrina" && b.plan === now; // plan pagado vigente (no prueba)
  const expired = planExpired(b);
  const paidDaysLeft = paid && b.planUntil ? Math.ceil((b.planUntil.getTime() - Date.now()) / 86_400_000) : null;
  const rank = (id: string) => PLANS.findIndex((p) => p.id === id);
  const upgrades = PLANS.filter((p) => rank(p.id) > rank(paid ? now : "vitrina"));
  const fecha = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });
  const pay = (plan: string) => `/negocio/${b.slug}/admin/pagar?plan=${plan}`;
  const unlock = (what: string) => (
    <div className="box locked">
      <span className="small">Con el plan Plus: {what.charAt(0).toLowerCase() + what.slice(1)}.</span>
      <Link className="btn ghost" href={pay("local")}>Mejorar a Plus</Link>
    </div>
  );

  return (
    <main className="tb">
      {header(true)}
      {nuevo && <div className="ok-box">¡Tu página está publicada! Desde aquí puedes editar tu menú y ver tu plan.</div>}
      {pagado && paid && (
        <div className="ok-box">
          ¡Pago recibido! Tu plan <b>{planName(now)}</b> está activo{b.planUntil ? ` hasta el ${fecha(b.planUntil)}` : ""}.
        </div>
      )}

      {gratis && (
        <div className="ok-box">
          Listo: sigues con el plan Gratis y no tienes que pagar nada.
          {daysLeft > 0 ? ` Mientras tanto disfruta tu prueba de Plus (${daysLeft === 1 ? "1 día" : `${daysLeft} días`}).` : ""}
        </div>
      )}

      <div className="box planbox" id="plan">
        <div>
          <span className="small">Tu plan</span>
          <h3 style={{ margin: 0 }}>{daysLeft > 0 ? "Plus · prueba gratis" : planName(now)}</h3>
          {paid && b.planUntil && (
            <p className="small" style={{ margin: "4px 0 0" }}>
              Pagado hasta el {fecha(b.planUntil)}
              {paidDaysLeft !== null && paidDaysLeft <= 7 ? `: te ${paidDaysLeft === 1 ? "queda 1 día" : `quedan ${paidDaysLeft} días`}. Renuévalo para no perder el carrito ni las estadísticas.` : "."}
            </p>
          )}
          {expired && (
            <p className="small" style={{ margin: "4px 0 0" }}>
              Tu plan {planName(b.plan)} venció el {fecha(b.planUntil!)}. Tus productos y fotos siguen guardados: renuévalo y todo vuelve a verse.
            </p>
          )}
          {daysLeft > 0 && (
            <p className="small" style={{ margin: "4px 0 0" }}>
              Te {daysLeft === 1 ? "queda 1 día" : `quedan ${daysLeft} días`} de plan Plus gratis. Después sigues con el plan Gratis,
              o te quedas con Plus para no perder el carrito, las estadísticas y el QR.
            </p>
          )}
          {!paid && b.requestedPlan && !gratis && (
            <p className="small" style={{ margin: "4px 0 0" }}>
              Elegiste el plan {planName(b.requestedPlan)}: se activa solo cuando lo pagues. ¿Te equivocaste? Puedes seguir con el plan Gratis.
            </p>
          )}
          {trialOver && (
            <p className="small" style={{ margin: "4px 0 0" }}>
              Tu prueba de Plus terminó. Tus productos y fotos siguen guardados: vuelven a verse todos al pasar a Plus.
            </p>
          )}
        </div>
        <div className="planbox">
          {paid && b.planUntil && paidDaysLeft !== null && paidDaysLeft <= 7 && (
            <Link className="btn" href={pay(now)}>Renovar {planName(now)}</Link>
          )}
          {upgrades.map((p) => (
            <Link key={p.id} className={p.id === "local" ? "btn" : "btn ghost"} href={pay(p.id)}>
              {daysLeft > 0 && p.id === "local" ? "Quedarme con Plus" : `Mejorar a ${p.name}`} · {p.price}
            </Link>
          ))}
          {!paid && b.requestedPlan && (
            <form action={keepFreePlan.bind(null, b.slug)}>
              <button className="btn ghost" type="submit">Seguir con el plan Gratis</button>
            </form>
          )}
        </div>
      </div>

      <h3 id="numeros">Tus números</h3>
      {/* Las visitas se ven en todos los planes: es lo que le muestra al comerciante que la página le sirve */}
      <div className="kp">
        <div><b>{weekViews.toLocaleString("es-CO")}</b><span>visitas en los últimos 7 días</span></div>
        <div><b>{b.views.toLocaleString("es-CO")}</b><span>visitas en total</span></div>
        {limits.stats ? (
          <div><b>{b.orders.toLocaleString("es-CO")}</b><span>pedidos enviados a WhatsApp</span></div>
        ) : (
          <div><b aria-hidden="true">—</b><span>pedidos enviados a WhatsApp (plan Plus)</span></div>
        )}
      </div>
      {limits.stats ? (<>
      <p className="small" style={{ margin: 0 }}>
        Los pedidos enviados no son necesariamente ventas confirmadas: la venta se cierra en tu WhatsApp.
      </p>

      <h3>Productos más pedidos</h3>
      <div className="box">
        {top.some((p) => p.hits > 0) ? (
          top.map((p) => (
            <div className="bar" key={p.id}>
              <span>{p.name}</span>
              <i style={{ width: `${(p.hits / max) * 100}%` }} />
              <em>{p.hits}</em>
            </div>
          ))
        ) : (
          <p className="small" style={{ margin: 0 }}>Aún no hay pedidos registrados.</p>
        )}
      </div>
      </>) : unlock("Los pedidos con carrito y los productos más pedidos")}

      <h3 id="qr">Tu código QR</h3>
      {limits.qr && qr ? (
      <div className="box qrbox">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`Código QR de ${url}`} />
        <div>
          <b style={{ overflowWrap: "anywhere" }}>{url}</b>
          <p className="small">Imprime el afiche y pégalo en mesas, mostrador o domicilios: tus clientes escanean y ven tu menú.</p>
          <div className="qr-acts">
            <a className="btn" href={`/negocio/${b.slug}/admin/qr`} download={`afiche-qr-${b.slug}.png`}>Descargar afiche</a>
            <a className="btn ghost" href={qr} download={`qr-${b.slug}.png`}>Solo el QR</a>
          </div>
        </div>
      </div>
      ) : unlock("El código QR y el menú con secciones")}

      <MerchantPosts
        slug={b.slug}
        zone={b.zone}
        posts={b.posts}
        max={limits.maxPosts}
        msg={vida}
        upgradeHref={upgrades.length ? pay(upgrades[0].id) : null}
      />

      <Referrals
        slug={b.slug}
        code={refCode}
        inviteUrl={`${site.replace(/\/$/, "")}/crear?ref=${refCode}`}
        points={b.points}
        referrals={b._count.referrals}
        entries={b.pointEntries}
        msg={canje}
      />

      <h3 id="datos" style={{ scrollMarginTop: 90 }}>Datos del negocio</h3>
      {info === "ok" && <div className="ok-box">Listo: guardamos los datos de tu negocio.</div>}
      {info && info !== "ok" && (
        <p className="err" role="alert">
          {info === "nombre" ? "Escribe el nombre del negocio." : info === "wa" ? "Escribe un número de WhatsApp válido." : "Elige tu municipio."}
        </p>
      )}
      <form className="box f" action={setInfo.bind(null, b.slug)} key={`${b.name}-${b.zone}-${b.whatsapp}-${b.slogan}-${b.about}-${b.instagram}-${b.tiktok}-${b.facebook}`}>
        <label>Nombre del negocio<input name="name" maxLength={40} required defaultValue={b.name} autoComplete="organization" /></label>
        <div className="two">
          <label>Municipio
            <select name="zone" defaultValue={ZONES.includes(b.zone as never) ? b.zone : ""}>
              {!ZONES.includes(b.zone as never) && <option value="" disabled>Elige tu municipio</option>}
              {ZONES.map((z) => <option key={z}>{z}</option>)}
            </select>
          </label>
          <label>WhatsApp y teléfono
            <input name="whatsapp" type="tel" inputMode="tel" maxLength={15} required placeholder="300 123 4567" defaultValue={b.whatsapp} />
          </label>
        </div>
        <label>Frase corta<input name="slogan" maxLength={60} placeholder="Ej. El mejor asado de Flandes" defaultValue={b.slogan} /></label>
        <label>Sobre nosotros<textarea name="about" maxLength={400} placeholder="Cuenta qué vendes, desde cuándo y qué te hace especial." defaultValue={b.about} /></label>
        <div className="two">
          <label>Instagram<input name="instagram" maxLength={30} placeholder="usuario" defaultValue={b.instagram} /></label>
          <label>TikTok<input name="tiktok" maxLength={30} placeholder="usuario" defaultValue={b.tiktok} /></label>
        </div>
        <label>Facebook<input name="facebook" maxLength={50} placeholder="nombre de la página" defaultValue={b.facebook} /></label>
        <button className="btn" type="submit">Guardar</button>
        <p className="small" style={{ margin: 0 }}>A este WhatsApp te llegan los pedidos, y es el mismo número del botón «Llamar». Si cambias el nombre, la dirección de tu página y tu QR siguen siendo los mismos.</p>
      </form>

      <h3 id="fotos">Fotos de tu negocio</h3>
      <PhotoEditor slug={b.slug} logoUrl={b.logoUrl} coverUrl={b.coverUrl} photos={b.gallery} maxVisible={limits.maxPhotos} />
      {!limits.social && (b.instagram || b.tiktok || b.facebook) && unlock("Los enlaces a tu Instagram, TikTok y Facebook")}

      <h3 id="categoria" style={{ scrollMarginTop: 90 }}>Categoría</h3>
      {cat === "ok" && <div className="ok-box">Listo: tu negocio ahora sale en {b.category}.</div>}
      {cat === "mala" && <p className="err" role="alert">Elige una categoría de la lista.</p>}
      <form className="box f webform" action={setCategory.bind(null, b.slug)} key={b.category}>
        <label>¿En qué categoría sale tu negocio?
          <select name="category" defaultValue={CATEGORIES.includes(b.category as never) ? b.category : ""}>
            {!CATEGORIES.includes(b.category as never) && <option value="" disabled>Elige una categoría</option>}
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button className="btn" type="submit">Guardar</button>
        <p className="small" style={{ margin: 0 }}>Es donde te encuentran los clientes en la página principal. Si no encaja ninguna, elige «Otros sitios de interés».</p>
      </form>

      <h3 id="direccion" style={{ scrollMarginTop: 90 }}>Barrio y dirección</h3>
      {dir === "ok" && <div className="ok-box">Listo: guardamos tu dirección.</div>}
      {dir === "falta" && <p className="err" role="alert">Escribe el barrio y la dirección (o una referencia para llegar).</p>}
      {dir === "falta" && <HelpLink faq="dir" />}
      {!b.barrio && dir !== "falta" && <p className="small" style={{ margin: "0 0 8px" }}>Agrega tu barrio para que los clientes cercanos te encuentren.</p>}
      <form className="box f addrform" action={setAddress.bind(null, b.slug)}>
        <label>Barrio<input name="barrio" maxLength={40} placeholder="Ej. Centro" defaultValue={b.barrio} /></label>
        <label>Dirección<input name="address" maxLength={60} placeholder="Ej. Cra 10 # 15-20" defaultValue={b.address} autoComplete="street-address" /></label>
        <button className="btn" type="submit">Guardar</button>
        <p className="small" style={{ margin: 0 }}>Sale en tu perfil y abre Google Maps. Si no tienes dirección exacta, escribe una referencia.</p>
      </form>

      <h3 id="ubicacion" style={{ scrollMarginTop: 90 }}>Ubicación exacta en el mapa</h3>
      {ubi === "ok" && <div className="ok-box">Listo: el botón «Google Maps» de tu página ahora lleva a este punto.</div>}
      {ubi === "quitada" && <div className="ok-box">Quitamos el punto. Google Maps buscará por tu dirección.</div>}
      {ubi && !["ok", "quitada"].includes(ubi) && (
        <p className="err" role="alert">
          {ubi === "lejos" ? "Ese punto queda lejos de Girardot, Flandes, Ricaurte y Melgar. Revisa que sea tu negocio." : ubi === "nolee" ? "No pudimos leer ese enlace. En Google Maps toca tu negocio → «Compartir» → «Copiar vínculo», o pega las coordenadas (ej. 4.2961, -74.8132)." : "Pega el enlace de Google Maps o usa tu ubicación."}
        </p>
      )}
      <LocationPicker slug={b.slug} lat={b.lat} lng={b.lng} />

      <h3 id="horario" style={{ scrollMarginTop: 90 }}>Horario y domicilios</h3>
      {hor === "ok" && <div className="ok-box">Listo: guardamos tu horario y domicilios.</div>}
      {hor && hor !== "ok" && <p className="err" role="alert">{hor.slice(0, 120)}</p>}
      {hor && hor !== "ok" && <HelpLink faq="turnos" />}
      <form className="box f" action={setSchedule.bind(null, b.slug)} key={`${b.schedule}-${b.openDays}-${b.openHour}-${b.closeHour}-${b.delivery}-${b.holidayMode}-${b.restShift}`}>
        <ScheduleFields initial={shiftsOf(b)} holidayMode={b.holidayMode} restShift={b.restShift} />
        <label className="chk"><input type="checkbox" name="delivery" defaultChecked={b.delivery} /> Hago domicilios</label>
        <button className="btn" type="submit">Guardar</button>
      </form>

      <h3 id="web" style={{ scrollMarginTop: 90 }}>Tu página web</h3>
      {web === "ok" && <div className="ok-box">Listo: guardamos tu página web.</div>}
      {web === "mala" && <p className="err" role="alert">Esa dirección no parece una página web. Ejemplo: minegocio.com</p>}
      {limits.social ? (
        <form className="box f webform" action={setWebsite.bind(null, b.slug)}>
          <label>Dirección de tu página web
            <input name="website" type="text" inputMode="url" maxLength={200} placeholder="minegocio.com" defaultValue={b.website} autoComplete="url" />
          </label>
          <button className="btn" type="submit">Guardar</button>
          <p className="small" style={{ margin: 0 }}>Sale como botón «Página web» en tu perfil. Déjala vacía para quitarla.</p>
        </form>
      ) : (
        unlock("El enlace a tu página web")
      )}

      <h3 id="menu">Editar menú</h3>
      {menuReaderEnabled() && <MenuImport slug={b.slug} />}
      <ProductEditor
        slug={b.slug}
        maxVisible={limits.maxProducts}
        // En prueba sin plan pagado: avisar qué productos se ocultan cuando vuelva al plan Gratis
        trial={daysLeft > 0 && b.plan === "vitrina" ? { daysLeft, freeMax: PLAN_LIMITS.vitrina.maxProducts ?? Infinity } : null}
        upgradeHref={upgrades.length ? pay(upgrades[0].id) : null}
        products={b.products.map((p) => ({ id: p.id, name: p.name, price: p.price, section: p.section, description: p.description, available: p.available }))}
      />

      <form action={lockAction}>
        <button className="btn ghost" type="submit">Salir del modo dueño</button>
      </form>
    </main>
  );
}
