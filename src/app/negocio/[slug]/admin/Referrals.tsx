/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { PRIZES, REFERRAL_POINTS, TRIAL_DAYS } from "@/lib/constants";
import { REDEEM_ERRORS, type RedeemError } from "@/lib/referrals";
import { redeem } from "./actions";

type Entry = { id: string; points: number; note: string; createdAt: Date };

/** «Gana puntos»: el código del negocio, su link para invitar, los puntos y los premios para canjear. */
export function Referrals(props: {
  slug: string;
  code: string;
  inviteUrl: string;
  points: number;
  referrals: number;
  entries: Entry[];
  msg?: string;
}) {
  const { slug, code, inviteUrl, points, referrals, entries, msg } = props;
  const share = `https://wa.me/?text=${encodeURIComponent(
    `¡Hola! Pon tu negocio en Plaza Local: página con menú y pedidos por WhatsApp, ${TRIAL_DAYS} días gratis. Regístrate con mi código ${code}: ${inviteUrl}`,
  )}`;
  const fecha = (d: Date) => d.toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });
  const error = msg && msg !== "ok" && msg in REDEEM_ERRORS ? REDEEM_ERRORS[msg as RedeemError] : null;

  return (
    <>
      <h3 id="puntos">Gana puntos invitando negocios</h3>
      {msg === "ok" && <div className="ok-box">¡Premio canjeado! Ya está activo en tu plan.</div>}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="box" style={{ display: "grid", gap: 12 }}>
        <p className="small" style={{ margin: 0 }}>
          Comparte tu código con otros negocios. Ganas <b>{REFERRAL_POINTS.signup} puntos</b> por cada uno que cree su página con él,
          y <b>{REFERRAL_POINTS.paid} más</b> cuando pague su plan. Cambia tus puntos por meses de plan gratis.
        </p>
        <div className="planbox">
          <div>
            <span className="small">Tu código</span>
            <b style={{ display: "block", fontSize: 28, letterSpacing: 2 }}>{code}</b>
            <span className="small" style={{ overflowWrap: "anywhere" }}>{inviteUrl}</span>
          </div>
          <a className="btn" href={share} target="_blank" rel="noopener noreferrer">Compartir por WhatsApp</a>
        </div>
        <div className="kp">
          <div><b>{points.toLocaleString("es-CO")}</b><span>puntos disponibles</span></div>
          <div><b>{referrals.toLocaleString("es-CO")}</b><span>negocios referidos</span></div>
        </div>

        <b>Premios</b>
        {PRIZES.map((p) => (
          <div className="prow" key={p.id}>
            <span>{p.name}</span>
            <b>{p.points} pts</b>
            <form action={redeem.bind(null, slug, p.id)}>
              <button className="btn ghost" type="submit" disabled={points < p.points}>
                {points < p.points ? `Te faltan ${p.points - points}` : "Canjear"}
              </button>
            </form>
          </div>
        ))}

        {entries.length > 0 && (
          <details>
            <summary className="small">Historial de puntos</summary>
            {entries.map((e) => (
              <div className="prow" key={e.id}>
                <span className="small">{fecha(e.createdAt)} · {e.note}</span>
                <b style={{ color: e.points < 0 ? "var(--mut)" : undefined }}>{e.points > 0 ? `+${e.points}` : e.points}</b>
              </div>
            ))}
          </details>
        )}
      </div>
    </>
  );
}
