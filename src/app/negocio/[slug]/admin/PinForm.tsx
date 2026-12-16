/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useActionState } from "react";
import { unlock, type PinState } from "./actions";

export function PinForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<PinState, FormData>(unlock.bind(null, slug), {});
  return (
    <form action={action} style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input name="pin" type="password" inputMode="numeric" maxLength={4} autoComplete="off" aria-label="PIN" placeholder="PIN" style={{ maxWidth: 160 }} required />
        <button className="btn" type="submit" disabled={pending}>{pending ? "Verificando…" : "Entrar"}</button>
      </div>
      <p className="err" role="alert">{state.error}</p>
    </form>
  );
}
