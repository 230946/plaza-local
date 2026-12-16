/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import { randomInt } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { PRIZES, REFERRAL_POINTS } from "./constants";
import { addMonths } from "./format";

/**
 * Programa de referidos.
 * Cada negocio tiene un código (ej. ASAD7K2). Quien crea su página con ese código suma puntos al que lo invitó,
 * y otro bono cuando paga su primer plan. Los puntos se canjean por meses de plan desde el panel del dueño.
 */

// Sin 0/O ni 1/I/L para que el código se pueda dictar por teléfono sin confusiones
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Normaliza lo que escribe la persona: mayúsculas, sin espacios ni guiones. */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

function newCode(name: string) {
  const letters = name.toUpperCase().normalize("NFD").replace(/[^A-Z]/g, "").replace(/[OIL]/g, "").slice(0, 4).padEnd(4, "X");
  let tail = "";
  for (let i = 0; i < 3; i++) tail += ALPHABET[randomInt(ALPHABET.length)];
  return letters + tail;
}

/** El código del negocio; lo crea si aún no tiene (los negocios anteriores al programa lo reciben al abrir su panel). */
export async function ensureReferralCode(b: { id: string; name: string; referralCode: string | null }) {
  if (b.referralCode) return b.referralCode;
  for (let i = 0; i < 8; i++) {
    const code = newCode(b.name);
    try {
      const r = await prisma.business.updateMany({ where: { id: b.id, referralCode: null }, data: { referralCode: code } });
      if (r.count) return code;
      // Otra petición le asignó código al mismo tiempo: usar ese
      const again = await prisma.business.findUnique({ where: { id: b.id }, select: { referralCode: true } });
      if (again?.referralCode) return again.referralCode;
    } catch (e) {
      // Código repetido con otro negocio: probar otro
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new Error("No se pudo generar el código de referido.");
}

export async function findReferrer(code: string) {
  const c = cleanCode(code);
  if (!c) return null;
  return prisma.business.findUnique({ where: { referralCode: c }, select: { id: true, name: true, whatsapp: true } });
}

/**
 * Da puntos al que refirió. Cada referido da puntos una sola vez por motivo (lo asegura el índice único),
 * así un pago que llega dos veces o un reintento no suma doble.
 */
export async function awardReferral(
  tx: Prisma.TransactionClient,
  referrerId: string,
  referred: { id: string; name: string },
  reason: "referido" | "referido-pago",
) {
  const points = reason === "referido" ? REFERRAL_POINTS.signup : REFERRAL_POINTS.paid;
  const note = reason === "referido" ? `${referred.name} creó su página con tu código` : `${referred.name} pagó su plan`;
  const { count } = await tx.pointEntry.createMany({
    data: [{ businessId: referrerId, points, reason, note, refBusinessId: referred.id }],
    skipDuplicates: true,
  });
  if (count) await tx.business.update({ where: { id: referrerId }, data: { points: { increment: points } } });
  return count ? points : 0;
}

export const REDEEM_ERRORS = {
  "no-existe": "Ese premio no existe.",
  "sin-vencimiento": "Tu plan no tiene fecha de vencimiento: no necesitas canjear.",
  "tiene-destacado": "Ya tienes Premium: canjea un mes de Premium para sumarle tiempo.",
  "faltan-puntos": "Aún no te alcanzan los puntos para ese premio.",
} as const;
export type RedeemError = keyof typeof REDEEM_ERRORS;
export type RedeemResult = { ok: true; until: Date } | { ok: false; error: RedeemError };

/**
 * Canjea un premio: descuenta los puntos y activa el plan por los meses del premio.
 * Si ya tiene ese plan (pagado o en prueba), el tiempo se suma al que le quedaba.
 */
export async function redeemPrize(businessId: string, prizeId: string): Promise<RedeemResult> {
  const prize = PRIZES.find((p) => p.id === prizeId);
  if (!prize) return { ok: false, error: "no-existe" };

  return prisma.$transaction(async (tx): Promise<RedeemResult> => {
    const b = await tx.business.findUnique({ where: { id: businessId }, select: { plan: true, planUntil: true, trialEndsAt: true } });
    if (!b) return { ok: false, error: "no-existe" };

    const now = new Date();
    const paidActive = b.plan !== "vitrina" && (!b.planUntil || b.planUntil > now);
    if (paidActive && !b.planUntil) return { ok: false, error: "sin-vencimiento" };
    if (paidActive && b.plan === "destacado" && prize.plan === "local")
      return { ok: false, error: "tiene-destacado" };

    // Descuenta solo si alcanza (a prueba de dos clics seguidos)
    const paidPoints = await tx.business.updateMany({ where: { id: businessId, points: { gte: prize.points } }, data: { points: { decrement: prize.points } } });
    if (!paidPoints.count) return { ok: false, error: "faltan-puntos" };

    const sameRunning = paidActive && b.plan === prize.plan ? b.planUntil! : null;
    const trialRunning = !paidActive && prize.plan === "local" && b.trialEndsAt && b.trialEndsAt > now ? b.trialEndsAt : null;
    const until = addMonths(sameRunning ?? trialRunning ?? now, prize.months);

    await tx.business.update({ where: { id: businessId }, data: { plan: prize.plan, planUntil: until, trialEndsAt: null } });
    await tx.pointEntry.create({ data: { businessId, points: -prize.points, reason: "canje", note: `Canjeaste ${prize.name}` } });
    return { ok: true, until };
  });
}
