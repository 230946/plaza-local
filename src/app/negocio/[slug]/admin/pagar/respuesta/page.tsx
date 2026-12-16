/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { activatePayment, boldPaymentStatus, rejectPayment } from "@/lib/payments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resultado del pago", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

/**
 * Bold devuelve aquí al dueño con ?bold-order-id=…&bold-tx-status=…
 * No se confía en esos parámetros: el estado se pregunta a Bold con la llave de identidad.
 */
export default async function RespuestaPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const orderId = sp["bold-order-id"] ?? "";
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, slug: true } });
  if (!b) notFound();
  const pay = orderId ? await prisma.payment.findUnique({ where: { orderId } }) : null;
  const admin = `/negocio/${b.slug}/admin`;
  if (!pay || pay.businessId !== b.id) redirect(`${admin}/pagar`);
  if (pay.status === "approved") redirect(`${admin}?pagado=1`);

  const bold = await boldPaymentStatus(orderId);
  if (bold?.status === "APPROVED") {
    const r = await activatePayment(orderId, { paidTotal: bold.total, boldPaymentId: bold.paymentId });
    if (r.ok) redirect(`${admin}?pagado=1`);
  }
  if (bold && ["REJECTED", "FAILED", "VOIDED"].includes(bold.status)) await rejectPayment(orderId);

  const rejected = bold && ["REJECTED", "FAILED", "VOIDED"].includes(bold.status);
  return (
    <main className="tb">
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>{rejected ? "El pago no se aprobó" : "Estamos confirmando tu pago"}</h1>
      <div className={rejected ? "box locked" : "ok-box"}>
        {rejected
          ? "Bold no aprobó el pago y no se hizo ningún cobro. Puedes intentarlo de nuevo con otro medio de pago."
          : "Bold puede tardar unos minutos en confirmar (sobre todo con PSE). Tu plan se activa solo apenas llegue la confirmación; puedes cerrar esta página."}
      </div>
      <p className="planbox" style={{ justifyContent: "flex-start" }}>
        {rejected ? (
          <Link className="btn" href={`${admin}/pagar`}>Intentar de nuevo</Link>
        ) : (
          <Link className="btn" href={`/negocio/${b.slug}/admin/pagar/respuesta?bold-order-id=${encodeURIComponent(orderId)}`}>Revisar otra vez</Link>
        )}
        <Link className="btn ghost" href={admin}>Ir a mi panel</Link>
      </p>
      <p className="small">Referencia del pago: {orderId}</p>
    </main>
  );
}
