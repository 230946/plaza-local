/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { PostForm } from "../PostForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nueva publicación", robots: { index: false } };

export default async function NewPost({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 14 }}>Nueva publicación</h1>
        <PostForm error={error} />
      </div>
    </main>
  );
}
