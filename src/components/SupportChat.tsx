/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { waNumber } from "@/lib/format";
import { answer, BY_CONTEXT, contextOf, FAQ, type FaqLink, type Img } from "@/lib/faq";
import { HELP_EVENT, type HelpContext, type HelpDetail } from "@/lib/help";

type Msg = { from: "bot" | "me"; text: string; link?: FaqLink; img?: Img[] };

/** Comienzo del mensaje «¿Te sirvió?» (no se manda a la IA como parte de la conversación). */
const SERVED = "¿Te sirvió?";

const HELLO = "¡Hola! 👋 Soy el asistente de Plaza Local y respondo al instante.";

/** Páginas donde aparece: las del comerciante (planes, crear y su panel). */
const showOn = (p: string) => p.startsWith("/comerciantes") || p.startsWith("/crear") || /^\/negocio\/[^/]+\/admin/.test(p);

/** Segundos sin avanzar de paso en «Crear mi página» antes de ofrecer ayuda. */
const IDLE_SECONDS = 45;
/** Máximo de burbujas «¿Te ayudo?» por visita, para no molestar. */
const MAX_NUDGES = 2;

const byId = (id?: string) => (id ? FAQ.find((f) => f.id === id) : undefined);

/** sessionStorage puede fallar (modo privado o bloqueado): entonces la burbuja simplemente sale. */
const seen = {
  has(key: string) { try { return sessionStorage.getItem(`help:${key}`) === "1"; } catch { return false; } },
  add(key: string) { try { sessionStorage.setItem(`help:${key}`, "1"); sessionStorage.setItem("help:n", String(seen.count() + 1)); } catch { /* nada */ } },
  count() { try { return Number(sessionStorage.getItem("help:n") ?? 0); } catch { return 0; } },
};

export function SupportChat({ whatsapp, menuReader = false, ai = false }: { whatsapp: string; menuReader?: boolean; ai?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [ctx, setCtx] = useState<HelpContext>(() => contextOf(path));
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  /** Ya respondió la IA en esta conversación: las preguntas siguientes van a ella para no perder el hilo. */
  const [aiChat, setAiChat] = useState(false);
  const [more, setMore] = useState(false);
  const [nudge, setNudge] = useState<{ text: string; faq?: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, typing, open]);

  // Al cambiar de página vuelve al contexto de esa página (el formulario lo afina con el paso)
  useEffect(() => { setCtx(contextOf(path)); setNudge(null); }, [path]);

  // La burbuja se va sola para no tapar el formulario en el celular
  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => setNudge(null), 15_000);
    return () => clearTimeout(t);
  }, [nudge]);

  const visible = showOn(path);

  // Deja espacio abajo para que el botón no tape «Siguiente» ni el carrito
  useEffect(() => {
    document.body.classList.toggle("has-sup", visible);
    return () => document.body.classList.remove("has-sup");
  }, [visible]);

  // Mensajes de las páginas: abrir con una pregunta, cambiar de paso o mostrar la burbuja
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<HelpDetail>).detail;
      if (d.type === "context") setCtx(d.ctx);
      if (d.type === "open") openWith(d.faq);
      if (d.type === "nudge") showNudge(d.text, d.key, d.faq);
    };
    window.addEventListener(HELP_EVENT, on);
    return () => window.removeEventListener(HELP_EVENT, on);
  });

  // Si se queda mucho rato en el mismo paso de «Crear mi página», ofrecer ayuda
  useEffect(() => {
    if (!visible || !ctx.startsWith("crear")) return;
    const t = setTimeout(() => showNudge("¿Te ayudo con este paso? Toca aquí y te muestro las dudas más comunes.", `idle-${ctx}`), IDLE_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [ctx, visible]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!visible) return null;

  const slug = path.match(/^\/negocio\/([^/]+)\/admin/)?.[1];
  const context = slug ? `Mi negocio: ${slug}` : `Estoy en: ${path}`;
  const waLink = (body: string) =>
    `https://wa.me/${waNumber(whatsapp)}?text=${encodeURIComponent(`Hola, necesito ayuda con Plaza Local.\n${body}\n(${context})`)}`;

  const here = BY_CONTEXT[ctx];
  const suggested = here.ids.map(byId).filter((f): f is (typeof FAQ)[number] => !!f && (!f.menu || menuReader));
  const others = FAQ.filter((f) => f.quick && (!f.menu || menuReader) && !suggested.includes(f));
  const hello: Msg[] = [{ from: "bot", text: `${HELLO} ${here.hello}` }];
  const shown = msgs.length ? msgs : hello;

  function showNudge(t: string, key: string, faq?: string) {
    if (openRef.current || seen.has(key) || seen.count() >= MAX_NUDGES) return;
    seen.add(key);
    setNudge({ text: t, faq });
  }

  function reply(f: (typeof FAQ)[number]) {
    setMsgs((m) => [...(m.length ? m : hello), { from: "me", text: f.q }]);
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { from: "bot", text: f.a, link: f.link, img: f.img }]);
    }, 650);
  }

  function openWith(faq?: string) {
    setNudge(null);
    setOpen(true);
    const f = byId(faq);
    if (f && (!f.menu || menuReader)) reply(f);
  }

  /** Pregunta a la IA (servidor). Devuelve null si no está o falla: entonces se responde como siempre. */
  async function askAI(q: string, before: Msg[]): Promise<Msg[] | null> {
    try {
      const history = before.filter((m) => !m.text.startsWith(SERVED)).map((m) => ({ from: m.from, text: m.text }));
      const res = await fetch("/api/ayuda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q, ctx, history }),
      });
      if (!res.ok) return null;
      const r = (await res.json()) as { text?: string; link?: FaqLink; human?: boolean };
      if (!r.text) return null;
      const human: Msg["link"] = whatsapp ? { href: waLink(q), label: "Hablar con una persona por WhatsApp", external: true } : undefined;
      return [
        { from: "bot", text: r.text, link: r.link },
        ...(r.human && human ? [{ from: "bot" as const, text: "Te paso con una persona del equipo: tu pregunta ya va escrita.", link: human }] : []),
      ];
    } catch {
      return null;
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || typing) return;
    setText("");
    const before = msgs.length ? msgs : hello;
    setMsgs([...before, { from: "me", text: t }]);
    setTyping(true);
    const f = answer(t, menuReader);
    const human: Msg["link"] = whatsapp ? { href: waLink(t), label: "Hablar con una persona por WhatsApp", external: true } : undefined;
    // Preguntas cortas que ya están en la lista: al instante. Lo demás (o si no hay coincidencia): la IA.
    if (ai && (aiChat || !f || (f.q !== "saludo" && t.split(/\s+/).length > 6))) {
      const r = await askAI(t, before);
      if (r) {
        setAiChat(true);
        setTyping(false);
        setMsgs((m) => [...m, ...r]);
        return;
      }
    }
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [
        ...m,
        f
          ? { from: "bot", text: f.a, link: f.link, img: f.img }
          : {
              from: "bot",
              text: whatsapp
                ? "Mmm, esa no la sé todavía 🤔. Te paso con una persona del equipo: tu pregunta ya va escrita."
                : "Mmm, esa no la sé todavía 🤔. Prueba con una de las preguntas de abajo.",
              link: human,
            },
        ...(f && f.q !== "saludo" && human ? [{ from: "bot" as const, text: `${SERVED} Si no, escríbeme de otra forma o habla con una persona.`, link: human }] : []),
      ]);
    }, 700);
  }

  return (
    <div className={`sup${open ? " open" : ""}`}>
      {open && (
        <section className="sup-panel" role="dialog" aria-label="Chat de ayuda">
          <header>
            <span className="sup-av" aria-hidden="true">💬</span>
            <span>
              <b>Ayuda de Plaza Local</b>
              <small><i className="dot" aria-hidden="true" /> Asistente en línea · responde al instante</small>
            </span>
            <button type="button" aria-label="Cerrar chat" onClick={() => setOpen(false)}>✕</button>
          </header>
          <div className="sup-body" aria-live="polite">
            {shown.map((m, i) => (
              <div key={i} className={`sup-msg ${m.from}`}>
                {m.text}
                {m.img?.map((im) => (
                  <a key={im.src} className="sup-img" href={im.src} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.src} alt={im.alt} loading="lazy" />
                    <small>{im.alt}</small>
                  </a>
                ))}
                {m.link &&
                  (m.link.external ? (
                    <a className="sup-link wa" href={m.link.href} target="_blank" rel="noopener noreferrer">
                      {m.link.label} →
                    </a>
                  ) : (
                    <Link className="sup-link" href={m.link.href} onClick={() => setOpen(false)}>
                      {m.link.label} →
                    </Link>
                  ))}
              </div>
            ))}
            {typing && (
              <div className="sup-msg bot typing" aria-label="Escribiendo">
                <i /><i /><i />
              </div>
            )}
            <div className="sup-quick">
              {suggested.map((f) => (
                <button key={f.q} type="button" className="here" onClick={() => reply(f)}>{f.q}</button>
              ))}
              {more
                ? others.map((f) => <button key={f.q} type="button" onClick={() => reply(f)}>{f.q}</button>)
                : others.length > 0 && <button type="button" className="more" onClick={() => setMore(true)}>Más preguntas…</button>}
            </div>
            <div ref={end} />
          </div>
          <form className="sup-input" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escribe tu duda, ej: ¿cómo cambio mis precios?"
              aria-label="Escribe tu pregunta"
              maxLength={500}
            />
            <button type="submit" className="btn hot" aria-label="Enviar">➤</button>
          </form>
        </section>
      )}
      {!open && nudge && (
        <div className="sup-nudge" role="status">
          <button type="button" className="sup-nudge-txt" onClick={() => openWith(nudge.faq)}>{nudge.text}</button>
          <button type="button" className="sup-nudge-x" aria-label="Cerrar" onClick={() => setNudge(null)}>✕</button>
        </div>
      )}
      <button type="button" className="sup-fab" aria-expanded={open} aria-label={open ? "Cerrar la ayuda" : "Abrir la ayuda: respuesta al instante"} onClick={() => { setNudge(null); setOpen((o) => !o); }}>
        {open ? "✕" : "💬"}
        {!open && (
          <span className="sup-fab-txt">
            <b>Pregúntame</b>
            <small>Respuesta al instante</small>
          </span>
        )}
      </button>
    </div>
  );
}
