/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { prisma } from "./db";
import { isPlanId, PAY_OPTIONS } from "./constants";
import { addMonths } from "./format";
import { awardReferral } from "./referrals";

/**
 * Pagos de planes con el Botón de pagos de Bold.
 * Documentación: https://developers.bold.co/pagos-en-linea/boton-de-pagos
 *
 * Recorrido: el dueño elige una opción → se crea un Payment "pending" con un orderId propio →
 * la página de checkout muestra el botón de Bold con el valor firmado → Bold devuelve al dueño a /pagar/respuesta
 * y además avisa por webhook → en ambos casos se confirma con Bold y se activa el plan (activatePayment).
 */

const CURRENCY = "COP";

export const boldKeys = () => {
  const apiKey = (process.env.BOLD_API_KEY ?? "").trim(); // "Llave de identidad"
  const secretKey = (process.env.BOLD_SECRET_KEY ?? "").trim(); // "Llave secreta": nunca sale del servidor
  return apiKey && secretKey ? { apiKey, secretKey } : null;
};

/** Sin llaves de Bold, en desarrollo se muestra un pago simulado para probar el recorrido. Nunca en producción. */
export const canSimulatePayments = () => process.env.NODE_ENV === "development";

/** Referencia única de la venta: solo letras, números y guiones, máximo 60 caracteres (regla de Bold). */
export const newOrderId = () => `PL-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`.toUpperCase();

/** Firma de integridad: SHA-256 de {orderId}{monto}{moneda}{llave secreta}, en hexadecimal. */
export const integritySignature = (orderId: string, amount: number, secretKey: string) =>
  createHash("sha256").update(`${orderId}${amount}${CURRENCY}${secretKey}`).digest("hex");

export const currency = CURRENCY;

/** Estado de una venta según Bold (APPROVED, REJECTED, PENDING, PROCESSING, NO_TRANSACTION_FOUND…). */
export async function boldPaymentStatus(orderId: string): Promise<{ status: string; total?: number; paymentId?: string } | null> {
  const keys = boldKeys();
  if (!keys) return null;
  try {
    const r = await fetch(`https://payments.api.bold.co/v2/payment-voucher/${encodeURIComponent(orderId)}`, {
      headers: { Authorization: `x-api-key ${keys.apiKey}` },
      cache: "no-store",
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { payment_status?: string; total?: number; transaction_id?: string };
    return { status: String(j.payment_status ?? "NO_TRANSACTION_FOUND"), total: j.total, paymentId: j.transaction_id };
  } catch {
    return null;
  }
}

/** Verifica la firma del webhook: HMAC-SHA256 (llave secreta) del cuerpo en Base64, comparado con x-bold-signature. */
export function validWebhookSignature(rawBody: string, signature: string | null) {
  const keys = boldKeys();
  if (!keys || !signature) return false;
  const expected = createHmac("sha256", keys.secretKey).update(Buffer.from(rawBody, "utf8").toString("base64")).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Marca el pago como aprobado y activa el plan. Es idempotente: si llega dos veces (respuesta + webhook) no suma dos veces.
 * Si renueva el mismo plan antes de que venza, el tiempo se suma al que le quedaba.
 */
export async function activatePayment(orderId: string, opts: { paidTotal?: number; boldPaymentId?: string } = {}) {
  return prisma.$transaction(async (tx) => {
    const pay = await tx.payment.findUnique({
      where: { orderId },
      include: { business: { select: { plan: true, planUntil: true, name: true, referredById: true } } },
    });
    if (!pay) return { ok: false as const, reason: "no-existe" };
    if (pay.status === "approved") return { ok: true as const, already: true, businessId: pay.businessId };
    if (opts.paidTotal !== undefined && opts.paidTotal !== pay.amount) return { ok: false as const, reason: "monto-distinto" };
    const opt = PAY_OPTIONS.find((o) => o.id === pay.option);
    if (!opt || !isPlanId(pay.plan)) return { ok: false as const, reason: "opcion-invalida" };

    const now = new Date();
    const b = pay.business;
    const base = b.plan === pay.plan && b.planUntil && b.planUntil > now ? b.planUntil : now;
    await tx.payment.update({ where: { id: pay.id }, data: { status: "approved", paidAt: now, boldPaymentId: opts.boldPaymentId ?? null } });
    await tx.business.update({
      where: { id: pay.businessId },
      data: { plan: pay.plan, planUntil: addMonths(base, opt.months), requestedPlan: null, requestedPeriod: null, trialEndsAt: null },
    });
    // Bono al negocio que lo refirió (solo una vez, aunque pague varias veces)
    if (b.referredById) await awardReferral(tx, b.referredById, { id: pay.businessId, name: b.name }, "referido-pago");
    return { ok: true as const, already: false, businessId: pay.businessId };
  });
}

export async function rejectPayment(orderId: string) {
  await prisma.payment.updateMany({ where: { orderId, status: "pending" }, data: { status: "rejected" } });
}
