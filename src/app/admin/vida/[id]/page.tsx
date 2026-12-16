/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { PostForm } from "../PostForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Editar publicación", robots: { index: false } };

export default async function EditPost({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const { error } = await searchParams;
  const p = await prisma.post.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 14 }}>Editar publicación</h1>
        <PostForm p={p} error={error} />
      </div>
    </main>
  );
}
