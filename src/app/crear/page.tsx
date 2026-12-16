/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { isPlanId } from "@/lib/constants";
import { cleanCode, findReferrer } from "@/lib/referrals";
import { CreateForm } from "./CreateForm";
import { menuReaderEnabled } from "@/lib/menuReader";

export const metadata: Metadata = { title: "Crea la página de tu negocio" };

export default async function CrearPage({ searchParams }: { searchParams: Promise<{ plan?: string; ref?: string }> }) {
  const { plan, ref } = await searchParams;
  // Link de invitación de otro negocio: /crear?ref=CODIGO
  const referrer = ref ? await findReferrer(ref) : null;
  return (
    <main className="band">
      <div className="wrap">
        <CreateForm
          initialPlan={isPlanId(plan) ? plan : "vitrina"}
          initialRef={referrer ? cleanCode(ref!) : ""}
          referrerName={referrer?.name ?? null}
          menuReader={menuReaderEnabled()}
        />
      </div>
    </main>
  );
}
