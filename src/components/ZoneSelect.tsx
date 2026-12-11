"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function ZoneSelect({ value, zones }: { value: string; zones: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label="Zona"
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(params.toString());
        if (e.target.value) p.set("zona", e.target.value);
        else p.delete("zona");
        const qs = p.toString();
        router.push(`${pathname}${qs ? `?${qs}` : ""}#explorar`);
      }}
    >
      <option value="">Todas las zonas</option>
      {zones.map((z) => (
        <option key={z}>{z}</option>
      ))}
    </select>
  );
}
