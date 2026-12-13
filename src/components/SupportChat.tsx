"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PRIZES, REFERRAL_POINTS, TRIAL_DAYS, ZONES_TEXT } from "@/lib/constants";
import { normalize, waNumber } from "@/lib/format";

type Img = { src: string; alt: string };
type Msg = { from: "bot" | "me"; text: string; link?: { href: string; label: string; external?: boolean }; img?: Img[] };

/** Capturas de explicación (public/img/ayuda), con lo importante marcado. */
const pic = (name: string, alt: string): Img => ({ src: `/img/ayuda/${name}.webp`, alt });

/**
 * Lo que sabe el chatbot. "k" son palabras clave (sin tildes): gana la respuesta con más coincidencias.
 * "quick" = aparece como botón de pregunta rápida.
 */
/** menu: solo si la lectura de fotos del menú está activada en el servidor. */
const FAQ: { q: string; a: string; k: string[]; quick?: boolean; link?: Msg["link"]; img?: Img[]; menu?: boolean }[] = [
  {
    q: "¿Cómo creo mi página?", quick: true,
    k: ["crear", "creo", "registr", "empezar", "inscrib", "abrir", "montar", "publicar", "nueva pagina", "unirme"],
    a: "Es en 4 pasos desde el celular: datos del negocio, productos, fotos (opcional) y publicar. Toma unos 5 minutos.",
    link: { href: "/crear", label: "Crear mi página" },
    img: [pic("crear", "Paso 1 de 4 del formulario para crear tu página")],
  },
  {
    q: "¿Cómo cambio precios o productos?", quick: true,
    k: ["precio", "producto", "cambiar", "editar", "modificar", "agregar", "agotado", "borrar", "eliminar", "menu", "carta"],
    a: "Entra a tu página, toca «Soy el dueño» y escribe tu PIN. Ahí cambias precios, marcas agotados y agregas productos. Se ve al instante.",
    img: [
      pic("soy-el-dueno", "1. En tu página toca «Soy el dueño»"),
      pic("pin", "2. Escribe tu PIN de 4 números"),
      pic("menu", "3. Cambia el precio, marca «Disponible» o toca «Quitar»"),
    ],
  },
  {
    q: "Olvidé mi PIN", quick: true,
    k: ["pin", "clave", "contrasena", "olvide", "olvido", "acceso", "entrar", "ingresar", "no puedo entrar"],
    a: "Escríbenos por WhatsApp desde el número registrado en tu negocio y te ayudamos a crear uno nuevo.",
  },
  {
    q: "¿Cómo pago mi plan?", quick: true,
    k: ["pagar", "pago", "pague", "bold", "tarjeta", "pse", "nequi", "renovar", "factura", "cobro", "mensualidad"],
    a: "En tu panel toca «Mejorar» o «Renovar» y paga en línea con Bold. Tu plan se activa solo apenas se aprueba el pago.",
    img: [pic("plan", "En tu panel, el botón para mejorar o renovar tu plan")],
  },
  {
    q: "¿En qué municipios funciona?",
    k: ["municipio", "ciudad", "bogota", "cobertura", "zona", "donde funciona", "otra ciudad", "otro pueblo", "region", "girardot", "flandes", "ricaurte", "melgar"],
    a: `Hoy Plaza Local está en ${ZONES_TEXT}. Si tu negocio está en otro municipio, escríbenos: estamos creciendo.`,
  },
  {
    q: "¿Cómo me llegan los pedidos?", quick: true,
    k: ["pedido", "orden", "llega", "recibo", "recibir", "whatsapp", "vender", "venta", "cliente"],
    a: "El cliente arma su pedido en tu página y te llega completo a tu WhatsApp. Acuerdas el pago y la entrega directo con él.",
  },
  {
    q: "¿Qué incluye cada plan?", quick: true,
    k: ["plan", "planes", "gratis", "vitrina", "local", "destacado", "plus", "premium", "incluye", "diferencia", "cuesta", "costo", "valor", "precio del plan", "cuanto"],
    a: `El plan Gratis no cuesta nada: botones de WhatsApp, llamada y mapa, y hasta 10 productos. Plus y Premium traen menú completo, carrito de pedidos, estadísticas, QR y enlaces a tu Instagram, TikTok, Facebook y página web. Puedes probar Plus ${TRIAL_DAYS} días gratis.`,
    link: { href: "/comerciantes#planes", label: "Ver planes" },
  },
  {
    q: "¿Cobran comisión?",
    k: ["comision", "porcentaje", "cobran", "descuentan", "cobra"],
    a: "No. Pagas solo tu plan fijo; lo que vendes es todo tuyo. Nunca cobramos por pedido.",
  },
  {
    q: "¿Cómo funciona la prueba gratis?",
    k: ["prueba", "gratis", "trial", "dias gratis", "vence", "termina", "se acaba"],
    a: `Al crear tu página tienes ${TRIAL_DAYS} días del plan Plus completo, sin tarjeta. Si no pagas al final, tu página sigue publicada en el plan Gratis: no se borra nada.`,
  },
  {
    q: "¿Cómo subo mi logo y fotos?",
    k: ["foto", "fotos", "logo", "imagen", "portada", "galeria", "subir"],
    a: "En tu panel (con tu PIN), en «Fotos de tu negocio», cambias el logo y la portada, y agregas o quitas fotos de la galería. Las fotos del celular se achican solas para que suban rápido. El plan Gratis muestra 3 fotos; Plus y Premium, hasta 40.",
    img: [pic("fotos", "En tu panel, «Fotos de tu negocio»")],
  },
  {
    q: "¿Puedo subir una foto de mi menú?", quick: true, menu: true,
    k: ["foto del menu", "foto de la carta", "foto de mi menu", "menu en papel", "carta en papel", "pasar el menu", "subir el menu", "escanear", "muchos productos"],
    a: "Sí. Al crear tu página (paso 2) o en tu panel, en «Editar menú», toca «Tómale una foto» a tu carta. Sacamos los productos con nombre y precio, y tú los revisas antes de guardarlos.",
  },
  {
    q: "¿Para qué sirve el código QR?",
    k: ["qr", "codigo", "imprimir", "mesa", "afiche"],
    a: "En tu panel (plan Plus o Premium), toca «Descargar afiche»: te damos un afiche listo para imprimir con tu nombre y un QR que abre tu página. Pégalo en el mostrador, las mesas o tus bolsas.",
    img: [pic("qr", "En tu panel, el botón «Descargar afiche»")],
  },
  {
    q: "¿Cómo cambio el horario o los domicilios?",
    k: ["horario", "hora", "abro", "cierro", "abierto", "cerrado", "domicilio", "domicilios", "direccion", "ubicacion"],
    a: "El horario, la dirección y los domicilios se ponen al crear tu página. Para cambiarlos después, escríbenos por WhatsApp. La etiqueta «Abierto/Cerrado» se calcula sola con tu horario.",
  },
  {
    q: "¿Cómo publico un evento o promoción?", quick: true,
    k: ["evento", "eventos", "promocion", "promo", "oferta", "publicar", "publico", "vida local", "vida en", "anunciar", "noticia", "fiesta", "musica"],
    a: "En tu panel (con tu PIN) baja a «Vida en tu municipio» y toca «Publicar un evento o plan». Sale al instante en Vida local con enlace a tu página. Gratis: 1 a la vez · Plus: 5 · Premium: 20.",
    img: [pic("vida", "En tu panel, «Publicar un evento o plan»")],
  },
  {
    q: "¿Puedo poner mi página web?",
    k: ["pagina web", "sitio web", "mi web", "website", "dominio"],
    a: "Sí, con los planes Plus y Premium. En tu panel, en «Tu página web», escribe la dirección (por ejemplo minegocio.com) y sale como botón «Página web» en tu perfil.",
  },
  {
    q: "¿Cómo aparezco primero?",
    k: ["primero", "destacar", "arriba", "visibilidad", "mas visitas", "aparecer", "posicion"],
    a: "Con el plan Premium tu negocio sale primero en tu categoría y en el carrusel «Los favoritos de la ciudad».",
    link: { href: "/comerciantes#planes", label: "Ver plan Premium" },
  },
  {
    q: "¿Cómo gano puntos refiriendo negocios?",
    k: ["referido", "referidos", "referir", "recomendar", "invitar", "puntos", "premio", "premios", "canjear", "codigo de referido"],
    a: `En tu panel encuentras tu código y tu link para invitar. Ganas ${REFERRAL_POINTS.signup} puntos por cada negocio que cree su página con tu código y ${REFERRAL_POINTS.paid} más cuando pague su plan. Cambia tus puntos por meses de plan gratis: ${PRIZES.map((x) => `${x.name} (${x.points} pts)`).join(", ")}.`,
    img: [pic("puntos", "En tu panel, tu código y el botón para compartirlo por WhatsApp")],
  },
];

const GREETING = ["hola", "buenas", "buenos dias", "buen dia", "saludos", "que tal", "gracias"];

/** Busca la mejor respuesta para lo que escribió el comerciante. */
export function answer(text: string, menuReader = false) {
  const t = ` ${normalize(text)} `;
  let best: (typeof FAQ)[number] | null = null;
  let score = 0;
  for (const f of FAQ) {
    if (f.menu && !menuReader) continue;
    const s = f.k.reduce((n, k) => n + (t.includes(k) ? k.length : 0), 0);
    if (s > score) { score = s; best = f; }
  }
  if (!best && GREETING.some((g) => t.includes(` ${g}`))) {
    return {
      q: "saludo",
      k: [],
      a: t.includes("gracias") ? "¡Con gusto! 😊 Si tienes otra pregunta, aquí estoy." : "¡Hola! 😊 Cuéntame qué necesitas: crear tu página, cambiar precios, pagar tu plan…",
    };
  }
  return best;
}

const HELLO: Msg = { from: "bot", text: "¡Hola! 👋 Soy el asistente de Plaza Local. Escríbeme tu pregunta o toca una de abajo." };

/** Páginas donde aparece: las del comerciante (planes, crear y su panel). */
const showOn = (p: string) => p.startsWith("/comerciantes") || p.startsWith("/crear") || /^\/negocio\/[^/]+\/admin/.test(p);

export function SupportChat({ whatsapp, menuReader = false }: { whatsapp: string; menuReader?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([HELLO]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, typing, open]);

  if (!showOn(path)) return null;

  const slug = path.match(/^\/negocio\/([^/]+)\/admin/)?.[1];
  const context = slug ? `Mi negocio: ${slug}` : `Estoy en: ${path}`;
  const waLink = (body: string) =>
    `https://wa.me/${waNumber(whatsapp)}?text=${encodeURIComponent(`Hola, necesito ayuda con Plaza Local.\n${body}\n(${context})`)}`;

  function ask(f: (typeof FAQ)[number]) {
    setMsgs((m) => [...m, { from: "me", text: f.q }]);
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { from: "bot", text: f.a, link: f.link, img: f.img }]);
    }, 650);
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    setMsgs((m) => [...m, { from: "me", text: t }]);
    setTyping(true);
    const f = answer(t, menuReader);
    const human: Msg["link"] = whatsapp ? { href: waLink(t), label: "Hablar con una persona por WhatsApp", external: true } : undefined;
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [
        ...m,
        f
          ? { from: "bot", text: f.a, link: f.link, img: f.img }
          : {
              from: "bot",
              text: whatsapp
                ? "Mmm, esa no la sé todavía 🤔. Te paso con una persona del equipo: tu pregunta ya va escrita."
                : "Mmm, esa no la sé todavía 🤔. Prueba con una de las preguntas de abajo.",
              link: human,
            },
        ...(f && f.q !== "saludo" && human ? [{ from: "bot" as const, text: "¿Te sirvió? Si no, escríbeme de otra forma o habla con una persona.", link: human }] : []),
      ]);
    }, 700);
  }

  return (
    <div className={`sup${open ? " open" : ""}`}>
      {open && (
        <section className="sup-panel" role="dialog" aria-label="Chat de soporte">
          <header>
            <span className="sup-av" aria-hidden="true">💬</span>
            <span>
              <b>Soporte Plaza Local</b>
              <small><i className="dot" aria-hidden="true" /> Asistente en línea · responde al instante</small>
            </span>
            <button type="button" aria-label="Cerrar chat" onClick={() => setOpen(false)}>✕</button>
          </header>
          <div className="sup-body" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`sup-msg ${m.from}`}>
                {m.text}
                {m.img?.map((im) => (
                  <a key={im.src} className="sup-img" href={im.src} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.src} alt={im.alt} loading="lazy" />
                    <small>{im.alt}</small>
                  </a>
                ))}
                {m.link &&
                  (m.link.external ? (
                    <a className="sup-link wa" href={m.link.href} target="_blank" rel="noopener noreferrer">
                      {m.link.label} →
                    </a>
                  ) : (
                    <Link className="sup-link" href={m.link.href} onClick={() => setOpen(false)}>
                      {m.link.label} →
                    </Link>
                  ))}
              </div>
            ))}
            {typing && (
              <div className="sup-msg bot typing" aria-label="Escribiendo">
                <i /><i /><i />
              </div>
            )}
            <div className="sup-quick">
              {FAQ.filter((f) => f.quick && (!f.menu || menuReader)).map((f) => (
                <button key={f.q} type="button" onClick={() => ask(f)}>{f.q}</button>
              ))}
            </div>
            <div ref={end} />
          </div>
          <form className="sup-input" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ej: ¿cómo cambio mis precios?"
              aria-label="Escribe tu pregunta"
              maxLength={500}
            />
            <button type="submit" className="btn hot" aria-label="Enviar">➤</button>
          </form>
        </section>
      )}
      <button type="button" className="sup-fab" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "✕" : "💬"}
        {!open && <span>¿Necesitas ayuda?</span>}
      </button>
    </div>
  );
}
