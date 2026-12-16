/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { effectivePlan, planName, trialDaysLeft } from "@/lib/constants";
import { colombiaDay, cop } from "@/lib/format";
import { adminLogout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Estadísticas · Administrador", robots: { index: false } };

const DAYS = 30;
const n = (x: number) => x.toLocaleString("es-CO");
const dayLabel = (d: Date) => d.toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const shortDay = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "UTC" });

/** Cambio contra el periodo anterior, en texto: «+25 %», «igual» o vacío si antes no había datos. */
function change(now: number, before: number) {
  if (!before) return now ? "nuevo" : "";
  const p = Math.round(((now - before) / before) * 100);
  return p === 0 ? "igual que la semana pasada" : `${p > 0 ? "+" : ""}${p} % vs. semana pasada`;
}

export default async function AdminStats() {
  if (!(await isAdmin())) redirect("/admin");
  const now = new Date();
  const from30 = colombiaDay(DAYS - 1);
  const from7 = colombiaDay(6);
  const from14 = colombiaDay(13);

  const [businesses, perDay, perBiz7, paid, topProducts, posts] = await Promise.all([
    prisma.business.findMany({
      select: {
        id: true, name: true, slug: true, zone: true, plan: true, trialEndsAt: true, planUntil: true,
        views: true, orders: true, active: true, createdAt: true, _count: { select: { products: true } },
      },
    }),
    prisma.dailyStat.groupBy({ by: ["day"], where: { day: { gte: colombiaDay(DAYS + 6) } }, _sum: { views: true } }),
    prisma.dailyStat.groupBy({ by: ["businessId"], where: { day: { gte: from7 } }, _sum: { views: true } }),
    prisma.payment.aggregate({ where: { status: "approved" }, _sum: { amount: true }, _count: true }),
    prisma.product.findMany({
      where: { hits: { gt: 0 } }, orderBy: { hits: "desc" }, take: 10,
      select: { name: true, hits: true, business: { select: { name: true, slug: true } } },
    }),
    prisma.post.count({ where: { published: true } }),
  ]);

  const active = businesses.filter((b) => b.active);
  const byDay = new Map(perDay.map((d) => [d.day.getTime(), d._sum.views ?? 0]));
  const sumSince = (from: Date, to = now) =>
    perDay.filter((d) => d.day >= from && d.day <= to).reduce((s, d) => s + (d._sum.views ?? 0), 0);
  const views7 = sumSince(from7);
  const viewsPrev7 = sumSince(from14, colombiaDay(7));
  const views30 = sumSince(from30);
  const totalViews = active.reduce((s, b) => s + b.views, 0);
  const totalOrders = active.reduce((s, b) => s + b.orders, 0);
  const new7 = active.filter((b) => b.createdAt >= from7).length;

  const plans = { paid: 0, trial: 0, free: 0 };
  for (const b of active) {
    if (trialDaysLeft(b, now) > 0) plans.trial++;
    else if (effectivePlan(b, now) !== "vitrina") plans.paid++;
    else plans.free++;
  }

  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = colombiaDay(DAYS - 1 - i);
    return { d, v: byDay.get(d.getTime()) ?? 0 };
  });
  const max = Math.max(1, ...days.map((x) => x.v));
  const best = days.reduce((a, b) => (b.v > a.v ? b : a), days[0]);

  const week = new Map(perBiz7.map((x) => [x.businessId, x._sum.views ?? 0]));
  const rows = [...active].sort((a, b) => (week.get(b.id) ?? 0) - (week.get(a.id) ?? 0) || b.views - a.views);

  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 960 }}>
        <div className="head">
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 800 }}>Estadísticas</h1>
            <p className="small">Visitas a las páginas de los negocios y pedidos enviados por WhatsApp. Hora de Colombia.</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link className="btn ghost" href="/admin/vida">Vida local</Link>
            <form action={adminLogout}><button className="btn ghost" type="submit">Salir</button></form>
          </div>
        </div>

        <div className="kp stat-kp">
          <div><b>{n(views7)}</b><span>visitas en los últimos 7 días</span><em>{change(views7, viewsPrev7)}</em></div>
          <div><b>{n(views30)}</b><span>visitas en los últimos 30 días</span></div>
          <div><b>{n(totalViews)}</b><span>visitas desde el inicio</span></div>
          <div><b>{n(totalOrders)}</b><span>pedidos enviados por WhatsApp (total)</span></div>
          <div><b>{n(active.length)}</b><span>negocios publicados</span>{new7 > 0 && <em>+{new7} esta semana</em>}</div>
          <div><b>{cop(paid._sum.amount ?? 0)}</b><span>{n(paid._count)} {paid._count === 1 ? "pago aprobado" : "pagos aprobados"}</span></div>
        </div>

        <section className="box" style={{ marginTop: 16 }}>
          <h2 className="stat-h">Visitas por día · últimos {DAYS} días</h2>
          {views30 === 0 ? (
            <p className="small">Todavía no hay visitas en estos días.</p>
          ) : (
            <>
              <p className="small" style={{ marginTop: 0 }}>
                El mejor día fue el {dayLabel(best.d)} con {n(best.v)} {best.v === 1 ? "visita" : "visitas"}.
              </p>
              <div className="vbars" role="img" aria-label={`Visitas por día. Últimos ${DAYS} días: ${n(views30)} en total; máximo ${n(max)} en un día.`}>
                <span className="vmax" aria-hidden="true">{n(max)}</span>
                {days.map(({ d, v }) => (
                  <span key={d.getTime()} className="vbar" data-tip={`${dayLabel(d)}: ${n(v)}`} tabIndex={0}>
                    <i style={{ height: `${(v / max) * 100}%` }} />
                  </span>
                ))}
              </div>
              <div className="vaxis" aria-hidden="true">
                <span>{shortDay(days[0].d)}</span>
                <span>{shortDay(days[Math.floor(DAYS / 2)].d)}</span>
                <span>hoy</span>
              </div>
            </>
          )}
        </section>

        <div className="kp stat-kp three" style={{ marginTop: 16 }}>
          <div><b>{n(plans.paid)}</b><span>con plan pagado</span></div>
          <div><b>{n(plans.trial)}</b><span>en prueba gratis</span></div>
          <div><b>{n(plans.free)}</b><span>en plan Gratis</span></div>
        </div>

        <section className="box" style={{ marginTop: 16, padding: 0, overflowX: "auto" }}>
          <h2 className="stat-h" style={{ padding: "16px 16px 0" }}>Por negocio</h2>
          <table className="stat-t">
            <thead>
              <tr><th>Negocio</th><th>Plan hoy</th><th>Visitas 7 días</th><th>Visitas total</th><th>Pedidos</th><th>Productos</th><th>Desde</th></tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const days = trialDaysLeft(b, now);
                return (
                  <tr key={b.id}>
                    <td><Link href={`/negocio/${b.slug}`}>{b.name}</Link><br /><span className="small">{b.zone}</span></td>
                    <td>{days > 0 ? `Prueba (${days} d)` : planName(effectivePlan(b, now))}</td>
                    <td>{n(week.get(b.id) ?? 0)}</td>
                    <td>{n(b.views)}</td>
                    <td>{n(b.orders)}</td>
                    <td>{n(b._count.products)}</td>
                    <td>{shortDay(colombiaDay(0, b.createdAt))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {topProducts.length > 0 && (
          <section className="box" style={{ marginTop: 16, padding: 0, overflowX: "auto" }}>
            <h2 className="stat-h" style={{ padding: "16px 16px 0" }}>Productos más pedidos</h2>
            <table className="stat-t">
              <thead><tr><th>Producto</th><th>Negocio</th><th>Unidades pedidas</th></tr></thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={i}><td>{p.name}</td><td><Link href={`/negocio/${p.business.slug}`}>{p.business.name}</Link></td><td>{n(p.hits)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <p className="small" style={{ marginTop: 16 }}>
          {n(posts)} {posts === 1 ? "publicación" : "publicaciones"} en Vida local. Las visitas a la página de inicio, Explorar y Vida local todavía no se cuentan.
        </p>
      </div>
    </main>
  );
}
