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
import { isOwner } from "@/lib/auth";
import { PAY_OPTIONS } from "@/lib/constants";
import { boldKeys, canSimulatePayments, currency, integritySignature } from "@/lib/payments";
import { approveSimulatedPayment } from "../../actions";
import { BoldButton } from "../BoldButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pagar mi plan", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ orden?: string }> };

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { orden } = await searchParams;
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, slug: true, name: true } });
  if (!b) notFound();
  if (!(await isOwner(b.id))) redirect(`/negocio/${slug}/admin`);

  const pay = orden ? await prisma.payment.findUnique({ where: { orderId: orden } }) : null;
  const pagar = `/negocio/${b.slug}/admin/pagar`;
  if (!pay || pay.businessId !== b.id) redirect(pagar);
  if (pay.status === "approved") redirect(`/negocio/${b.slug}/admin?pagado=1`);
  const opt = PAY_OPTIONS.find((o) => o.id === pay.option);
  if (!opt) redirect(pagar);

  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const keys = boldKeys();

  return (
    <main className="tb">
      <p className="small" style={{ margin: 0 }}><Link href={pagar}>← Cambiar de plan</Link></p>
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>Confirma tu pago</h1>

      <div className="box paysum">
        <div><span className="small">Negocio</span><b>{b.name}</b></div>
        <div><span className="small">Plan</span><b>{opt.name}</b></div>
        <div><span className="small">Total</span><b>{opt.price}</b></div>
        <div><span className="small">Referencia</span><b>{pay.orderId}</b></div>
      </div>

      {keys ? (
        <div className="box" style={{ display: "grid", gap: 10, justifyItems: "start" }}>
          <p className="small" style={{ margin: 0 }}>
            Pagas en la página segura de Bold con tarjeta, PSE, Nequi o Botón Bancolombia. Al terminar vuelves aquí y tu plan se activa solo.
          </p>
          <BoldButton
            apiKey={keys.apiKey}
            orderId={pay.orderId}
            amount={pay.amount}
            currency={currency}
            signature={integritySignature(pay.orderId, pay.amount, keys.secretKey)}
            description={`Plaza Local · ${opt.name} · ${b.name}`.slice(0, 100)}
            redirectionUrl={`${site}/negocio/${b.slug}/admin/pagar/respuesta`}
            originUrl={`${site}${pagar}`}
          />
        </div>
      ) : canSimulatePayments() ? (
        <div className="box sim">
          <span className="chip">PAGO SIMULADO · SOLO EN TU COMPUTADOR</span>
          <p style={{ margin: 0 }}>
            Aún no hay llaves de Bold en <code>.env</code> (<code>BOLD_API_KEY</code> y <code>BOLD_SECRET_KEY</code>).
            Cuando las pongas, aquí aparece el botón real de Bold.
          </p>
          <div className="planbox" style={{ justifyContent: "flex-start" }}>
            <form action={approveSimulatedPayment.bind(null, b.slug, pay.orderId)}>
              <button className="btn wa" type="submit">Aprobar pago (simulado)</button>
            </form>
            <Link className="btn ghost" href={pagar}>Cancelar</Link>
          </div>
        </div>
      ) : (
        <div className="box locked"><span className="small">El pago en línea aún no está disponible. Intenta más tarde.</span></div>
      )}
    </main>
  );
}
