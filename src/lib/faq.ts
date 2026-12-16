/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { PRIZES, REFERRAL_POINTS, TRIAL_DAYS, ZONES_TEXT } from "@/lib/constants";
import { normalize } from "@/lib/format";
import type { HelpContext } from "@/lib/help";

/** Preguntas y respuestas del chat de ayuda. Las usa el chat (al instante) y la IA (como conocimiento). */

export type Img = { src: string; alt: string };
export type FaqLink = { href: string; label: string; external?: boolean };

/** Capturas de explicación (public/img/ayuda), con lo importante marcado. */
const pic = (name: string, alt: string): Img => ({ src: `/img/ayuda/${name}.webp`, alt });

/**
 * Lo que sabe el chatbot. "k" son palabras clave (sin tildes): gana la respuesta con más coincidencias.
 * "quick" = aparece como botón de pregunta rápida.
 */
/** menu: solo si la lectura de fotos del menú está activada en el servidor. */
export type Faq = { id?: string; q: string; a: string; k: string[]; quick?: boolean; link?: FaqLink; img?: Img[]; menu?: boolean };

export const FAQ: Faq[] = [
  {
    id: "crear", q: "¿Cómo creo mi página?", quick: true,
    k: ["crear", "creo", "registr", "empezar", "inscrib", "abrir", "montar", "publicar", "nueva pagina", "unirme"],
    a: "Es en 4 pasos desde el celular: datos del negocio, productos, fotos (opcional) y publicar. Toma unos 5 minutos.",
    link: { href: "/crear", label: "Crear mi página" },
    img: [pic("crear", "Paso 1 de 4 del formulario para crear tu página")],
  },
  {
    id: "precios", q: "¿Cómo cambio precios o productos?", quick: true,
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
    id: "pago", q: "¿Cómo pago mi plan?", quick: true,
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
    id: "planes", q: "¿Qué incluye cada plan?", quick: true,
    k: ["plan", "planes", "gratis", "vitrina", "plan local", "destacado", "plus", "premium", "incluye", "diferencia", "cuesta", "costo", "valor", "precio del plan", "cuanto"],
    a: `El plan Gratis no cuesta nada: botones de WhatsApp, llamada y mapa, y hasta 10 productos. Plus y Premium traen menú completo, carrito de pedidos, estadísticas, QR y enlaces a tu Instagram, TikTok, Facebook y página web. Puedes probar Plus ${TRIAL_DAYS} días gratis.`,
    link: { href: "/comerciantes#planes", label: "Ver planes" },
  },
  {
    id: "comision", q: "¿Cobran comisión?",
    k: ["comision", "porcentaje", "cobran", "descuentan", "cobra"],
    a: "No. Pagas solo tu plan fijo; lo que vendes es todo tuyo. Nunca cobramos por pedido.",
  },
  {
    id: "prueba", q: "¿Cómo funciona la prueba gratis?",
    k: ["prueba", "gratis", "trial", "dias gratis", "vence", "termina", "se acaba"],
    a: `Al crear tu página tienes ${TRIAL_DAYS} días del plan Plus completo, sin tarjeta. Si no pagas al final, tu página sigue publicada en el plan Gratis: no se borra nada.`,
  },
  {
    id: "fotos", q: "¿Cómo subo mi logo y fotos?",
    k: ["foto", "fotos", "logo", "imagen", "portada", "galeria", "subir"],
    a: "En tu panel (con tu PIN), en «Fotos de tu negocio», cambias el logo y la portada, y agregas o quitas fotos de la galería. Las fotos del celular se achican solas para que suban rápido. El plan Gratis muestra 3 fotos; Plus y Premium, hasta 40.",
    img: [pic("fotos", "En tu panel, «Fotos de tu negocio»")],
  },
  {
    id: "menu", q: "¿Puedo subir una foto de mi menú?", quick: true, menu: true,
    k: ["foto del menu", "foto de la carta", "foto de mi menu", "menu en papel", "carta en papel", "pasar el menu", "subir el menu", "escanear", "muchos productos"],
    a: "Sí. Al crear tu página (paso 2) o en tu panel, en «Editar menú», toca «Tómale una foto» a tu carta. Sacamos los productos con nombre y precio, y tú los revisas antes de guardarlos.",
  },
  {
    id: "qr", q: "¿Cómo descargo el afiche con mi QR?",
    k: ["qr", "codigo", "imprimir", "mesa", "afiche"],
    a: "En tu panel (plan Plus o Premium), toca «Descargar afiche»: te damos un afiche listo para imprimir con tu nombre y un QR que abre tu página. Pégalo en el mostrador, las mesas o tus bolsas.",
    img: [pic("qr", "En tu panel, el botón «Descargar afiche»")],
  },
  {
    id: "horario", q: "¿Cómo cambio el horario o los domicilios?",
    k: ["horario", "hora", "abro", "cierro", "abierto", "cerrado", "domicilio", "domicilios", "cambiar direccion", "cambiar la direccion", "cambiar categoria", "cambiar la categoria"],
    a: "En tu panel (con tu PIN), en «Horario y domicilios»: marcas los días, las horas y si haces domicilios. Puedes poner otro horario para el fin de semana. El barrio y la dirección se cambian en «Barrio y dirección», y la categoría en «Categoría». La etiqueta «Abierto/Cerrado» se calcula sola.",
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

// ---- Dudas de cada paso de «Crear mi página» y del panel (salen como sugerencias según dónde está la persona) ----
// ---- Qué es Plaza Local (para quien llega sin saber nada) ----
FAQ.push(
  {
    id: "quees", q: "¿Qué es Plaza Local?", quick: true,
    k: [
      "que es plaza", "que es esto", "que es esta pagina", "que es la pagina", "que es este sitio", "que es la plataforma", "que es la app",
      "de que se trata", "de que trata", "que hacen", "que ofrecen", "que venden", "a que se dedican", "quienes son", "quien es", "que es djpos",
      "como funciona plaza", "como funciona la pagina", "como funciona esto", "explicame", "no entiendo", "informacion", "mas info",
    ],
    a: `Plaza Local es el directorio de negocios de ${ZONES_TEXT}. Cada negocio tiene su propia página con su menú o catálogo, precios, fotos, horario, ubicación y botón de WhatsApp. Los clientes te encuentran buscando por categoría o por barrio, arman su pedido y te llega directo a tu WhatsApp, sin comisiones. Tú la creas desde el celular en unos 10 minutos y empiezas con ${TRIAL_DAYS} días gratis del plan Plus.`,
    link: { href: "/crear", label: "Crear mi página" },
  },
  {
    id: "sirve", q: "¿Para qué me sirve tener mi página?",
    k: ["para que sirve", "para que me sirve", "beneficio", "ventaja", "por que me conviene", "vale la pena", "por que deberia", "que gano", "me sirve", "ayuda a vender", "mas clientes", "mas ventas"],
    a: "Para que te encuentren y te pidan más fácil: los clientes ven tu menú y precios actualizados, te piden por WhatsApp con el pedido ya armado, ven cómo llegar en el mapa y si estás abierto. Además te da un enlace y un QR para compartir en tus estados, redes y en tu local, y ves cuántas personas visitan tu página.",
    link: { href: "/comerciantes", label: "Ver cómo funciona" },
  },
  {
    id: "encuentran", q: "¿Cómo me encuentran los clientes?",
    k: ["me encuentran", "encontrar", "buscar", "busqueda", "me ven", "quien entra", "quien ve"],
    a: `Los clientes entran a plaza.djmpos.com y buscan por categoría (comidas, bares, peluquerías…), por municipio, por barrio o por nombre; también ven quién está abierto ahora. Además compartes tu enlace y tu QR, y tu página puede salir en Google.`,
  },
  {
    id: "confiable", q: "¿Es confiable? ¿Quién está detrás?",
    k: ["confiable", "seguro", "es real", "estafa", "enganio", "quien esta detras", "quien lo hace", "empresa", "djpos", "contacto", "hablar con alguien"],
    a: "Plaza Local es un proyecto de DJPOS para los negocios de la región. No te pedimos tarjeta para empezar y no cobramos comisión por tus ventas: los pedidos y los pagos van directo entre tú y tu cliente. Si quieres hablar con una persona, escríbenos por WhatsApp.",
  },
  {
    id: "guia", q: "¿Hay una guía paso a paso?",
    k: ["guia", "manual", "paso a paso", "instrucciones", "tutorial", "pdf", "como se hace"],
    a: "Sí. La guía tiene fotos de cada pantalla: los 4 pasos para crear tu página, cómo usar tu panel y los planes. La puedes ver aquí o descargarla en PDF para imprimirla.",
    link: { href: "/guia", label: "Ver la guía" },
  },
  {
    id: "dir", q: "¿Qué pongo en dirección si no tengo?",
    k: ["direccion", "no tengo direccion", "sin direccion", "referencia", "barrio", "vereda", "ubicacion", "donde quedo"],
    a: "Escribe una referencia para que te encuentren, por ejemplo «Frente al parque principal» o «Al lado de la iglesia». En barrio pon el nombre de tu barrio o vereda. Después lo cambias en tu panel, en «Barrio y dirección».",
  },
  {
    id: "wa", q: "¿Por qué piden el WhatsApp?",
    k: ["por que whatsapp", "por que el whatsapp", "numero de whatsapp", "whatsapp del negocio", "celular", "telefono", "mi numero"],
    a: "Es el número donde te llegan los pedidos y donde te escriben tus clientes desde tu página. Revísalo bien: si queda mal escrito, los pedidos no te llegan.",
  },
  {
    id: "cat", q: "¿Qué categoría elijo?",
    k: ["categoria", "categorias", "no encuentro mi categoria", "rubro", "tipo de negocio"],
    a: "La que usarían tus clientes para buscarte. Si no encaja ninguna, elige «Otros sitios de interés». La puedes cambiar después en tu panel, en «Categoría».",
  },
  {
    id: "precio", q: "¿Cómo escribo el precio?",
    k: ["como escribo el precio", "escribir el precio", "precio con puntos", "puntos", "signo", "tamanos", "varios precios", "pesos"],
    a: "Solo el número, sin puntos ni signo: para $18.000 escribe 18000. Si un producto tiene varios tamaños, crea uno por cada tamaño, por ejemplo «Pizza mediana» y «Pizza grande».",
  },
  {
    id: "todos", q: "¿Tengo que subir todos mis productos?",
    k: ["todos los productos", "todos mis productos", "cuantos productos", "minimo de productos"],
    a: "No. Empieza con 3 o 4 y agrega los demás desde tu panel, en «Editar menú», cuando quieras.",
  },
  {
    id: "sinfotos", q: "¿Tengo que subir fotos ahora?",
    k: ["saltar", "subir fotos ahora", "sin fotos", "no tengo fotos", "opcional", "despues las fotos"],
    a: "No, este paso es opcional: toca «Saltar». Si no subes portada, armamos una con tu nombre y el color de tu categoría. Las fotos las agregas después en tu panel.",
  },
  {
    id: "turnos", q: "¿Cómo pongo otro horario el fin de semana?",
    k: ["fin de semana", "sabado", "domingo", "otro horario", "dos horarios", "horario diferente", "festivo", "festivos", "puente", "descanso", "medianoche", "madrugada"],
    a: "Marca los días de tu horario normal y toca «+ Agregar otro horario»: ese se lleva el sábado y el domingo, y le pones sus horas. Si cierras después de medianoche, elige la hora de cierre y te avisamos que es del día siguiente. Abajo eliges qué haces en los festivos (abrir normal, con el horario del domingo o no abrir) y si corres tu día de descanso cuando cae en festivo.",
  },
  {
    id: "conviene", q: "¿Qué plan me conviene?",
    k: ["conviene", "cual plan", "que plan", "recomiendas", "mejor plan", "cual elijo", "cual me sirve"],
    a: `Empieza con Plus: tienes ${TRIAL_DAYS} días gratis, sin tarjeta, para ver si te llegan pedidos. Si al final no pagas, sigues en Gratis sin perder tu página. Premium es para salir primero en tu categoría y destacado en el inicio.`,
    link: { href: "/comerciantes#planes", label: "Comparar planes" },
  },
  {
    id: "cobran", q: "¿Me cobran algo al crear la página?",
    k: ["me cobran", "cobran algo", "sin tarjeta", "es gratis", "tiene costo", "hay que pagar"],
    a: "No. Crear la página es gratis y no pedimos tarjeta. Solo pagas si decides quedarte con Plus o Premium, y eso lo haces desde tu panel cuando quieras.",
  },
  {
    id: "pin", q: "¿Qué es el PIN?",
    k: ["que es el pin", "para que el pin", "para que sirve el pin", "pin de 4", "elegir pin"],
    a: "Son 4 números que tú eliges para entrar a tu panel y editar tu página. Anótalo en un lugar seguro. Si lo olvidas, escríbenos desde el WhatsApp de tu negocio.",
  },
  {
    id: "equivoque", q: "Me equivoqué de plan",
    k: ["equivoque", "me equivoque", "plan equivocado", "por error", "no quiero pagar", "cancelar plan", "quitar el plan", "devolver", "devolverme"],
    a: "Tranquilo: no se cobra nada si no pagas. En tu panel, junto a tu plan, toca «Seguir con el plan Gratis» (también está en la página de pago). Tu página sigue publicada.",
  },
);

/** Preguntas sugeridas según dónde está la persona (ids de FAQ). */
export const BY_CONTEXT: Record<HelpContext, { hello: string; ids: string[] }> = {
  "crear-0": { hello: "Estás en el paso 1: los datos de tu negocio. Estas son las dudas más comunes:", ids: ["dir", "wa", "cat", "guia"] },
  "crear-1": { hello: "Estás en el paso 2: tus productos. Estas son las dudas más comunes:", ids: ["menu", "precio", "todos"] },
  "crear-2": { hello: "Estás en el paso 3: fotos y detalles. Estas son las dudas más comunes:", ids: ["sinfotos", "turnos", "fotos"] },
  "crear-3": { hello: "Estás en el último paso: elegir tu plan y tu PIN. Estas son las dudas más comunes:", ids: ["conviene", "cobran", "pin"] },
  panel: { hello: "Estás en tu panel. Esto es lo que más preguntan:", ids: ["qr", "precios", "horario", "equivoque"] },
  pagar: { hello: "Estás pagando tu plan. Esto es lo que más preguntan:", ids: ["pago", "equivoque", "comision"] },
  planes: { hello: "Estas son las dudas más comunes sobre Plaza Local:", ids: ["quees", "planes", "crear", "guia"] },
};

export const contextOf = (p: string): HelpContext =>
  p.startsWith("/crear") ? "crear-0" : /\/admin\/pagar/.test(p) ? "pagar" : /\/admin/.test(p) ? "panel" : "planes";

/** Preguntas muy generales («¿qué es?», «info»): si nada más coincide, se explica qué es Plaza Local. */
const GENERIC = ["que es", "como funciona", "plaza local", "info", "me interesa", "interesado", "interesada", "quiero saber", "cuentame", "explica", "detalles"];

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
  if (!best && GENERIC.some((g) => t.includes(g))) best = FAQ.find((f) => f.id === "quees") ?? null;
  if (!best && GREETING.some((g) => t.includes(` ${g}`))) {
    return {
      q: "saludo",
      k: [],
      a: t.includes("gracias") ? "¡Con gusto! 😊 Si tienes otra pregunta, aquí estoy." : "¡Hola! 😊 Cuéntame qué necesitas: crear tu página, cambiar precios, pagar tu plan…",
    };
  }
  return best;
}
