/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { NextResponse } from "next/server";
import { allowHelpAI, askHelpAI, helpAIEnabled, type Turn } from "@/lib/helpAI";
import type { HelpContext } from "@/lib/help";

/** Chat de ayuda con IA: POST { q, ctx, history } → { text, link?, human } o { error }. */

const CTX: HelpContext[] = ["crear-0", "crear-1", "crear-2", "crear-3", "panel", "pagar", "planes"];
const MAX_Q = 500;
const MAX_TURNS = 6;

export async function POST(req: Request) {
  if (!helpAIEnabled()) return NextResponse.json({ error: "off" }, { status: 503 });

  let body: { q?: unknown; ctx?: unknown; history?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad" }, { status: 400 });
  }
  const q = typeof body.q === "string" ? body.q.trim().slice(0, MAX_Q) : "";
  if (!q) return NextResponse.json({ error: "bad" }, { status: 400 });
  const ctx = CTX.find((c) => c === body.ctx) ?? "planes";
  const history: Turn[] = (Array.isArray(body.history) ? body.history : [])
    .filter((t): t is Turn => !!t && (t.from === "me" || t.from === "bot") && typeof t.text === "string" && t.text.trim() !== "")
    .slice(-MAX_TURNS)
    .map((t) => ({ from: t.from, text: t.text.trim().slice(0, MAX_Q) }));

  const ip = req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",").pop()?.trim() || "local";
  if (!allowHelpAI(ip)) return NextResponse.json({ error: "limit" }, { status: 429 });

  const r = await askHelpAI(q, history, ctx);
  if (!r) return NextResponse.json({ error: "fail" }, { status: 502 });
  return NextResponse.json(r);
}
