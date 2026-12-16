/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useEffect, useState } from "react";
import { getFavs, getRecent, onMineChange } from "@/lib/mine";
import { BusinessCard, type CardData } from "./BusinessCard";

/**
 * "Tus favoritos" y "Vistos recientemente": solo aparecen cuando el cliente ya tiene algo guardado.
 * Los vistos se filtran por el municipio elegido (zone); los favoritos se muestran todos, porque el cliente los guardó a propósito.
 */
export function MyPlaza({ all, zone }: { all: CardData[]; zone: string | null }) {
  const [favs, setFavs] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => {
      setFavs(getFavs());
      setRecent(getRecent());
    };
    sync();
    return onMineChange(sync);
  }, []);

  const pick = (slugs: string[]) =>
    slugs.map((s) => all.find((b) => b.slug === s)).filter((b): b is CardData => !!b);
  const fav = pick(favs);
  const rec = pick(recent.filter((s) => !favs.includes(s))).filter((b) => !zone || b.zone === zone);
  if (!fav.length && !rec.length) return null;

  return (
    <section className="band mine">
      <div className="wrap">
        {fav.length > 0 && <Rail title="❤️ Tus favoritos" sub="Los guardaste para volver rápido" list={fav} />}
        {rec.length > 0 && <Rail title="👀 Vistos recientemente" sub="Retoma donde quedaste" list={rec} />}
      </div>
    </section>
  );
}

function Rail({ title, sub, list }: { title: string; sub: string; list: CardData[] }) {
  return (
    <div className="rail-wrap">
      <div className="rail-head">
        <h2>{title}</h2>
        <p className="small">{sub}</p>
      </div>
      <div className="rail">
        {list.map((b) => (
          <BusinessCard key={b.slug} b={b} compact />
        ))}
      </div>
    </div>
  );
}
