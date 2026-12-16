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
import { effectivePlan, PAY_OPTIONS, PLANS, planName, trialDaysLeft } from "@/lib/constants";
import { onlyDigits, waNumber } from "@/lib/format";
import { keepFreePlan, payPlan } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pagar mi plan", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ plan?: string; sinpago?: string }> };

const fecha = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });

export default async function PagarPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const b = await prisma.business.findUnique({
    where: { slug },
    select: { id: true, slug: true, name: true, plan: true, trialEndsAt: true, planUntil: true },
  });
  if (!b) notFound();
  if (!(await isOwner(b.id))) redirect(`/negocio/${slug}/admin`); // allí pide el PIN

  const now = effectivePlan(b);
  const rank = (id: string) => PLANS.findIndex((p) => p.id === id);
  // Plan Gratis (id "vitrina") o prueba: todas las opciones. Con plan pagado: renovar el mismo o subir de plan.
  const paid = now !== "vitrina" && b.plan === now;
  const options = PAY_OPTIONS.filter((o) => (paid ? rank(o.plan) >= rank(now) : true));
  const daysLeft = trialDaysLeft(b);
  const admin = `/negocio/${b.slug}/admin`;
  const sales = onlyDigits(process.env.PLAZA_WHATSAPP ?? "");
  const help = sales
    ? `https://wa.me/${waNumber(sales)}?text=${encodeURIComponent(`Hola, necesito ayuda con el pago del plan de ${b.name}.`)}`
    : null;

  return (
    <main className="tb">
      <p className="small" style={{ margin: 0 }}><Link href={admin}>← Volver a mi panel</Link></p>
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>Pagar mi plan</h1>
      <p className="small" style={{ marginTop: 0 }}>
        Plan actual: <b>{daysLeft > 0 ? `Plus (prueba gratis, ${daysLeft} días)` : planName(now)}</b>
        {paid && b.planUntil ? `, pagado hasta el ${fecha(b.planUntil)}` : ""}.
        Pagas en línea con tarjeta, PSE o Nequi, sin comisiones por tus ventas.
      </p>

      {sp.sinpago && (
        <div className="box locked"><span className="small">El pago en línea aún no está disponible. Intenta más tarde.</span></div>
      )}

      <div className="payopts">
        {options.map((o) => {
          const renew = paid && o.plan === now;
          return (
            <form key={o.id} action={payPlan.bind(null, b.slug, o.id)} className={`box payopt${sp.plan === o.plan && o.period === "mes" ? " hl" : ""}`}>
              {o.period === "año" && <span className="chip">AHORRAS 2 MESES</span>}
              <h3>{o.name}</h3>
              <div className="pr">{o.price} <small>/ {o.period}</small></div>
              <p className="small">{renew ? `Se suma al tiempo que te queda. ${o.note}.` : o.note}</p>
              <button className="btn" type="submit">{renew ? "Renovar" : "Pagar"} {o.price}</button>
            </form>
          );
        })}
      </div>

      {!paid && (
        <form action={keepFreePlan.bind(null, b.slug)} className="box" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, justifyContent: "space-between" }}>
          <span className="small">¿Te equivocaste de plan? Sigue con el plan Gratis: no pagas nada y tu página sigue publicada.</span>
          <button className="btn ghost" type="submit">Seguir con el plan Gratis</button>
        </form>
      )}

      <p className="small">
        Al pagar te llevamos a la página segura de Bold. Tus productos, fotos y estadísticas se mantienen igual.
        {help && <> ¿Problemas con el pago? <a href={help} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>.</>}
      </p>
    </main>
  );
}
