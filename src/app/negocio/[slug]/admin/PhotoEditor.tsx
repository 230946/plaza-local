/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useRef, useState, useTransition } from "react";
import { shrinkImage } from "@/lib/shrinkImage";
import { addPhoto, removePhoto, setBrandImage } from "./actions";

type Props = {
  slug: string;
  logoUrl: string | null;
  coverUrl: string | null;
  photos: { id: string; url: string }[];
  /** Fotos que muestra el plan (null = todas). */
  maxVisible: number | null;
};

const ACCEPT = "image/png,image/jpeg,image/webp";

export function PhotoEditor({ slug, logoUrl, coverUrl, photos, maxVisible }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const galleryInput = useRef<HTMLInputElement>(null);

  async function upload(file: File, send: (fd: FormData) => Promise<{ error?: string }>) {
    const fd = new FormData();
    fd.set("file", await shrinkImage(file));
    return send(fd);
  }

  async function brand(kind: "logo" | "cover", file?: File) {
    if (!file) return;
    setError(null);
    setBusy(kind === "logo" ? "Subiendo logo…" : "Subiendo portada…");
    const r = await upload(file, (fd) => setBrandImage(slug, kind, fd));
    setBusy(null);
    if (r.error) setError(r.error);
  }

  async function gallery(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files];
    for (let i = 0; i < list.length; i++) {
      setBusy(list.length > 1 ? `Subiendo foto ${i + 1} de ${list.length}…` : "Subiendo foto…");
      const r = await upload(list[i], (fd) => addPhoto(slug, fd));
      if (r.error) {
        setError(r.error);
        break;
      }
    }
    setBusy(null);
    if (galleryInput.current) galleryInput.current.value = "";
  }

  const working = !!busy || pending;

  return (
    <div className="box photos" aria-busy={working}>
      <div className="photos-brand">
        <label className="photo-pick is-logo">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="Tu logo" />
          ) : (
            <span aria-hidden="true">🏷️</span>
          )}
          <b>{logoUrl ? "Cambiar logo" : "Subir logo"}</b>
          <input type="file" accept={ACCEPT} disabled={working} onChange={(e) => brand("logo", e.target.files?.[0])} />
        </label>
        <label className="photo-pick cover">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="Tu portada" />
          ) : (
            <span aria-hidden="true">🖼️</span>
          )}
          <b>{coverUrl ? "Cambiar portada" : "Subir portada"}</b>
          <input type="file" accept={ACCEPT} disabled={working} onChange={(e) => brand("cover", e.target.files?.[0])} />
        </label>
      </div>

      <div className="photos-head">
        <b>Galería</b>
        <span className="small">
          {photos.length} {photos.length === 1 ? "foto" : "fotos"}
          {maxVisible !== null ? ` · tu plan muestra ${maxVisible}` : ""}
        </span>
      </div>
      <div className="photos-grid">
        {photos.map((p, i) => (
          <figure key={p.id} className={maxVisible !== null && i >= maxVisible ? "hidden-plan" : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Foto ${i + 1}`} loading="lazy" />
            {maxVisible !== null && i >= maxVisible && <figcaption>No visible con tu plan</figcaption>}
            <button
              type="button"
              aria-label={`Quitar foto ${i + 1}`}
              disabled={working}
              onClick={() => {
                if (confirm("¿Quitar esta foto de tu página?")) start(() => removePhoto(slug, p.id));
              }}
            >
              ✕
            </button>
          </figure>
        ))}
        <label className="photo-add">
          <span aria-hidden="true">＋</span>
          <b>Agregar fotos</b>
          <input ref={galleryInput} type="file" accept={ACCEPT} multiple disabled={working} onChange={(e) => gallery(e.target.files)} />
        </label>
      </div>

      {busy && <p className="small" role="status" style={{ margin: 0 }}>⏳ {busy}</p>}
      {error && <p className="err" role="alert" style={{ margin: 0 }}>{error}</p>}
    </div>
  );
}
