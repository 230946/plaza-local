/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { grantOwner, hashPin, isValidPin } from "@/lib/auth";
import { saveImage } from "@/lib/uploads";
import { CATEGORIES, CATEGORY_COLORS, isPlanId, trialEnd, ZONES } from "@/lib/constants";
import { cleanHandle, cleanWebsite, onlyDigits, slugify } from "@/lib/format";
import { readScheduleForm } from "@/lib/schedule";
import { awardReferral, findReferrer } from "@/lib/referrals";
import { headers } from "next/headers";
import { allowMenuRead, readMenu, type ReadResult } from "@/lib/menuReader";

export type CreateState = { error?: string };

type DraftProduct = { name: string; price: number; section: string; description: string };

const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

async function uniqueSlug(name: string) {
  const base = slugify(name).slice(0, 50);
  let slug = base;
  for (let i = 2; await prisma.business.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
  return slug;
}

export async function createBusiness(_prev: CreateState, fd: FormData): Promise<CreateState> {
  const name = str(fd, "name", 40);
  const category = str(fd, "category", 30);
  const zone = str(fd, "zone", 30);
  const whatsapp = onlyDigits(str(fd, "whatsapp", 15));
  const pin = onlyDigits(str(fd, "pin", 4));
  const hours = readScheduleForm(fd);
  // Un plan pagado no se activa al crear: queda como solicitud hasta confirmar el pago.
  const chosen = fd.get("plan");
  const requestedPlan = isPlanId(chosen) && chosen !== "vitrina" ? chosen : null;

  let products: DraftProduct[] = [];
  try {
    const raw = JSON.parse(String(fd.get("products") ?? "[]")) as DraftProduct[];
    products = raw
      .filter((p) => p && typeof p.name === "string" && Number.isInteger(p.price) && p.price > 0)
      .slice(0, 200)
      .map((p) => ({
        name: p.name.trim().slice(0, 50),
        price: Math.min(p.price, 100_000_000),
        section: (p.section || "Menú").trim().slice(0, 30),
        description: (p.description || "").trim().slice(0, 80),
      }));
  } catch {
    return { error: "No se pudo leer la lista de productos." };
  }

  const missing = [
    !name && "el nombre",
    !str(fd, "barrio", 40) && "el barrio",
    !str(fd, "address", 60) && "la dirección",
    whatsapp.length < 7 && "un WhatsApp válido",
    !isValidPin(pin) && "un PIN de 4 números",
    !products.length && "al menos un producto",
  ].filter(Boolean);
  if (missing.length) return { error: `Falta ${missing.join(", ")}.` };
  const website = cleanWebsite(str(fd, "website", 200));
  if (website === null) return { error: "Revisa la dirección de tu página web (ejemplo: minegocio.com)." };
  if (!CATEGORIES.includes(category as never)) return { error: "Elige una categoría." };
  if (!ZONES.includes(zone as never)) return { error: "Elige tu municipio." };
  if (!hours.ok) return { error: hours.error };
  const { openHour, closeHour, openDays, holidayMode, restShift } = hours;

  // Código de quien lo recomendó (opcional). Un código propio (mismo WhatsApp) no da puntos.
  const refCode = str(fd, "ref", 20);
  const referrer = refCode ? await findReferrer(refCode) : null;
  if (refCode && !referrer) return { error: "Ese código de referido no existe. Revísalo o déjalo vacío." };
  const referredById = referrer && referrer.whatsapp !== whatsapp ? referrer.id : null;

  let logoUrl: string | null, coverUrl: string | null;
  const gallery: string[] = [];
  try {
    logoUrl = await saveImage(fd.get("logo") as File | null);
    coverUrl = await saveImage(fd.get("cover") as File | null);
    for (const f of fd.getAll("gallery").slice(0, 12)) {
      const u = await saveImage(f as File);
      if (u) gallery.push(u);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo guardar una imagen." };
  }

  const slug = await uniqueSlug(name);
  const pinHash = await hashPin(pin);
  const b = await prisma.$transaction(async (tx) => {
    const created = await tx.business.create({
      data: {
        slug, name, category, zone, whatsapp, openHour, closeHour, openDays, schedule: JSON.stringify(hours.shifts), holidayMode, restShift,
        slogan: str(fd, "slogan", 60),
        about: str(fd, "about", 400),
        address: str(fd, "address", 60),
        barrio: str(fd, "barrio", 40),
        instagram: cleanHandle(str(fd, "instagram", 30)),
        tiktok: cleanHandle(str(fd, "tiktok", 30)),
        facebook: cleanHandle(str(fd, "facebook", 50)),
        website,
        delivery: fd.get("delivery") === "on",
        color: CATEGORY_COLORS[category] ?? "#0b3d5c",
        logoUrl, coverUrl,
        pinHash,
        plan: "vitrina",
        requestedPlan,
        trialEndsAt: trialEnd(), // prueba gratis de Plus (TRIAL_DAYS)
        // Se guardan todos; el límite del plan se aplica al mostrar la página (ver PLAN_LIMITS).
        products: { create: products.map((p, i) => ({ ...p, position: i })) },
        gallery: { create: gallery.map((url, i) => ({ url, position: i })) },
        referredById,
      },
    });
    if (referredById) await awardReferral(tx, referredById, { id: created.id, name: created.name }, "referido");
    return created;
  });

  await grantOwner(b.id);
  redirect(`/negocio/${b.slug}/admin?nuevo=1`);
}

/** Lee la foto del menú (paso 2 de crear la página). Límite por IP para cuidar el costo. */
export async function readMenuPhoto(fd: FormData): Promise<ReadResult> {
  const h = await headers();
  const ip = h.get("x-real-ip") || (h.get("x-forwarded-for") ?? "").split(",").pop()?.trim() || "local";
  if (!allowMenuRead(`ip:${ip}`)) return { error: "Ya leíste varias fotos. Intenta más tarde o agrega los productos a mano." };
  return readMenu(fd.get("file") as File | null);
}
