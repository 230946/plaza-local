/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminEnabled, isAdmin } from "@/lib/auth";
import { adminLogin } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administrador", robots: { index: false } };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (await isAdmin()) redirect("/admin/estadisticas");
  const { e } = await searchParams;

  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 420 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 6 }}>Administrador</h1>
        <p className="small" style={{ marginTop: 0 }}>Publica las noticias, eventos y planes de «Vida en el municipio».</p>
        {!adminEnabled() ? (
          <div className="box">
            Falta configurar <code>ADMIN_PASSWORD</code> (mínimo 10 caracteres) en el archivo <code>.env</code> del servidor.
          </div>
        ) : (
          <form action={adminLogin} className="f box" style={{ display: "grid", gap: 12 }}>
            <label>
              Contraseña
              <input name="password" type="password" autoComplete="current-password" required autoFocus />
            </label>
            {e && (
              <p className="err" role="alert">
                {e === "bloqueado" ? "Demasiados intentos. Espera 15 minutos." : "Contraseña incorrecta."}
              </p>
            )}
            <button className="btn" type="submit">Entrar</button>
          </form>
        )}
      </div>
    </main>
  );
}
