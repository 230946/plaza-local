/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ZONE_COOKIE } from "@/lib/constants";

function rememberZone(z: string) {
  document.cookie = `${ZONE_COOKIE}=${encodeURIComponent(z || "todas")}; path=/; max-age=31536000; samesite=lax`;
}

/** Selector de zona del listado "Todos los negocios". */
export function ZoneSelect({ value, zones }: { value: string; zones: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label="Municipio"
      value={value}
      onChange={(e) => {
        rememberZone(e.target.value);
        const p = new URLSearchParams(params.toString());
        if (e.target.value) p.set("zona", e.target.value);
        else p.delete("zona");
        const qs = p.toString();
        router.push(`${pathname}${qs ? `?${qs}` : ""}#explorar`);
      }}
    >
      <option value="">Todos los municipios</option>
      {zones.map((z) => (
        <option key={z}>{z}</option>
      ))}
    </select>
  );
}

/** "📍 Girardot ▾" dentro de la portada: el cliente elige dónde está y la página se ajusta a su zona. */
export function ZonePicker({ value, chosen, zones }: { value: string; chosen: boolean; zones: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <span className="zone-pick">
      <span aria-hidden="true">📍</span>
      <select
        aria-label="Tu municipio"
        value={value || (chosen ? "todas" : "")}
        onChange={(e) => {
          const z = e.target.value === "todas" ? "" : e.target.value;
          rememberZone(z);
          const p = new URLSearchParams(params.toString());
          if (z) p.set("zona", z);
          else p.delete("zona");
          const qs = p.toString();
          router.push(`${pathname}${qs ? `?${qs}` : ""}`);
          router.refresh();
        }}
      >
        {!chosen && !value && <option value="" disabled>Elige tu municipio</option>}
        {zones.map((z) => (
          <option key={z}>{z}</option>
        ))}
        <option value="todas">Todos los municipios</option>
      </select>
    </span>
  );
}
