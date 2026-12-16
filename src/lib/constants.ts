/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/** Días de plan Plus gratis al crear la página. */
export const TRIAL_DAYS = 30;
/** Montaje opcional: armamos la página por el comerciante (pago único). */
export const SETUP_PRICE = "$99.900";

export const ZONES = ["Girardot", "Flandes", "Ricaurte", "Melgar"] as const;
/** Tipos de publicación de "Vida en el municipio". */
export const POST_KINDS = ["Noticias", "Eventos", "Planes"] as const;
/** Lo que publican los comerciantes (las noticias quedan para el administrador). */
export const MERCHANT_POST_KINDS = ["Eventos", "Planes"] as const;
export const POST_KIND_ICON: Record<string, string> = { Noticias: "📰", Eventos: "🎉", Planes: "🌴" };

/** Cookie donde se recuerda el municipio que eligió el cliente ("todas" = sin filtro). */
export const ZONE_COOKIE = "pl_zona";
/** "Girardot, Flandes, Ricaurte y Melgar" (para textos). */
export const ZONES_TEXT = `${ZONES.slice(0, -1).join(", ")} y ${ZONES[ZONES.length - 1]}`;

export const CATEGORIES = [
  "Comidas",
  "Antojos",
  "Bares",
  "Hoteles",
  "Panadería",
  "Supermercados",
  "Ferretería",
  "Talleres",
  "Droguería",
  "Peluquerías",
  "Barberías",
  "Ropa",
  "Mascotas",
  "Tecnología",
  "Otros sitios de interés",
] as const;

/** Categoría que agrupa lo que no encaja en las demás (y negocios con una categoría que ya no existe). */
export const OTHER_CATEGORY = "Otros sitios de interés";

/** Categoría para mostrar y filtrar: si no está en la lista, cuenta como «Otros sitios de interés». */
export const categoryOf = (c: string) => ((CATEGORIES as readonly string[]).includes(c) ? c : OTHER_CATEGORY);

/** Nombre corto para etiquetas (tarjetas, perfil). */
export const categoryLabel = (c: string) => (categoryOf(c) === OTHER_CATEGORY ? "Sitio de interés" : c);

/** Emoji de cada categoría (botones de filtro del directorio). */
export const CATEGORY_ICON: Record<string, string> = {
  Comidas: "🍽️",
  Antojos: "🍦",
  Bares: "🍹",
  Hoteles: "🏨",
  Panadería: "🥐",
  Supermercados: "🛒",
  Ferretería: "🔧",
  Talleres: "🛠️",
  Droguería: "💊",
  Peluquerías: "💇‍♀️",
  Barberías: "💈",
  Ropa: "👕",
  Mascotas: "🐾",
  Tecnología: "📱",
  "Otros sitios de interés": "📍",
};

export const CATEGORY_COLORS: Record<string, string> = {
  Comidas: "#e0453a",
  Antojos: "#e8357a",
  Bares: "#7a1f3d",
  Hoteles: "#0e7c86",
  Panadería: "#d98a1f",
  Supermercados: "#c2410c",
  Ferretería: "#0b3d5c",
  Talleres: "#4a5563",
  Droguería: "#1f9d55",
  Peluquerías: "#b0367c",
  Barberías: "#1e3a5f",
  Ropa: "#8e3ab8",
  Mascotas: "#6b4fd1",
  Tecnología: "#1d6fa5",
  "Otros sitios de interés": "#5b6472",
};

export const SECTION_SUGGESTIONS = [
  "Entradas",
  "Platos fuertes",
  "Hamburguesas",
  "Bebidas",
  "Adiciones",
  "Postres",
];

export type PlanId = "vitrina" | "local" | "destacado";

export const PLANS: {
  id: PlanId; name: string; price: string; period: string; extra?: string; highlight?: boolean; cta: string; features: string[];
}[] = [
  {
    id: "vitrina",
    name: "Gratis",
    price: "$0",
    period: "/ mes",
    cta: "Empezar gratis",
    features: ["Página con logo y portada", "Botones de WhatsApp, llamada y mapa", "Hasta 10 productos y 3 fotos", "Cuántas personas ven tu página", "1 evento o plan en Vida local"],
  },
  {
    id: "local",
    name: "Plus",
    cta: `Probar ${TRIAL_DAYS} días gratis`,
    price: "$55.900",
    period: "/ mes",
    extra: "o $559.000 al año (2 meses gratis)",
    highlight: true,
    features: [
      "Menú con secciones, descripciones y QR",
      "Enlaces a tu Facebook, Instagram, TikTok y página web",
      "Productos ilimitados y hasta 40 fotos",
      "Pedidos con carrito a WhatsApp",
      "Estadísticas de pedidos y lo más pedido",
      "Hasta 5 eventos o planes en Vida local",
    ],
  },
  {
    id: "destacado",
    name: "Premium",
    price: "$79.900",
    period: "/ mes",
    cta: "Elegir Premium",
    features: ["Todo lo del plan Plus", "Primero en su categoría y en el inicio", "Banner en temporada y puentes festivos", "Hasta 20 eventos o planes en Vida local"],
  },
];

export type PlanLimits = {
  /** Productos que ve el público (null = sin límite). */
  maxProducts: number | null;
  /** Fotos de galería que ve el público (null = sin límite). */
  maxPhotos: number | null;
  /** Menú agrupado por secciones y con descripciones. */
  sections: boolean;
  /** Carrito con el pedido armado para WhatsApp. */
  cart: boolean;
  /** Estadísticas de visitas y pedidos en el panel. */
  stats: boolean;
  /** Código QR descargable en el panel. */
  qr: boolean;
  /** Enlaces a Facebook, Instagram, TikTok y página web en la página y la tarjeta (Gratis: solo WhatsApp, llamada y mapa). */
  social: boolean;
  /** Primero en su categoría y en el inicio. */
  featured: boolean;
  /** Publicaciones visibles a la vez en «Vida en el municipio». */
  maxPosts: number;
};

/**
 * Qué incluye cada plan. Es la única fuente de verdad: la página del negocio, el panel y la API consultan aquí.
 * Los límites se aplican al mostrar: nada se borra, así al subir de plan todo aparece de inmediato.
 */
export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  vitrina: { maxProducts: 10, maxPhotos: 3, sections: false, cart: false, stats: false, qr: false, social: false, featured: false, maxPosts: 1 },
  local: { maxProducts: null, maxPhotos: null, sections: true, cart: true, stats: true, qr: true, social: true, featured: false, maxPosts: 5 },
  destacado: { maxProducts: null, maxPhotos: null, sections: true, cart: true, stats: true, qr: true, social: true, featured: true, maxPosts: 20 },
};

export const isPlanId = (v: unknown): v is PlanId => PLANS.some((p) => p.id === v);
export const planLimits = (plan: string): PlanLimits => PLAN_LIMITS[isPlanId(plan) ? plan : "vitrina"];
export const planName = (plan: string) => PLANS.find((p) => p.id === plan)?.name ?? "Gratis";

/** Opciones de la pantalla "Pagar mi plan". amount es lo que se cobra en Bold (pesos, sin decimales). */
export type PayOption = { id: string; plan: PlanId; period: "mes" | "año"; months: number; name: string; amount: number; price: string; note: string };
export const PAY_OPTIONS: PayOption[] = [
  { id: "local-mes", plan: "local", period: "mes", months: 1, name: "Plus mensual", amount: 55_900, price: "$55.900", note: "Pagas mes a mes" },
  { id: "local-anual", plan: "local", period: "año", months: 12, name: "Plus anual", amount: 559_000, price: "$559.000", note: "Un solo pago al año: 2 meses gratis" },
  { id: "destacado-mes", plan: "destacado", period: "mes", months: 1, name: "Premium mensual", amount: 79_900, price: "$79.900", note: "Todo lo de Plus y primero en tu categoría" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
export const trialEnd = (from = new Date()) => new Date(from.getTime() + TRIAL_DAYS * DAY_MS);

type PlanState = { plan: string; trialEndsAt?: Date | null; planUntil?: Date | null };
const inTrial = (b: PlanState, now = new Date()) => b.plan === "vitrina" && !!b.trialEndsAt && b.trialEndsAt > now;
/** Un plan pagado vale mientras no pase planUntil (vacío = sin vencimiento, para los activados a mano). */
const paidActive = (b: PlanState, now = new Date()) => b.plan !== "vitrina" && isPlanId(b.plan) && (!b.planUntil || b.planUntil > now);
/** El plan pagado ya venció (tenía fecha y pasó). */
export const planExpired = (b: PlanState, now = new Date()) => b.plan !== "vitrina" && !!b.planUntil && b.planUntil <= now;

/**
 * El plan que el negocio tiene hoy: el pagado mientras no venza, o Plus durante la prueba gratis; si no, Gratis (id "vitrina").
 * Úsalo siempre en lugar de b.plan.
 */
export const effectivePlan = (b: PlanState, now = new Date()): PlanId =>
  paidActive(b, now) ? (b.plan as PlanId) : inTrial(b, now) ? "local" : "vitrina";
export const limitsOf = (b: PlanState, now = new Date()) => PLAN_LIMITS[effectivePlan(b, now)];
/** Días que le quedan a la prueba (0 si no está en prueba). */
export const trialDaysLeft = (b: PlanState, now = new Date()) =>
  inTrial(b, now) ? Math.ceil((b.trialEndsAt!.getTime() - now.getTime()) / DAY_MS) : 0;

/** Programa de referidos: puntos que gana un negocio por cada negocio que llega con su código. */
export const REFERRAL_POINTS = {
  /** Cuando el referido crea su página con el código. */
  signup: 10,
  /** Bono extra cuando el referido paga su primer plan. */
  paid: 20,
} as const;

/** Premios que se canjean con puntos desde el panel del dueño. */
export type Prize = { id: string; name: string; points: number; plan: Exclude<PlanId, "vitrina">; months: number };
export const PRIZES: Prize[] = [
  { id: "local-1m", name: "1 mes de plan Plus", points: 50, plan: "local", months: 1 },
  { id: "destacado-1m", name: "1 mes de plan Premium", points: 80, plan: "destacado", months: 1 },
];

/** Recorta una lista al límite del plan (null = sin límite). */
export const capTo = <T,>(xs: T[], max: number | null) => (max === null ? xs : xs.slice(0, max));
