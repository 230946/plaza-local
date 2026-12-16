/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Lee la foto de un menú con Claude y devuelve los productos (nombre, precio, sección, descripción).
 * Se activa solo si el servidor tiene ANTHROPIC_API_KEY en el .env. Sin clave, el botón no aparece.
 */

export type MenuItem = { name: string; price: number; section: string; description: string };

export const menuReaderEnabled = () => !!process.env.ANTHROPIC_API_KEY;

const MODEL = "claude-opus-5-5";
const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_BYTES = 5 * 1024 * 1024; // límite de imagen de la API

const SCHEMA = {
  type: "object",
  properties: {
    products: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          price: { type: "integer" },
          section: { type: "string" },
          description: { type: "string" },
        },
        required: ["name", "price", "section", "description"],
        additionalProperties: false,
      },
    },
    legible: { type: "boolean" },
  },
  required: ["products", "legible"],
  additionalProperties: false,
};

const PROMPT = `Esta es la foto de la carta o lista de precios de un negocio en Colombia.
Saca cada producto que tenga precio visible y devuelve la lista en el mismo orden de la carta.

- name: nombre corto como aparece (máximo 50 caracteres). Si un producto tiene varios tamaños con precios distintos, crea uno por tamaño: "Pizza hawaiana mediana", "Pizza hawaiana grande".
- price: precio en pesos colombianos como número entero, sin puntos ni signo. "12.000", "$12.000" y "12 mil" son 12000. Si la carta escribe los precios en miles (por ejemplo "12" o "12k" junto a otros precios así), multiplica por 1000.
- section: el título de la sección donde está (por ejemplo "Hamburguesas", "Bebidas"), máximo 30 caracteres. Si no hay secciones, usa "Menú".
- description: los ingredientes o detalles que trae la carta, máximo 80 caracteres. Vacío si no hay.

No inventes productos ni precios. Omite lo que no tenga precio legible.
legible: false si la foto no es una carta o no se puede leer; en ese caso products va vacío.`;

export type ReadResult = { items: MenuItem[] } | { error: string };

export async function readMenu(file: File | null): Promise<ReadResult> {
  if (!menuReaderEnabled()) return { error: "La lectura de menús no está activada." };
  if (!file || typeof file === "string" || file.size === 0) return { error: "Elige una foto del menú." };
  const type = TYPES.find((t) => t === file.type);
  if (!type) return { error: "Usa una foto JPG, PNG o WebP." };
  if (file.size > MAX_BYTES) return { error: "La foto es muy pesada. Prueba con una más pequeña." };

  const client = new Anthropic();
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // si el modelo declina, el servidor reintenta con su modelo de respaldo
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: type, data } },
            { type: "text", text: PROMPT },
          ],
        },
      ],
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return { error: "Hay muchas fotos en fila. Intenta en un minuto." };
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("menuReader: ANTHROPIC_API_KEY no válida");
      return { error: "La lectura de menús no está disponible ahora." };
    }
    if (e instanceof Anthropic.APIError) {
      console.error("menuReader: error de la API", e.status, e.message);
      return { error: "No se pudo leer la foto. Intenta de nuevo." };
    }
    console.error("menuReader:", e);
    return { error: "No se pudo leer la foto. Intenta de nuevo." };
  }

  if (response.stop_reason === "refusal") return { error: "No se pudo leer esta foto. Prueba con otra." };
  if (response.stop_reason === "max_tokens") return { error: "La carta es muy larga para una sola foto. Toma fotos por partes." };

  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let parsed: { products?: unknown; legible?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: "No se pudo leer la foto. Intenta de nuevo." };
  }
  if (parsed.legible === false) return { error: "No encontré un menú legible en la foto. Toma la foto de frente, con buena luz." };

  const items: MenuItem[] = (Array.isArray(parsed.products) ? parsed.products : [])
    .filter((p): p is MenuItem => !!p && typeof p.name === "string" && p.name.trim() !== "" && Number.isInteger(p.price) && p.price > 0)
    .slice(0, 200)
    .map((p) => ({
      name: p.name.trim().slice(0, 50),
      price: Math.min(p.price, 100_000_000),
      section: (typeof p.section === "string" && p.section.trim() ? p.section.trim() : "Menú").slice(0, 30),
      description: (typeof p.description === "string" ? p.description.trim() : "").slice(0, 80),
    }));
  if (!items.length) return { error: "No encontré productos con precio en la foto." };
  return { items };
}

// Límite de lecturas (en memoria): cada foto cuesta en la cuenta de la API.
const PER_HOUR = 8;
const PER_DAY_TOTAL = 300;
const uses = new Map<string, number[]>();
let day = { key: "", n: 0 };

/** ¿Puede leer otra foto? key = negocio o IP. Cuenta el intento si lo permite. */
export function allowMenuRead(key: string) {
  const now = Date.now();
  const today = new Date(now - 5 * 3_600_000).toISOString().slice(0, 10);
  if (day.key !== today) day = { key: today, n: 0 };
  if (day.n >= PER_DAY_TOTAL) return false;
  const recent = (uses.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= PER_HOUR) return false;
  recent.push(now);
  uses.set(key, recent);
  day.n++;
  return true;
}
