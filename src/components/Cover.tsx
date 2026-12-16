/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { initials } from "@/lib/format";

type Brand = { name: string; slogan?: string; color: string; coverUrl?: string | null; logoUrl?: string | null };

/** Portada del negocio: la foto que subió o una generada con su nombre y color. */
export function Cover({ b }: { b: Brand }) {
  if (b.coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.coverUrl} alt={`Portada de ${b.name}`} />;
  }
  const name = b.name || "Tu negocio";
  const fs = Math.max(14, Math.min(34, 290 / (0.64 * name.length)));
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Portada de ${name}`}>
      <rect width="320" height="160" fill={b.color} />
      <g opacity=".13" stroke="#fff" strokeWidth="10">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={i * 44 - 40} y1={170} x2={i * 44 + 40} y2={-10} />
        ))}
      </g>
      <circle cx="280" cy="30" r="60" fill="#fff" opacity=".15" />
      <text x="160" y="84" textAnchor="middle" fill="#fff" fontWeight="800" fontSize={fs.toFixed(1)} fontFamily="var(--font-archivo), sans-serif">
        {name.toUpperCase()}
      </text>
      <text x="160" y="108" textAnchor="middle" fill="#fff" opacity=".9" fontSize="11" fontFamily="var(--font-archivo), sans-serif">
        {(b.slogan ?? "").slice(0, 50)}
      </text>
    </svg>
  );
}

export function Logo({ b }: { b: Brand }) {
  if (b.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.logoUrl} alt={`Logo de ${b.name}`} />;
  }
  return <div style={{ color: b.color }}>{initials(b.name || "?")}</div>;
}
