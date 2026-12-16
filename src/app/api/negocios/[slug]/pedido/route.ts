/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { limitsOf } from "@/lib/constants";

/** Registra que un cliente envió un pedido a WhatsApp (para las estadísticas del dueño). */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = (await req.json().catch(() => null)) as { items?: { id?: unknown; qty?: unknown }[] } | null;
  const items = (body?.items ?? [])
    .filter((i) => typeof i.id === "string" && Number.isInteger(i.qty) && (i.qty as number) > 0 && (i.qty as number) <= 99)
    .slice(0, 100) as { id: string; qty: number }[];

  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, plan: true, trialEndsAt: true, planUntil: true } });
  if (!b || items.length === 0) return NextResponse.json({ ok: false }, { status: 400 });
  // El carrito es del plan Plus en adelante: sin él no hay pedidos que contar
  if (!limitsOf(b).cart) return NextResponse.json({ ok: false }, { status: 403 });

  await prisma.$transaction([
    prisma.business.update({ where: { id: b.id }, data: { orders: { increment: 1 } } }),
    ...items.map((i) =>
      prisma.product.updateMany({ where: { id: i.id, businessId: b.id }, data: { hits: { increment: i.qty } } }),
    ),
  ]);
  return NextResponse.json({ ok: true });
}
