import type { Metadata } from "next";
import { isPlanId } from "@/lib/constants";
import { CreateForm } from "./CreateForm";

export const metadata: Metadata = { title: "Crea la página de tu negocio" };

export default async function CrearPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  return (
    <main className="band">
      <div className="wrap">
        <CreateForm initialPlan={isPlanId(plan) ? plan : "vitrina"} />
      </div>
    </main>
  );
}
