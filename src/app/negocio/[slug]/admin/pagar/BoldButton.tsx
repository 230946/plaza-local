/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect, useRef } from "react";

type Props = {
  apiKey: string; orderId: string; amount: number; currency: string; signature: string;
  description: string; redirectionUrl: string; originUrl: string;
};

const LIB = "https://checkout.bold.co/library/boldPaymentButton.js";

/**
 * Botón de pagos de Bold. Según su documentación, el botón es un <script data-bold-button> con los datos,
 * y la librería se inyecta en <head> cuando ese script ya está en la página (así funciona en React).
 */
export function BoldButton(p: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const btn = document.createElement("script");
    const attrs: Record<string, string> = {
      "data-bold-button": "dark-L",
      "data-api-key": p.apiKey,
      "data-order-id": p.orderId,
      "data-amount": String(p.amount),
      "data-currency": p.currency,
      "data-integrity-signature": p.signature,
      "data-description": p.description,
      "data-redirection-url": p.redirectionUrl,
      "data-origin-url": p.originUrl,
    };
    for (const [k, v] of Object.entries(attrs)) btn.setAttribute(k, v);
    el.appendChild(btn);

    const lib = document.createElement("script");
    lib.src = LIB;
    document.head.appendChild(lib);
    return () => { lib.remove(); el.innerHTML = ""; };
  }, [p.apiKey, p.orderId, p.amount, p.currency, p.signature, p.description, p.redirectionUrl, p.originUrl]);

  return <div ref={box} className="boldbox" />;
}
