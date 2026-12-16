/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BusinessCard } from "@/components/BusinessCard";
import { CATEGORIES, CATEGORY_COLORS, PLAN_LIMITS, PLANS, SECTION_SUGGESTIONS, TRIAL_DAYS, ZONES, type PlanId } from "@/lib/constants";
import { cleanHandle, cop, onlyDigits } from "@/lib/format";
import { createBusiness, readMenuPhoto, type CreateState } from "./actions";
import { MenuPhotoReader } from "@/components/MenuPhotoReader";
import { GuideTour, type TourStep } from "@/components/GuideTour";

/** Recorrido guiado de cada paso: sale la primera vez que la persona llega a ese paso. */
const CREATE_TOURS: TourStep[][] = [
  [
    { sel: "label:has(> input[name=\"name\"])", title: "El nombre de tu negocio", text: "Escríbelo como te conocen tus clientes. Así sales en tu página y en el directorio." },
    { sel: "label:has(> select[name=\"category\"])", title: "Categoría", text: "Es la sección donde te buscan: Comidas, Bares, Panadería… Elige la que más se parezca a lo que vendes." },
    { sel: "label:has(> select[name=\"zone\"])", title: "Municipio", text: "Los clientes ven primero los negocios de su municipio." },
    { sel: ".two:has(input[name=\"barrio\"])", title: "Barrio y dirección", text: "Para que te encuentren y lleguen. Si no tienes dirección exacta, escribe una referencia, como «Frente al parque principal»." },
    { sel: "label:has(> input[name=\"whatsapp\"])", title: "Tu WhatsApp", text: "Aquí te llegan los pedidos de tus clientes. Revisa bien el número." },
    { sel: ".prev", title: "Así te van a ver", text: "Mientras escribes, aquí ves cómo vas quedando en el directorio." },
    { sel: ".step-nav", title: "Sigue al paso 2", text: "Cuando termines, toca «Siguiente». Son 4 pasos y en unos 10 minutos tienes tu página." },
  ],
  [
    { sel: ".mread", title: "¿Tienes el menú en papel?", text: "Tómale una foto y lo pasamos a productos con nombre y precio. Tú los revisas antes de guardar." },
    { sel: ".two:has(input[placeholder=\"18000\"])", title: "Agrega tus productos", text: "Escribe el nombre y el precio, y toca «+ Agregar producto». Necesitas al menos uno; después puedes agregar más desde tu panel." },
    { sel: "fieldset:not([hidden]) details", title: "Secciones (opcional)", text: "Agrupa tu menú por secciones, como Hamburguesas o Bebidas, y agrega una descripción corta." },
  ],
  [
    { sel: "label:has(> input[name=\"logo\"])", title: "Logo y portada", text: "Sube tu logo y una foto horizontal para la portada. Si no tienes, armamos una con tu nombre." },
    { sel: "label:has(> input[name=\"slogan\"])", title: "Frase corta", text: "Una línea que te describa, por ejemplo «El mejor asado de Flandes»." },
    { sel: "fieldset:not([hidden]) .shifts", title: "Horario", text: "Marca los días y las horas en que atiendes. Con esto tu página dice «Abierto ahora»." },
    { sel: "label:has(> input[name=\"instagram\"])", title: "Tus redes", text: "Tu usuario de Instagram, TikTok y Facebook, para que te sigan." },
    { sel: ".step-nav", title: "Todo esto es opcional", text: "Si quieres, toca «Saltar» y lo completas después desde tu panel." },
  ],
  [
    { sel: ".pick", title: "Elige tu plan", text: "Empiezas con 30 días del plan Plus gratis, sin tarjeta. No se cobra nada automáticamente." },
    { sel: "label:has(> input[name=\"pin\"])", title: "Tu PIN", text: "4 números para entrar a tu panel y editar tu página. ¡Anótalo!" },
    { sel: "label:has(> input[name=\"ref\"])", title: "¿Te invitó otro negocio?", text: "Escribe su código y él gana puntos. Si nadie te invitó, déjalo vacío." },
    { sel: ".step-nav", title: "¡Publica!", text: "Toca «Publicar mi página» y listo: entras a tu panel." },
  ],
];
import { ScheduleFields } from "@/components/ScheduleFields";
import { HelpLink } from "@/components/HelpLinks";
import { help, type HelpContext } from "@/lib/help";

type DraftProduct = { name: string; price: number; section: string; description: string };

const MAX = 3 * 1024 * 1024;
const okImage = (f?: File | null) => !!f && /^image\/(png|jpeg|webp)$/.test(f.type) && f.size <= MAX;

const VITRINA = PLAN_LIMITS.vitrina;

/** Pregunta del chat de ayuda que explica cada error del formulario. */
function errFaq(err: string, step: number): string | undefined {
  if (/barrio|dirección/i.test(err)) return "dir";
  if (/whatsapp/i.test(err)) return "wa";
  if (/precio|producto/i.test(err)) return "precio";
  if (/pin/i.test(err)) return "pin";
  if (/horario|día/i.test(err)) return "turnos";
  return step === 3 ? "conviene" : undefined;
}

/** Pasos cortos para que el comerciante arme su página solo, desde el celular. */
const STEPS = [
  { title: "Tu negocio", hint: "Lo básico para que tus clientes te encuentren." },
  { title: "Tus productos", hint: "Empieza con 3 o 4. Después agregas más desde tu panel." },
  { title: "Fotos y detalles", hint: "Opcional: puedes saltar este paso y completarlo luego." },
  { title: "Publicar", hint: "Elige tu plan y un PIN para entrar a tu panel." },
] as const;

export function CreateForm({ initialPlan, initialRef, referrerName, menuReader }: { initialPlan: PlanId; initialRef: string; referrerName: string | null; menuReader: boolean }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createBusiness, {});
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [d, setD] = useState({ name: "", slogan: "", category: CATEGORIES[0] as string, whatsapp: "", barrio: "", address: "", instagram: "", tiktok: "", facebook: "", pin: "" });
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [products, setProducts] = useState<DraftProduct[]>([]);
  const [p, setP] = useState({ name: "", price: "", section: "", description: "" });
  const [localErr, setLocalErr] = useState("");
  const headRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => () => { if (coverPreview) URL.revokeObjectURL(coverPreview); }, [coverPreview]);

  // Al cambiar de paso: subir al inicio del formulario y llevar el foco al título del paso
  // El chat de ayuda muestra las dudas de este paso
  useEffect(() => { help.context(`crear-${step}` as HelpContext); }, [step]);

  // Si sale un error, ofrecer ayuda (la burbuja sale una vez por paso)
  const err = localErr || state.error || "";
  useEffect(() => {
    if (err) help.nudge("¿Te trabaste? Toca aquí y te ayudo con este paso.", `err-${step}`, errFaq(err, step));
  }, [err, step]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    headRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    headRef.current?.focus({ preventScroll: true });
  }, [step]);

  function addProduct() {
    const price = parseInt(onlyDigits(p.price), 10);
    if (!p.name.trim() || !price) {
      setLocalErr("Escribe el nombre y el precio del producto.");
      return;
    }
    setLocalErr("");
    setProducts((xs) => [...xs, { name: p.name.trim(), price, section: p.section.trim() || "Menú", description: p.description.trim() }]);
    setP((x) => ({ ...x, name: "", price: "", description: "" }));
  }

  /** Lo que falta en un paso para poder seguir (vacío si está completo). */
  function missing(s: number): string {
    if (s === 0) {
      if (!d.name.trim()) return "Escribe el nombre de tu negocio.";
      if (!d.barrio.trim()) return "Escribe el barrio de tu negocio.";
      if (!d.address.trim()) return "Escribe la dirección de tu negocio (o una referencia para llegar).";
      if (onlyDigits(d.whatsapp).length < 7) return "Escribe un número de WhatsApp válido.";
    }
    if (s === 1 && !products.length) {
      return p.name.trim() || p.price.trim()
        ? "Toca «Agregar producto» para guardar el que escribiste."
        : "Agrega al menos un producto con su precio.";
    }
    if (s === 3 && !/^\d{4}$/.test(d.pin)) return "Elige un PIN de 4 números.";
    return "";
  }

  function next() {
    const err = missing(step);
    setLocalErr(err);
    if (!err) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setLocalErr("");
    setStep((s) => Math.max(s - 1, 0));
  }

  const onText = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  const last = step === STEPS.length - 1;

  return (
    <div className="builder">
      <form
        className="f"
        action={action}
        noValidate
        onSubmit={(e) => {
          // Todo se revisa aquí (y en el servidor): los pasos ocultos no pueden mostrar avisos del navegador
          const bad = [0, 1, 3].find((s) => missing(s));
          if (bad !== undefined) { e.preventDefault(); setStep(bad); setLocalErr(missing(bad)); }
        }}
        onKeyDown={(e) => {
          // Enter avanza de paso en vez de publicar antes de tiempo
          if (e.key === "Enter" && !last && (e.target as HTMLElement).tagName !== "TEXTAREA") { e.preventDefault(); next(); }
        }}
      >
        <h1>Impulsa tu negocio en internet en tan solo minutos</h1>
        {referrerName && <p className="ok-box small" style={{ color: "inherit" }}>Te invitó <b>{referrerName}</b>. ¡Bienvenido a Plaza Local!</p>}

        <ol className="steps" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s.title} className={i === step ? "now" : i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}>
              <span>{i < step ? "✓" : i + 1}</span>{s.title}
            </li>
          ))}
        </ol>

        <h2 ref={headRef} tabIndex={-1} className="step-title">
          Paso {step + 1} de {STEPS.length}: {STEPS[step].title}
        </h2>
        <div className="small" style={{ margin: "0 0 12px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span>{STEPS[step].hint}</span>
          <GuideTour key={step} steps={CREATE_TOURS[step]} storageKey={`pl_tour_crear_${step}`} replayLabel="🧭 Ayuda paso a paso" />
        </div>

        {/* Paso 1: lo mínimo */}
        <fieldset hidden={step !== 0}>
          <label>Nombre del negocio<input name="name" maxLength={40} placeholder="Ej. Asados Don Pedro" value={d.name} onChange={onText("name")} autoComplete="organization" /></label>
          <div className="two">
            <label>Categoría
              <select name="category" value={d.category} onChange={onText("category")}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Municipio
              <select name="zone" defaultValue={ZONES[0]}>
                {ZONES.map((z) => <option key={z}>{z}</option>)}
              </select>
            </label>
          </div>
          <div className="two">
            <label>Barrio<input name="barrio" maxLength={40} placeholder="Ej. Centro" value={d.barrio} onChange={onText("barrio")} /></label>
            <label>Dirección<input name="address" maxLength={60} placeholder="Ej. Cra 10 # 15-20" value={d.address} onChange={onText("address")} autoComplete="street-address" /></label>
          </div>
          <p className="small" style={{ margin: "-4px 0 0" }}>¿No tienes dirección exacta? Escribe una referencia, por ejemplo «Frente al parque principal».</p>
          <label>WhatsApp del negocio (aquí te llegan los pedidos)
            <input name="whatsapp" type="tel" inputMode="tel" maxLength={15} placeholder="300 123 4567" value={d.whatsapp} onChange={onText("whatsapp")} />
          </label>
        </fieldset>

        {/* Paso 2: productos */}
        <fieldset hidden={step !== 1}>
          {menuReader && (
            <MenuPhotoReader
              read={readMenuPhoto}
              onConfirm={(items) => setProducts((xs) => [...xs, ...items].slice(0, 200))}
            />
          )}
          <div className="two">
            <label>Producto<input maxLength={50} placeholder="Ej. Hamburguesa doble" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
            <label>Precio<input inputMode="numeric" maxLength={9} placeholder="18000" value={p.price}
              onChange={(e) => setP({ ...p, price: e.target.value })}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); addProduct(); } }} /></label>
          </div>
          <details>
            <summary className="small">Agregar sección o descripción (opcional)</summary>
            <div className="two" style={{ marginTop: 10 }}>
              <label>Sección<input maxLength={30} list="secciones" placeholder="Ej. Hamburguesas" value={p.section} onChange={(e) => setP({ ...p, section: e.target.value })} /></label>
              <label>Descripción<input maxLength={80} placeholder="Ej. Carne doble, queso y tocineta" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></label>
            </div>
          </details>
          <datalist id="secciones">{SECTION_SUGGESTIONS.map((s) => <option key={s}>{s}</option>)}</datalist>
          <button className="btn ghost" type="button" onClick={addProduct}>+ Agregar producto</button>
          <div>
            {products.length ? products.map((x, i) => (
              <div className="prow" key={i}>
                <span>{x.name}<small className="small" style={{ display: "block" }}>{x.section}{x.description ? ` · ${x.description}` : ""}</small></span>
                <b>{cop(x.price)}</b>
                <button className="btn ghost" type="button" onClick={() => setProducts((xs) => xs.filter((_, j) => j !== i))}>Quitar</button>
              </div>
            )) : <p className="small" style={{ margin: 0 }}>Aún no has agregado productos.</p>}
          </div>
          {products.length > (VITRINA.maxProducts ?? Infinity) && (
            <p className="small warn-note" role="note">
              ⚠️ Tienes {products.length} productos. Los primeros {TRIAL_DAYS} días (prueba de Plus) se ven todos. Pasados los {TRIAL_DAYS} días,
              {plan === "vitrina" ? " con el plan Gratis" : " si no has pagado tu plan, pasas al plan Gratis y"} <b>solo quedan activos los primeros {VITRINA.maxProducts}</b>;
              los otros {products.length - (VITRINA.maxProducts ?? 0)} quedan guardados y se activan al activar el plan Plus o Premium.
            </p>
          )}
          <input type="hidden" name="products" value={JSON.stringify(products)} />
        </fieldset>

        {/* Paso 3: opcional */}
        <fieldset hidden={step !== 2}>
          <div className="two">
            <label>Logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp" /></label>
            <label>Portada
              <input type="file" name="cover" accept="image/png,image/jpeg,image/webp" onChange={(e) => {
                const f = e.target.files?.[0];
                setCoverPreview(okImage(f) ? URL.createObjectURL(f!) : null);
                setLocalErr(f && !okImage(f) ? "Usa una imagen JPG, PNG o WebP de menos de 3 MB." : "");
              }} />
            </label>
          </div>
          <label>Fotos de tu negocio (hasta 12{plan === "vitrina" ? `; al terminar la prueba, el plan Gratis muestra ${VITRINA.maxPhotos}` : ""})
            <input type="file" name="gallery" accept="image/png,image/jpeg,image/webp" multiple />
          </label>
          <p className="small" style={{ margin: 0 }}>Si no subes portada, armamos una con tu nombre y el color de tu categoría.</p>
          <label>Frase corta<input name="slogan" maxLength={60} placeholder="Ej. El mejor asado de Flandes" value={d.slogan} onChange={onText("slogan")} /></label>
          <label>Sobre nosotros<textarea name="about" maxLength={400} placeholder="Cuenta qué vendes, desde cuándo y qué te hace especial." /></label>
          <ScheduleFields />
          <label className="chk"><input type="checkbox" name="delivery" /> Hago domicilios</label>
          <div className="two">
            <label>Instagram<input name="instagram" maxLength={30} placeholder="usuario" value={d.instagram} onChange={onText("instagram")} /></label>
            <label>TikTok<input name="tiktok" maxLength={30} placeholder="usuario" value={d.tiktok} onChange={onText("tiktok")} /></label>
          </div>
          <label>Facebook<input name="facebook" maxLength={50} placeholder="nombre de la página" value={d.facebook} onChange={onText("facebook")} /></label>
          <label>¿Tienes página web? <small className="small">(se muestra con los planes Plus y Premium)</small>
            <input name="website" type="text" inputMode="url" maxLength={200} placeholder="minegocio.com" autoComplete="url" />
          </label>
        </fieldset>

        {/* Paso 4: plan y PIN */}
        <fieldset hidden={step !== 3}>
          <div className="pick" role="radiogroup" aria-label="Plan">
            {PLANS.map((x) => (
              <label key={x.id}>
                <input type="radio" name="plan" value={x.id} checked={plan === x.id} onChange={() => setPlan(x.id)} />
                {x.name}
                <span>{x.price} {x.period}</span>
              </label>
            ))}
          </div>
          <div className="ok-box small" style={{ color: "inherit" }}>
            <b>Empiezas con {TRIAL_DAYS} días del plan Plus gratis</b>, sin tarjeta: carrito de pedidos, estadísticas y código QR.
          </div>
          <p className="small" style={{ margin: 0 }}>
            {plan === "vitrina"
              ? `Después sigues con el plan Gratis (hasta ${VITRINA.maxProducts} productos y ${VITRINA.maxPhotos} fotos visibles, sin enlaces a tus redes), o te quedas con Plus desde tu panel.`
              : "No te cobramos nada ahora: pagas desde tu panel cuando quieras. Si cambias de idea, ahí mismo puedes seguir con el plan Gratis."}
          </p>
          <label>PIN para entrar a tu panel (4 números; anótalo)
            <input name="pin" inputMode="numeric" maxLength={4} autoComplete="off" placeholder="Ej. 4821" value={d.pin}
              onChange={(e) => setD((x) => ({ ...x, pin: onlyDigits(e.target.value).slice(0, 4) }))} />
          </label>
          <label>¿Te recomendó otro negocio? Escribe su código (opcional)
            <input name="ref" maxLength={20} autoComplete="off" placeholder="Ej. ASAD7K2" defaultValue={initialRef}
              style={{ textTransform: "uppercase" }} />
          </label>
        </fieldset>

        <p className="err" role="alert">{err}</p>
        {err && <HelpLink faq={errFaq(err, step)} />}
        <div className="step-nav">
          {step > 0 && <button className="btn ghost" type="button" onClick={back}>← Atrás</button>}
          {step === 2 && <button className="btn ghost" type="button" onClick={() => { setLocalErr(""); setStep(3); }}>Saltar</button>}
          {last ? (
            <button className="btn" type="submit" disabled={pending}>{pending ? "Publicando…" : "Publicar mi página"}</button>
          ) : (
            <button className="btn" type="button" onClick={next}>Siguiente →</button>
          )}
        </div>
      </form>

      <div className="prev">
        <b>Así te verán en el directorio</b>
        <BusinessCard
          b={{
            name: d.name, slogan: d.slogan, category: d.category, color: CATEGORY_COLORS[d.category] ?? "#0b3d5c",
            coverUrl: coverPreview, whatsapp: onlyDigits(d.whatsapp), instagram: cleanHandle(d.instagram),
            tiktok: cleanHandle(d.tiktok), facebook: cleanHandle(d.facebook),
          }}
        />
        <p className="small">
          {products.length ? `${products.length} ${products.length === 1 ? "producto" : "productos"} en tu menú. ` : ""}
          Al publicar entras a tu panel, donde puedes editar el menú cuando quieras.
        </p>
      </div>
    </div>
  );
}
