/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/**
 * Buscador del inicio. Se hace en el servidor sobre los negocios del municipio (son pocos), no en la base de datos,
 * para que no importen las tildes ni las mayúsculas, encuentre singular y plural y entienda sinónimos comunes.
 * Cada palabra buscada tiene que aparecer en el negocio (nombre, frase, descripción, categoría, barrio o productos).
 */

/** Minúsculas, sin tildes y solo letras y números separados por un espacio. */
export const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Raíz sencilla para singular y plural: «panes» y «pan», «postres» y «postre», «hamburguesas» y «hamburguesa». */
const stem = (w: string) => (w.length > 3 ? w.replace(/s$/, "").replace(/e$/, "") : w);

const STOP = new Set(["de", "del", "la", "las", "el", "los", "en", "y", "con", "para", "un", "una", "unos", "unas", "a", "al", "o", "por", "que", "me", "mi"]);

/** Palabras que se buscan como lo mismo. Pueden ser de varias palabras («perro caliente»). */
const SYNONYMS: string[][] = [
  ["hamburguesa", "burger", "burguer", "hamburguer"],
  ["pizza", "pizzeria"],
  ["perro caliente", "hot dog", "hotdog"],
  ["salchipapa", "salchipapas"],
  ["gaseosa", "refresco", "soda"],
  ["jugo", "zumo", "batido"],
  ["helado", "heladeria"],
  ["pan", "panaderia", "pasteleria"],
  ["torta", "ponque", "pastel", "pasteleria"],
  ["pollo asado", "asadero"],
  ["cerveza", "pola"],
  ["cafe", "tinto", "cafeteria"],
  ["almuerzo", "corrientazo", "menu del dia", "ejecutivo"],
  ["drogueria", "farmacia", "medicamento", "remedio"],
  ["peluqueria", "salon de belleza", "estetica"],
  ["barberia", "barbero"],
  ["ferreteria", "herramienta"],
  ["taller", "mecanico", "mecanica"],
  ["mascota", "veterinaria", "pet"],
  ["celular", "telefono", "tecnologia", "computador"],
  ["ropa", "boutique", "prenda"],
  ["hotel", "hospedaje", "alojamiento", "hostal"],
  ["supermercado", "minimercado", "mercado", "autoservicio"],
].map((g) => g.map(plain));

/** Una palabra (o frase) buscada con sus sinónimos: basta que una de las opciones aparezca. Cada opción son raíces. */
type Term = string[][];

export function parseQuery(q: string): Term[] {
  const words = plain(q).split(" ").filter((w) => w && !STOP.has(w));
  const terms: Term[] = [];
  for (let i = 0; i < words.length; i++) {
    // Primero las frases de dos palabras que son sinónimos («perro caliente», «pollo asado»)
    const two = i + 1 < words.length ? `${words[i]} ${words[i + 1]}` : "";
    const group2 = two && SYNONYMS.find((g) => g.some((x) => stem2(x) === stem2(two)));
    if (group2) {
      terms.push(group2.map((x) => x.split(" ").map(stem)));
      i++;
      continue;
    }
    const w = words[i];
    const group = SYNONYMS.find((g) => g.some((x) => !x.includes(" ") && stem(x) === stem(w)));
    terms.push(group ? group.map((x) => x.split(" ").map(stem)) : [[stem(w)]]);
  }
  return terms;
}

const stem2 = (phrase: string) => phrase.split(" ").map(stem).join(" ");

/** Raíces de un texto, para buscar en él. */
export const tokensOf = (...texts: (string | null | undefined)[]) =>
  new Set(plain(texts.filter(Boolean).join(" ")).split(" ").filter(Boolean).map(stem));

/** ¿La raíz buscada está en el texto? Igual, o como comienzo de palabra si tiene 4 letras o más («pizz» → «pizzeria»). */
const has = (tokens: Set<string>, s: string) => {
  if (tokens.has(s)) return true;
  if (s.length < 4) return false;
  for (const t of tokens) if (t.startsWith(s)) return true;
  return false;
};

/** ¿Cumple todas las palabras buscadas? Una opción de varias palabras necesita todas sus palabras. */
export const matches = (terms: Term[], tokens: Set<string>) =>
  terms.every((options) => options.some((words) => words.every((w) => has(tokens, w))));
