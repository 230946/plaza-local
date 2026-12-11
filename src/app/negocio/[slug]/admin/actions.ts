"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { checkPin, grantOwner, isOwner, revokeOwner } from "@/lib/auth";
import { onlyDigits } from "@/lib/format";
import { redirect } from "next/navigation";
import { limitsOf, PAY_OPTIONS } from "@/lib/constants";
import { activatePayment, boldKeys, canSimulatePayments, newOrderId } from "@/lib/payments";

export type PinState = { error?: string };

// Límite simple de intentos por negocio (en memoria del servidor)
const attempts = new Map<string, { n: number; until: number }>();

export async function unlock(slug: string, _prev: PinState, fd: FormData): Promise<PinState> {
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, pinHash: true } });
  if (!b) return { error: "Negocio no encontrado." };
  const a = attempts.get(b.id);
  if (a && a.n >= 5 && a.until > Date.now()) return { error: "Demasiados intentos. Espera 10 minutos." };
  const pin = onlyDigits(String(fd.get("pin") ?? ""));
  if (!(await checkPin(pin, b.pinHash))) {
    const n = (a && a.until > Date.now() ? a.n : 0) + 1;
    attempts.set(b.id, { n, until: Date.now() + 10 * 60 * 1000 });
    return { error: "PIN incorrecto." };
  }
  attempts.delete(b.id);
  await grantOwner(b.id);
  revalidatePath(`/negocio/${slug}/admin`);
  return {};
}

async function ownBusiness(slug: string) {
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true } });
  if (!b || !(await isOwner(b.id))) throw new Error("No autorizado");
  return b.id;
}

function refresh(slug: string) {
  revalidatePath(`/negocio/${slug}/admin`);
  revalidatePath(`/negocio/${slug}/admin/pagar`);
  revalidatePath(`/negocio/${slug}`);
}

export async function lock(slug: string) {
  const id = await ownBusiness(slug).catch(() => null);
  if (id) await revokeOwner(id);
  revalidatePath(`/negocio/${slug}/admin`);
}

export async function setPrice(slug: string, productId: string, price: number) {
  const businessId = await ownBusiness(slug);
  if (!Number.isInteger(price) || price <= 0 || price > 100_000_000) return;
  await prisma.product.updateMany({ where: { id: productId, businessId }, data: { price } });
  refresh(slug);
}

export async function setAvailable(slug: string, productId: string, available: boolean) {
  const businessId = await ownBusiness(slug);
  await prisma.product.updateMany({ where: { id: productId, businessId }, data: { available } });
  refresh(slug);
}

export async function removeProduct(slug: string, productId: string) {
  const businessId = await ownBusiness(slug);
  await prisma.product.deleteMany({ where: { id: productId, businessId } });
  refresh(slug);
}

/**
 * El dueño elige cómo pagar: se guarda la solicitud y se abre el link de pago.
 * No activa el plan: eso pasa cuando se confirma el pago.
 */
export async function payPlan(slug: string, optionId: string) {
  const businessId = await ownBusiness(slug);
  const opt = PAY_OPTIONS.find((o) => o.id === optionId);
  if (!opt) return;
  const keys = boldKeys();
  if (!keys && !canSimulatePayments()) redirect(`/negocio/${slug}/admin/pagar?sinpago=1`);

  const orderId = newOrderId();
  await prisma.$transaction([
    prisma.payment.create({ data: { orderId, businessId, option: opt.id, plan: opt.plan, period: opt.period, amount: opt.amount } }),
    prisma.business.update({ where: { id: businessId }, data: { requestedPlan: opt.plan, requestedPeriod: opt.period } }),
  ]);
  refresh(slug);
  redirect(`/negocio/${slug}/admin/pagar/checkout?orden=${orderId}`);
}

/** Solo en desarrollo y sin llaves de Bold: hace de cuenta que Bold aprobó el pago (usa la misma activación que el real). */
export async function approveSimulatedPayment(slug: string, orderId: string) {
  if (!canSimulatePayments() || boldKeys()) throw new Error("El pago simulado solo existe en desarrollo y sin llaves de Bold.");
  const businessId = await ownBusiness(slug);
  const pay = await prisma.payment.findUnique({ where: { orderId }, select: { businessId: true } });
  if (pay?.businessId !== businessId) return;
  await activatePayment(orderId);
  refresh(slug);
  redirect(`/negocio/${slug}/admin?pagado=1`);
}

export async function addProduct(slug: string, fd: FormData) {
  const businessId = await ownBusiness(slug);
  const name = String(fd.get("name") ?? "").trim().slice(0, 50);
  const price = parseInt(onlyDigits(String(fd.get("price") ?? "")), 10);
  if (!name || !price) return;
  const b = await prisma.business.findUnique({ where: { id: businessId }, select: { plan: true, trialEndsAt: true, planUntil: true, _count: { select: { products: true } } } });
  const max = b ? limitsOf(b).maxProducts : 0;
  if (max !== null && (b?._count.products ?? 0) >= max) return;
  const last = await prisma.product.findFirst({ where: { businessId }, orderBy: { position: "desc" }, select: { position: true } });
  await prisma.product.create({
    data: {
      businessId, name, price: Math.min(price, 100_000_000),
      section: String(fd.get("section") ?? "").trim().slice(0, 30) || "Menú",
      description: String(fd.get("description") ?? "").trim().slice(0, 80),
      position: (last?.position ?? -1) + 1,
    },
  });
  refresh(slug);
}
