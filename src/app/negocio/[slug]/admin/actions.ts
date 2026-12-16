/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { checkPin, grantOwner, isOwner, revokeOwner } from "@/lib/auth";
import { cleanHandle, cleanWebsite, onlyDigits, slugify } from "@/lib/format";
import { readScheduleForm } from "@/lib/schedule";
import { coordsFromShortLink, inRegion, parseCoords } from "@/lib/location";
import { fromLocalInput } from "@/lib/posts";
import { saveImage } from "@/lib/uploads";
import { redirect } from "next/navigation";
import { CATEGORIES, CATEGORY_COLORS, limitsOf, MERCHANT_POST_KINDS, PAY_OPTIONS, ZONES } from "@/lib/constants";
import { activatePayment, boldKeys, canSimulatePayments, newOrderId } from "@/lib/payments";
import { redeemPrize } from "@/lib/referrals";
import { allowMenuRead, readMenu, type MenuItem, type ReadResult } from "@/lib/menuReader";

export type PinState = { error?: string };

// Límite simple de intentos por negocio (en memoria del servidor)
const attempts = new Map<string, { n: number; until: number }>();

export async function unlock(slug: string, _prev: PinState, fd: FormData): Promise<PinState> {
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, pinHash: true } });
  if (!b) return { error: "Negocio no encontrado." };
  const a = attempts.get(b.id);
  if (a && a.n >= 5 && a.until > Date.now()) return { error: "Demasiados intentos. Espera 10 minutos." };
  const pin = onlyDigits(String(fd.get("pin") ?? ""));
  if (!(await checkPin(pin, b.pinHash))) {
    const n = (a && a.until > Date.now() ? a.n : 0) + 1;
    attempts.set(b.id, { n, until: Date.now() + 10 * 60 * 1000 });
    return { error: "PIN incorrecto." };
  }
  attempts.delete(b.id);
  await grantOwner(b.id);
  revalidatePath(`/negocio/${slug}/admin`);
  return {};
}

async function ownBusiness(slug: string) {
  const b = await prisma.business.findUnique({ where: { slug }, select: { id: true } });
  if (!b || !(await isOwner(b.id))) throw new Error("No autorizado");
  return b.id;
}

function refresh(slug: string) {
  revalidatePath(`/negocio/${slug}/admin`);
  revalidatePath(`/negocio/${slug}/admin/pagar`);
  revalidatePath(`/negocio/${slug}`);
}

export async function lock(slug: string) {
  const id = await ownBusiness(slug).catch(() => null);
  if (id) await revokeOwner(id);
  revalidatePath(`/negocio/${slug}/admin`);
}

export async function setPrice(slug: string, productId: string, price: number) {
  const businessId = await ownBusiness(slug);
  if (!Number.isInteger(price) || price <= 0 || price > 100_000_000) return;
  await prisma.product.updateMany({ where: { id: productId, businessId }, data: { price } });
  refresh(slug);
}

export async function setAvailable(slug: string, productId: string, available: boolean) {
  const businessId = await ownBusiness(slug);
  await prisma.product.updateMany({ where: { id: productId, businessId }, data: { available } });
  refresh(slug);
}

export async function removeProduct(slug: string, productId: string) {
  const businessId = await ownBusiness(slug);
  await prisma.product.deleteMany({ where: { id: productId, businessId } });
  refresh(slug);
}

/**
 * El dueño elige cómo pagar: se guarda la solicitud y se abre el link de pago.
 * No activa el plan: eso pasa cuando se confirma el pago.
 */
export async function payPlan(slug: string, optionId: string) {
  const businessId = await ownBusiness(slug);
  const opt = PAY_OPTIONS.find((o) => o.id === optionId);
  if (!opt) return;
  const keys = boldKeys();
  if (!keys && !canSimulatePayments()) redirect(`/negocio/${slug}/admin/pagar?sinpago=1`);

  const orderId = newOrderId();
  await prisma.$transaction([
    prisma.payment.create({ data: { orderId, businessId, option: opt.id, plan: opt.plan, period: opt.period, amount: opt.amount } }),
    prisma.business.update({ where: { id: businessId }, data: { requestedPlan: opt.plan, requestedPeriod: opt.period } }),
  ]);
  refresh(slug);
  redirect(`/negocio/${slug}/admin/pagar/checkout?orden=${orderId}`);
}

/** El dueño eligió un plan pagado por error: borra la solicitud y sigue con el plan Gratis (la prueba no se toca). */
export async function keepFreePlan(slug: string) {
  const id = await ownBusiness(slug);
  await prisma.business.update({ where: { id }, data: { requestedPlan: null, requestedPeriod: null } });
  refresh(slug);
  redirect(`/negocio/${slug}/admin?gratis=1`);
}

/** Solo en desarrollo y sin llaves de Bold: hace de cuenta que Bold aprobó el pago (usa la misma activación que el real). */
export async function approveSimulatedPayment(slug: string, orderId: string) {
  if (!canSimulatePayments() || boldKeys()) throw new Error("El pago simulado solo existe en desarrollo y sin llaves de Bold.");
  const businessId = await ownBusiness(slug);
  const pay = await prisma.payment.findUnique({ where: { orderId }, select: { businessId: true } });
  if (pay?.businessId !== businessId) return;
  await activatePayment(orderId);
  refresh(slug);
  redirect(`/negocio/${slug}/admin?pagado=1`);
}

export async function addProduct(slug: string, fd: FormData) {
  const businessId = await ownBusiness(slug);
  const name = String(fd.get("name") ?? "").trim().slice(0, 50);
  const price = parseInt(onlyDigits(String(fd.get("price") ?? "")), 10);
  if (!name || !price) return;
  const b = await prisma.business.findUnique({ where: { id: businessId }, select: { plan: true, trialEndsAt: true, planUntil: true, _count: { select: { products: true } } } });
  const max = b ? limitsOf(b).maxProducts : 0;
  if (max !== null && (b?._count.products ?? 0) >= max) return;
  const last = await prisma.product.findFirst({ where: { businessId }, orderBy: { position: "desc" }, select: { position: true } });
  await prisma.product.create({
    data: {
      businessId, name, price: Math.min(price, 100_000_000),
      section: String(fd.get("section") ?? "").trim().slice(0, 30) || "Menú",
      description: String(fd.get("description") ?? "").trim().slice(0, 80),
      position: (last?.position ?? -1) + 1,
    },
  });
  refresh(slug);
}

// ---- «Vida en el municipio»: el comerciante publica sus eventos y planes (salen de una vez) ----

/** Publica un evento o plan del negocio. Vuelve al panel con ?vida=ok o ?vida=<error>. */
export async function addPost(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const back = (msg: string): never => redirect(`/negocio/${slug}/admin?vida=${encodeURIComponent(msg)}#vida`);
  const b = await prisma.business.findUnique({
    where: { id },
    select: { zone: true, plan: true, trialEndsAt: true, planUntil: true, _count: { select: { posts: { where: { published: true } } } } },
  });
  if (!b) back("No encontré tu negocio.");
  const max = limitsOf(b!).maxPosts;
  if (b!._count.posts >= max) back(`Tu plan permite ${max} ${max === 1 ? "publicación" : "publicaciones"} a la vez. Borra una o mejora tu plan.`);

  const title = String(fd.get("title") ?? "").trim();
  const summary = String(fd.get("summary") ?? "").trim();
  const body = String(fd.get("body") ?? "").trim();
  const kind = String(fd.get("kind") ?? "");
  const eventRaw = String(fd.get("eventDate") ?? "");
  if (title.length < 4 || title.length > 120) back("El título debe tener entre 4 y 120 caracteres.");
  if (summary.length > 240) back("El resumen debe tener máximo 240 caracteres.");
  if (body.length > 4000) back("El texto es muy largo (máximo 4.000 caracteres).");
  if (!MERCHANT_POST_KINDS.includes(kind as never)) back("Elige si es un evento o un plan.");
  const eventDate = eventRaw ? fromLocalInput(eventRaw) : null;
  if (kind === "Eventos" && !eventDate) back("Los eventos necesitan fecha y hora.");
  if (eventDate && eventDate.getTime() < Date.now() - 3600_000) back("La fecha del evento ya pasó.");

  let coverUrl: string | null = null;
  try {
    coverUrl = await saveImage(fd.get("cover") as File | null);
  } catch (e) {
    back(e instanceof Error ? e.message : "No pude guardar la foto.");
  }

  const postSlug = `${slugify(title).slice(0, 60)}-${randomBytes(2).toString("hex")}`;
  await prisma.post.create({
    data: {
      slug: postSlug, title, summary, body, kind, coverUrl, businessId: id, zone: b!.zone,
      eventDate: kind === "Eventos" ? eventDate : null, published: true,
    },
  });
  refreshVida(slug);
  redirect(`/negocio/${slug}/admin?vida=ok#vida`);
}

export async function removePost(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  await prisma.post.deleteMany({ where: { id: String(fd.get("id") ?? ""), businessId: id } });
  refreshVida(slug);
  redirect(`/negocio/${slug}/admin?vida=borrada#vida`);
}

function refreshVida(slug: string) {
  refresh(slug);
  revalidatePath("/");
  revalidatePath("/vida");
}

/** Canjea puntos de referidos por un premio (meses de plan). */
export async function redeem(slug: string, prizeId: string) {
  const businessId = await ownBusiness(slug);
  const r = await redeemPrize(businessId, prizeId);
  refresh(slug);
  redirect(`/negocio/${slug}/admin?canje=${r.ok ? "ok" : r.error}#puntos`);
}

// ---- Fotos: logo, portada y galería ----

/** Tope práctico de fotos guardadas en la galería (los planes pagos las muestran todas). */
const MAX_GALLERY = 40;
export type PhotoResult = { error?: string };
const photoError = (e: unknown) => ({ error: e instanceof Error && e.message !== "No autorizado" ? e.message : "No se pudo guardar la foto." });

/** Cambia el logo o la portada. El archivo llega en el campo "file". */
export async function setBrandImage(slug: string, kind: "logo" | "cover", fd: FormData): Promise<PhotoResult> {
  try {
    const id = await ownBusiness(slug);
    if (kind !== "logo" && kind !== "cover") return { error: "Foto no válida." };
    const url = await saveImage(fd.get("file") as File | null);
    if (!url) return { error: "Elige una foto." };
    await prisma.business.update({ where: { id }, data: kind === "logo" ? { logoUrl: url } : { coverUrl: url } });
  } catch (e) {
    return photoError(e);
  }
  refresh(slug);
  return {};
}

/** Agrega una foto a la galería (de a una, para no pasar el límite de tamaño de cada envío). */
export async function addPhoto(slug: string, fd: FormData): Promise<PhotoResult> {
  try {
    const id = await ownBusiness(slug);
    const b = await prisma.business.findUnique({
      where: { id },
      select: { plan: true, trialEndsAt: true, planUntil: true, _count: { select: { gallery: true } } },
    });
    if (!b) return { error: "No encontré tu negocio." };
    const max = Math.min(limitsOf(b).maxPhotos ?? MAX_GALLERY, MAX_GALLERY);
    if (b._count.gallery >= max)
      return { error: max < MAX_GALLERY ? `Tu plan permite ${max} fotos. Quita una o pasa al plan Plus para subir todas las que quieras.` : `Llegaste a ${max} fotos. Quita alguna para subir otra.` };
    const url = await saveImage(fd.get("file") as File | null);
    if (!url) return { error: "Elige una foto." };
    const last = await prisma.galleryImage.findFirst({ where: { businessId: id }, orderBy: { position: "desc" }, select: { position: true } });
    await prisma.galleryImage.create({ data: { businessId: id, url, position: (last?.position ?? -1) + 1 } });
  } catch (e) {
    return photoError(e);
  }
  refresh(slug);
  return {};
}

export async function removePhoto(slug: string, photoId: string) {
  const businessId = await ownBusiness(slug);
  await prisma.galleryImage.deleteMany({ where: { id: photoId, businessId } });
  refresh(slug);
}

// ---- Foto del menú → productos ----

export async function readMenuPhoto(slug: string, fd: FormData): Promise<ReadResult> {
  let id: string;
  try {
    id = await ownBusiness(slug);
  } catch {
    return { error: "Tu sesión se cerró. Vuelve a entrar con tu PIN." };
  }
  if (!allowMenuRead(`biz:${id}`)) return { error: "Ya leíste varias fotos esta hora. Intenta más tarde." };
  return readMenu(fd.get("file") as File | null);
}

/** Agrega de una vez los productos leídos (y revisados por el dueño). */
export async function addProducts(slug: string, items: MenuItem[]): Promise<{ added: number; error?: string }> {
  const businessId = await ownBusiness(slug);
  const b = await prisma.business.findUnique({ where: { id: businessId }, select: { plan: true, trialEndsAt: true, planUntil: true, _count: { select: { products: true } } } });
  if (!b) return { added: 0, error: "No encontré tu negocio." };
  const max = limitsOf(b).maxProducts;
  const room = max === null ? 200 : Math.max(0, max - b._count.products);
  const clean = (Array.isArray(items) ? items : [])
    .filter((p) => p && typeof p.name === "string" && p.name.trim() && Number.isInteger(p.price) && p.price > 0)
    .slice(0, room)
    .map((p) => ({
      name: p.name.trim().slice(0, 50),
      price: Math.min(p.price, 100_000_000),
      section: (typeof p.section === "string" && p.section.trim() ? p.section.trim() : "Menú").slice(0, 30),
      description: (typeof p.description === "string" ? p.description.trim() : "").slice(0, 80),
    }));
  if (!clean.length) return { added: 0, error: room === 0 ? `Tu plan permite ${max} productos. Pasa al plan Plus para agregar más.` : "No hay productos para agregar." };
  const last = await prisma.product.findFirst({ where: { businessId }, orderBy: { position: "desc" }, select: { position: true } });
  const start = (last?.position ?? -1) + 1;
  await prisma.product.createMany({ data: clean.map((p, i) => ({ ...p, businessId, position: start + i })) });
  refresh(slug);
  return { added: clean.length, error: clean.length < items.length ? `Se agregaron ${clean.length}: tu plan no permite más.` : undefined };
}

// ---- Categoría (todos los planes) ----

export async function setCategory(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const category = String(fd.get("category") ?? "");
  if (!CATEGORIES.includes(category as never)) redirect(`/negocio/${slug}/admin?cat=mala#categoria`);
  const b = await prisma.business.findUniqueOrThrow({ where: { id }, select: { category: true, color: true } });
  // El color va con la categoría (portada sin foto, tarjeta). Si el negocio no lo cambió, se cambia con ella.
  const keepColor = b.color !== (CATEGORY_COLORS[b.category] ?? "#0b3d5c");
  await prisma.business.update({
    where: { id },
    data: { category, ...(keepColor ? {} : { color: CATEGORY_COLORS[category] ?? "#0b3d5c" }) },
  });
  refresh(slug);
  revalidatePath("/");
  redirect(`/negocio/${slug}/admin?cat=ok#categoria`);
}

// ---- Barrio y dirección (todos los planes) ----

export async function setAddress(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const barrio = String(fd.get("barrio") ?? "").trim().slice(0, 40);
  const address = String(fd.get("address") ?? "").trim().slice(0, 60);
  if (!barrio || !address) redirect(`/negocio/${slug}/admin?dir=falta#direccion`);
  await prisma.business.update({ where: { id }, data: { barrio, address } });
  refresh(slug);
  redirect(`/negocio/${slug}/admin?dir=ok#direccion`);
}

// ---- Punto exacto en el mapa (todos los planes) ----
// Llega como lat/lng (botón «usar mi ubicación») o como texto: coordenadas o un enlace de Google Maps, largo o corto.

export async function setLocation(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const back = (code: string) => redirect(`/negocio/${slug}/admin?ubi=${code}#ubicacion`);
  if (fd.get("remove") === "1") {
    await prisma.business.update({ where: { id }, data: { lat: null, lng: null } });
    refresh(slug);
    back("quitada");
  }
  const text = String(fd.get("link") ?? "").trim().slice(0, 500);
  const lat = Number(fd.get("lat")), lng = Number(fd.get("lng"));
  const point =
    fd.get("lat") && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : text ? parseCoords(text) ?? (await coordsFromShortLink(text)) : null;
  if (!point) back(text ? "nolee" : "falta");
  if (!inRegion(point!.lat, point!.lng)) back("lejos");
  await prisma.business.update({ where: { id }, data: { lat: Math.round(point!.lat * 1e6) / 1e6, lng: Math.round(point!.lng * 1e6) / 1e6 } });
  refresh(slug);
  back("ok");
}

// ---- Datos del negocio: nombre, municipio, WhatsApp, textos y redes (todos los planes) ----
// El slug (la dirección de la página) no cambia al renombrar, para que el QR y los enlaces ya compartidos sigan sirviendo.

export async function setInfo(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const str = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const name = str("name", 40);
  const zone = str("zone", 30);
  const whatsapp = onlyDigits(str("whatsapp", 15));
  const back = (code: string) => redirect(`/negocio/${slug}/admin?info=${code}#datos`);
  if (!name) back("nombre");
  if (whatsapp.length < 7) back("wa");
  if (!ZONES.includes(zone as never)) back("zona");
  await prisma.business.update({
    where: { id },
    data: {
      name, zone, whatsapp,
      slogan: str("slogan", 60),
      about: str("about", 400),
      instagram: cleanHandle(str("instagram", 30)),
      tiktok: cleanHandle(str("tiktok", 30)),
      facebook: cleanHandle(str("facebook", 50)),
    },
  });
  refresh(slug);
  revalidatePath("/");
  redirect(`/negocio/${slug}/admin?info=ok#datos`);
}

// ---- Días, horario y domicilios (todos los planes) ----

export async function setSchedule(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const hours = readScheduleForm(fd);
  if (!hours.ok) redirect(`/negocio/${slug}/admin?hor=${encodeURIComponent(hours.error)}#horario`);
  const { openHour, closeHour, openDays, shifts, holidayMode, restShift } = hours;
  await prisma.business.update({
    where: { id },
    data: { openHour, closeHour, openDays, schedule: JSON.stringify(shifts), holidayMode, restShift, delivery: fd.get("delivery") === "on" },
  });
  refresh(slug);
  redirect(`/negocio/${slug}/admin?hor=ok#horario`);
}

// ---- Página web del negocio (se muestra desde el plan Plus) ----

export async function setWebsite(slug: string, fd: FormData) {
  const id = await ownBusiness(slug);
  const website = cleanWebsite(String(fd.get("website") ?? "").slice(0, 200));
  if (website === null) redirect(`/negocio/${slug}/admin?web=mala#web`);
  await prisma.business.update({ where: { id }, data: { website } });
  refresh(slug);
  redirect(`/negocio/${slug}/admin?web=ok#web`);
}
