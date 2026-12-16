/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES, PAY_OPTIONS, PLAN_LIMITS, PLANS, PRIZES, REFERRAL_POINTS, SETUP_PRICE, TRIAL_DAYS, ZONES_TEXT } from "@/lib/constants";
import { FAQ } from "@/lib/faq";
import type { HelpContext } from "@/lib/help";

/**
 * Chat de ayuda con IA: responde lo que no está en las preguntas frecuentes.
 * Se activa solo si el servidor tiene ANTHROPIC_API_KEY (cada respuesta cuesta en la cuenta de la API).
 */

export const helpAIEnabled = () => !!process.env.ANTHROPIC_API_KEY;

const MODEL = "claude-opus-5-5";

/** Enlaces que la IA puede ofrecer (nunca inventa direcciones). */
export const AI_LINKS = {
  crear: { href: "/crear", label: "Crear mi página" },
  guia: { href: "/guia", label: "Ver la guía paso a paso" },
  planes: { href: "/comerciantes#planes", label: "Ver planes" },
} as const;
type LinkKey = keyof typeof AI_LINKS;

const WHERE: Record<HelpContext, string> = {
  "crear-0": "en «Crear mi página», paso 1 de 4 (nombre, categoría, municipio, barrio, dirección y WhatsApp)",
  "crear-1": "en «Crear mi página», paso 2 de 4 (productos y precios, o foto del menú)",
  "crear-2": "en «Crear mi página», paso 3 de 4 (logo, portada, fotos, frase, horarios, domicilios y redes)",
  "crear-3": "en «Crear mi página», paso 4 de 4 (elegir plan, crear PIN y código de quien lo invitó)",
  panel: "en el panel del dueño de su negocio",
  pagar: "en la página para pagar su plan",
  planes: "en la página de información para comerciantes (planes y preguntas)",
};

const free = PLAN_LIMITS.vitrina;
const KNOWLEDGE = `Eres el asistente de ayuda de Plaza Local (plaza.djmpos.com), el directorio de negocios de ${ZONES_TEXT} (Colombia), un proyecto de DJPOS. Hablas con dueños de negocios que quieren crear o manejar su página.

# Cómo respondes
- En español de Colombia, sencillo y cálido, tuteando. Frases cortas: máximo 4 o 5 líneas. Sin markdown (ni asteriscos ni títulos); puedes usar guiones al inicio de línea para listas cortas.
- Solo hablas de Plaza Local. Si preguntan otra cosa, dilo con amabilidad y vuelve al tema.
- Usa SOLO la información de abajo. Si no está, no la inventes: di que no lo sabes y marca persona = true para pasarlo al equipo por WhatsApp.
- Nunca prometas descuentos, precios, fechas ni funciones que no estén aquí. No pidas ni recibas el PIN, contraseñas ni datos de tarjetas.
- Marca persona = true también cuando el problema necesita que alguien revise su cuenta: olvidó el PIN, pagó y no se activó el plan, quiere borrar su página, un error que no se resuelve con los pasos, o pide hablar con una persona.
- enlace: elige el que ayude a dar el siguiente paso, o "ninguno".

# Qué es
Cada negocio tiene su página con menú o catálogo, precios, fotos, horario, ubicación en el mapa y botón de WhatsApp. Los clientes buscan por categoría, municipio, barrio o nombre, ven quién está abierto ahora, arman su pedido y le llega al WhatsApp del negocio. No cobramos comisión por ventas: el pago y la entrega se acuerdan directo con el cliente.
Categorías: ${CATEGORIES.join(", ")}.

# Crear la página (desde el celular, unos 10 minutos, en plaza.djmpos.com → «Crea tu página»)
1. Tu negocio: nombre, categoría, municipio, barrio, dirección (o una referencia como «Frente al parque») y WhatsApp del negocio. Todo obligatorio.
2. Tus productos: nombre y precio (solo números, ej. 18000), sección y descripción opcionales. Se puede tomar una foto de la carta en papel y el sistema saca los productos con precio para revisarlos. Se puede empezar con 3 o 4 productos.
3. Fotos y detalles (opcional, se puede saltar): logo, portada (horizontal), hasta 12 fotos, frase corta, «Sobre nosotros», días y horas de atención con a. m./p. m. (hasta 3 horarios, ej. uno de lunes a viernes y otro el fin de semana; con minutos de 15 en 15; si cierra después de medianoche, cuenta como el día siguiente; qué hace en los festivos de Colombia: abrir normal, con el horario del domingo o no abrir; y una casilla para correr el día de descanso si cae en festivo: abre ese día y descansa el siguiente), «Hago domicilios», Instagram, TikTok, Facebook y página web.
4. Publicar: elegir plan, crear un PIN de 4 números (lo elige el dueño; con él entra al panel) y, si otro negocio lo invitó, su código.
Si no tiene portada, se arma una con el nombre y el color de la categoría. Fotos en JPG, PNG o WebP.

# El panel del dueño
Se entra desde la página del negocio tocando «Soy el dueño» y escribiendo el PIN (o agregando /admin al final de la dirección de su página). La sesión dura 2 horas.
Ahí puede: ver su plan y días de prueba, pagar o «Seguir con el plan Gratis»; ver visitas, pedidos por WhatsApp y lo más pedido; descargar el afiche con su código QR listo para imprimir; publicar eventos o promociones en «Vida local»; ver su código para invitar y canjear puntos; cambiar logo, portada y fotos; cambiar categoría, barrio y dirección; marcar la ubicación exacta en el mapa («Ubicación exacta en el mapa»: con el botón «Estoy en mi negocio: usar mi ubicación» o pegando el enlace de Google Maps), para que el botón «Google Maps» de su página lleve justo a su puerta; cambiar horario y domicilios; editar el menú (precios, agotados con la casilla «Disponible», productos nuevos).

# Planes
${PLANS.map((p) => `- ${p.name}: ${p.price} ${p.period}${p.extra ? ` (${p.extra})` : ""}. ${p.features.join("; ")}.`).join("\n")}
Formas de pago: ${PAY_OPTIONS.map((o) => `${o.name} ${o.price} (${o.note})`).join("; ")}. Se paga en línea desde el panel con Bold (tarjeta, PSE, Nequi) y el plan se activa solo al aprobarse el pago.
Todo negocio empieza con ${TRIAL_DAYS} días del plan Plus gratis, sin tarjeta; no se cobra nada automáticamente. Si no paga, sigue en Gratis sin perder su página: con Gratis se ven ${free.maxProducts} productos y ${free.maxPhotos} fotos, lo demás queda guardado y vuelve a verse al pasar a Plus.
Si eligió Plus o Premium por error, en el panel toca «Seguir con el plan Gratis».
¿Te la montamos?: nos manda logo, fotos y menú y la creamos por él por ${SETUP_PRICE}, una sola vez (se pide por WhatsApp).
Puntos por invitar: +${REFERRAL_POINTS.signup} cuando un negocio se registra con su código y +${REFERRAL_POINTS.paid} cuando paga. Premios: ${PRIZES.map((x) => `${x.points} puntos = ${x.name}`).join("; ")}.

# Guía
Hay una guía con fotos de cada pantalla en plaza.djmpos.com/guia, que también se descarga en PDF para imprimir.

# Preguntas frecuentes (respuestas oficiales)
${FAQ.map((f) => `- ${f.q} → ${f.a}`).join("\n")}`;

const SCHEMA = {
  type: "object",
  properties: {
    respuesta: { type: "string" },
    enlace: { type: "string", enum: ["ninguno", ...Object.keys(AI_LINKS)] },
    persona: { type: "boolean" },
  },
  required: ["respuesta", "enlace", "persona"],
  additionalProperties: false,
};

export type Turn = { from: "me" | "bot"; text: string };
export type AIReply = { text: string; link?: (typeof AI_LINKS)[LinkKey]; human: boolean };

/** Pregunta a Claude. Devuelve null si falla (el chat muestra entonces la respuesta de siempre). */
export async function askHelpAI(question: string, history: Turn[], ctx: HelpContext): Promise<AIReply | null> {
  if (!helpAIEnabled()) return null;
  // La conversación empieza siempre con el comerciante y alterna; se unen mensajes seguidos del mismo lado.
  const turns: { role: "user" | "assistant"; content: string }[] = [];
  for (const t of [...history, { from: "me" as const, text: question }]) {
    const role = t.from === "me" ? "user" : "assistant";
    if (!turns.length && role === "assistant") continue;
    const last = turns[turns.length - 1];
    if (last && last.role === role) last.content += `\n${t.text}`;
    else turns.push({ role, content: t.text });
  }
  turns[turns.length - 1].content = `(La persona está ${WHERE[ctx]}.)\n${turns[turns.length - 1].content}`;

  try {
    const client = new Anthropic();
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // si el modelo declina, el servidor reintenta con su modelo de respaldo
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: [{ type: "text", text: KNOWLEDGE, cache_control: { type: "ephemeral" } }],
      messages: turns,
    });
    if (res.stop_reason !== "end_turn") return null;
    const raw = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const out = JSON.parse(raw) as { respuesta?: unknown; enlace?: unknown; persona?: unknown };
    if (typeof out.respuesta !== "string" || !out.respuesta.trim()) return null;
    const key = out.enlace as string;
    return {
      text: out.respuesta.trim().slice(0, 1200),
      link: key in AI_LINKS ? AI_LINKS[key as LinkKey] : undefined,
      human: out.persona === true,
    };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error("helpAI: error de la API", e.status, e.message);
    else console.error("helpAI:", e);
    return null;
  }
}

// Límite de preguntas (en memoria): cada respuesta cuesta en la cuenta de la API.
const PER_HOUR = 20;
const PER_DAY_TOTAL = 500;
const uses = new Map<string, number[]>();
let day = { key: "", n: 0 };

/** ¿Puede hacer otra pregunta a la IA? key = IP. Cuenta el intento si lo permite. */
export function allowHelpAI(key: string) {
  const now = Date.now();
  const today = new Date(now - 5 * 3_600_000).toISOString().slice(0, 10);
  if (day.key !== today) { day = { key: today, n: 0 }; uses.clear(); }
  if (day.n >= PER_DAY_TOTAL) return false;
  const recent = (uses.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= PER_HOUR) return false;
  recent.push(now);
  uses.set(key, recent);
  day.n++;
  return true;
}
