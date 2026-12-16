/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { NextResponse } from "next/server";
import { activatePayment, rejectPayment, validWebhookSignature } from "@/lib/payments";

/**
 * Webhook de Bold: avisa cuando una venta se aprueba o rechaza, aunque el dueño cierre la página de pago.
 * Configúralo en Bold (Integraciones → Webhooks) con https://TU-DOMINIO/api/bold/webhook. No llega a localhost.
 * Bold exige responder 200 en menos de 2 segundos y puede reenviar el mismo evento: activatePayment es idempotente.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!validWebhookSignature(raw, req.headers.get("x-bold-signature"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let ev: { type?: string; data?: { payment_id?: string; metadata?: { reference?: string }; amount?: { total?: number } } };
  try {
    ev = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const orderId = ev.data?.metadata?.reference;
  if (orderId) {
    if (ev.type === "SALE_APPROVED") {
      await activatePayment(orderId, { paidTotal: ev.data?.amount?.total, boldPaymentId: ev.data?.payment_id });
    } else if (ev.type === "SALE_REJECTED") {
      await rejectPayment(orderId);
    }
  }
  return NextResponse.json({ ok: true });
}
