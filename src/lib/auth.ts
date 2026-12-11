import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const COOKIE = "pl_owner";
const MAX_AGE = 60 * 60 * 8; // 8 horas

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
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${payload}|${exp}`;
  (await cookies()).set(COOKIE, `${value}|${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE,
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
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${ids.join(".")}|${exp}`;
  store.set(COOKIE, `${value}|${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE,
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
