/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  adminLoginBlocked, adminLoginFailed, adminLoginOk, checkAdminPassword, grantAdmin, isAdmin, revokeAdmin,
} from "@/lib/auth";
import { POST_KINDS, ZONES } from "@/lib/constants";
import { slugify } from "@/lib/format";
import { fromLocalInput } from "@/lib/posts";
import { saveImage } from "@/lib/uploads";

async function clientIp() {
  const h = await headers();
  // X-Real-IP lo pone Nginx con la IP real; X-Forwarded-For lo puede inventar el visitante
  return h.get("x-real-ip") || (h.get("x-forwarded-for") ?? "").split(",").pop()?.trim() || "local";
}

export async function adminLogin(formData: FormData) {
  const ip = await clientIp();
  if (adminLoginBlocked(ip)) redirect("/admin?e=bloqueado");
  if (!checkAdminPassword(String(formData.get("password") ?? ""))) {
    adminLoginFailed(ip);
    redirect("/admin?e=1");
  }
  adminLoginOk(ip);
  await grantAdmin();
  redirect("/admin/estadisticas");
}

export async function adminLogout() {
  await revokeAdmin();
  redirect("/admin");
}

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

function refresh(slug?: string) {
  revalidatePath("/");
  revalidatePath("/vida");
  if (slug) revalidatePath(`/vida/${slug}`);
  revalidatePath("/admin/vida");
}

/** Crea o actualiza una publicación. Si algo falta, vuelve al formulario con el error. */
export async function savePost(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const back = id ? `/admin/vida/${id}` : "/admin/vida/nueva";
  const fail = (msg: string): never => redirect(`${back}?error=${encodeURIComponent(msg)}`);

  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const kind = String(formData.get("kind") ?? "");
  const zone = String(formData.get("zone") ?? "");
  const eventRaw = String(formData.get("eventDate") ?? "");
  const published = formData.get("published") === "on";

  if (title.length < 4 || title.length > 120) fail("El título debe tener entre 4 y 120 caracteres.");
  if (summary.length > 240) fail("El resumen debe tener máximo 240 caracteres.");
  if (body.length > 10000) fail("El texto es muy largo (máximo 10.000 caracteres).");
  if (!POST_KINDS.includes(kind as never)) fail("Elige el tipo de publicación.");
  if (zone !== "Todos" && !ZONES.includes(zone as never)) fail("Elige el municipio.");
  const eventDate = eventRaw ? fromLocalInput(eventRaw) : null;
  if (eventRaw && !eventDate) fail("La fecha del evento no es válida.");
  if (kind === "Eventos" && !eventDate) fail("Los eventos necesitan fecha y hora.");

  let coverUrl: string | null = null;
  try {
    coverUrl = await saveImage(formData.get("cover") as File | null);
  } catch (e) {
    fail(e instanceof Error ? e.message : "No pude guardar la foto.");
  }

  const data = {
    title, summary, body, kind, zone, published,
    eventDate: kind === "Eventos" ? eventDate : null,
    ...(coverUrl ? { coverUrl } : {}),
  };

  let slug: string;
  if (id) {
    const p = await prisma.post.update({ where: { id }, data, select: { slug: true } }).catch(() => null);
    if (!p) fail("Esa publicación ya no existe.");
    slug = p!.slug;
  } else {
    slug = `${slugify(title).slice(0, 60)}-${randomBytes(2).toString("hex")}`;
    await prisma.post.create({ data: { ...data, slug } });
  }
  refresh(slug);
  redirect("/admin/vida?ok=1");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const p = await prisma.post.delete({ where: { id }, select: { slug: true } }).catch(() => null);
  refresh(p?.slug);
  redirect("/admin/vida?borrada=1");
}
