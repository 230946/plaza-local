/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const COOKIE = "pl_owner";
const MAX_AGE = 60 * 60 * 8; // 8 horas (administrador)
const OWNER_MAX_AGE = 60 * 60 * 2; // 2 horas: el celular del negocio suele ser compartido

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("Falta AUTH_SECRET en el archivo .env (mínimo 16 caracteres).");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("hex");

export const hashPin = (pin: string) => bcrypt.hash(pin, 10);
export const checkPin = (pin: string, hash: string) => bcrypt.compare(pin, hash);
export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);

/** Guarda en una cookie firmada los negocios que el dueño ya desbloqueó. */
export async function grantOwner(businessId: string) {
  const ids = new Set(await ownedIds());
  ids.add(businessId);
  const payload = [...ids].join(".");
  const exp = Math.floor(Date.now() / 1000) + OWNER_MAX_AGE;
  const value = `${payload}|${exp}`;
  (await cookies()).set(COOKIE, `${value}|${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: OWNER_MAX_AGE,
    path: "/",
  });
}

export async function revokeOwner(businessId: string) {
  const ids = (await ownedIds()).filter((id) => id !== businessId);
  const store = await cookies();
  if (!ids.length) {
    store.delete(COOKIE);
    return;
  }
  const exp = Math.floor(Date.now() / 1000) + OWNER_MAX_AGE;
  const value = `${ids.join(".")}|${exp}`;
  store.set(COOKIE, `${value}|${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: OWNER_MAX_AGE,
    path: "/",
  });
}

async function ownedIds(): Promise<string[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  const parts = raw.split("|");
  if (parts.length !== 3) return [];
  const [payload, exp, mac] = parts;
  const expected = sign(`${payload}|${exp}`);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return [];
  if (Number(exp) < Date.now() / 1000) return [];
  return payload.split(".").filter(Boolean);
}

export async function isOwner(businessId: string) {
  return (await ownedIds()).includes(businessId);
}

// ---- Administrador de Plaza Local (publica "Vida en el municipio") ----
const ADMIN_COOKIE = "pl_admin";
// Firma separada de la del dueño (prefijo distinto), para que una cookie nunca sirva por la otra
const signAdmin = (value: string) => sign(`plaza-admin:${value}`);

/** Compara con ADMIN_PASSWORD del .env sin revelar nada por el tiempo de respuesta. */
export function checkAdminPassword(input: string) {
  const real = process.env.ADMIN_PASSWORD ?? "";
  if (real.length < 10) return false; // sin contraseña configurada (o muy corta) no hay acceso
  const a = createHmac("sha256", secret()).update(input).digest();
  const b = createHmac("sha256", secret()).update(real).digest();
  return timingSafeEqual(a, b);
}

export const adminEnabled = () => (process.env.ADMIN_PASSWORD ?? "").length >= 10;

export async function grantAdmin() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `admin|${exp}`;
  (await cookies()).set(ADMIN_COOKIE, `${value}|${signAdmin(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE,
    path: "/",
  });
}

export async function revokeAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin() {
  if (!adminEnabled()) return false;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  const [who, exp, mac] = raw.split("|");
  if (who !== "admin" || !exp || !mac) return false;
  const a = Buffer.from(mac);
  const b = Buffer.from(signAdmin(`${who}|${exp}`));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return Number(exp) > Date.now() / 1000;
}

// Límite de intentos de la contraseña de administrador: 5 cada 15 minutos por IP
const tries = new Map<string, { n: number; until: number }>();
export function adminLoginBlocked(ip: string) {
  const t = tries.get(ip);
  return !!t && t.n >= 5 && t.until > Date.now();
}
export function adminLoginFailed(ip: string) {
  const t = tries.get(ip);
  const fresh = !t || t.until < Date.now();
  tries.set(ip, { n: fresh ? 1 : t.n + 1, until: Date.now() + 15 * 60_000 });
}
export const adminLoginOk = (ip: string) => tries.delete(ip);
