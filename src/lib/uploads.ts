/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/**
 * Guarda una imagen en public/uploads y devuelve su URL pública.
 * Sirve para desarrollo y para un servidor propio (con UPLOAD_DIR + Nginx, ver deploy/). En Vercel el disco no es
 * permanente: ahí conviene cambiar esta función por Cloudinary, S3 o Supabase Storage.
 */
export async function saveImage(file: File | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Usa una imagen JPG, PNG o WebP.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("La imagen debe pesar menos de 3 MB.");
  // En el servidor, UPLOAD_DIR apunta a una carpeta fuera del código que Nginx sirve en /uploads
  const dir = process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}
