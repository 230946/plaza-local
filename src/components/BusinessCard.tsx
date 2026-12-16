/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import Link from "next/link";
import { Cover } from "./Cover";
import { FavButton } from "./FavButton";
import { Icon, type IconName } from "./Icons";
import { categoryLabel } from "@/lib/constants";

export type CardData = {
  slug?: string;
  name: string;
  slogan: string;
  category: string;
  color: string;
  coverUrl?: string | null;
  whatsapp?: string;
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  zone?: string;
  delivery?: boolean;
  /** Abierto ahora (se calcula en el servidor con la hora de Colombia). */
  open?: boolean;
  featured?: boolean;
};

export function socials(b: CardData): [IconName, string][] {
  const out: [IconName, string][] = [];
  if (b.whatsapp) out.push(["wa", "WhatsApp"]);
  if (b.tiktok) out.push(["tt", "TikTok"]);
  if (b.instagram) out.push(["ig", "Instagram"]);
  if (b.facebook) out.push(["fb", "Facebook"]);
  return out;
}

export function BusinessCard({ b, compact }: { b: CardData; compact?: boolean }) {
  const so = socials(b);
  const name = b.name || "Tu negocio";
  return (
    <article className={`card${compact ? " compact" : ""}${b.featured ? " feat" : ""}`} style={{ "--brand": b.color } as React.CSSProperties}>
      <div className="cv">
        <Cover b={b} />
        <div className="cv-tags">
          {b.featured && <span className="tag star">★ Destacado</span>}
          {b.open !== undefined && (
            <span className={`tag ${b.open ? "open" : "closed"}`}>{b.open ? "Abierto" : "Cerrado"}</span>
          )}
        </div>
        {b.slug && <FavButton slug={b.slug} name={name} />}
      </div>
      <div className="cb">
        <span className="chip">{categoryLabel(b.category).toUpperCase()}</span>
        <h3>{b.slug ? <Link href={`/negocio/${b.slug}`}>{name}</Link> : name}</h3>
        <p>{b.slogan || "Tu frase corta aparece aquí"}</p>
        {(b.zone || b.delivery) && (
          <p className="meta">
            {b.zone && <span>📍 {b.zone}</span>}
            {b.delivery && <span>🛵 Domicilios</span>}
          </p>
        )}
      </div>
      {!compact && so.length > 0 && (
        <div className="soc">
          {so.map(([k, l]) => (
            <span key={k}>
              <Icon name={k} />
              {l}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
