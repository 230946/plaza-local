/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
"use client";

import { useState } from "react";
import { setLocation } from "./actions";

/**
 * Punto exacto del negocio en el mapa. Dos formas: estando en el negocio, «Usar mi ubicación» (GPS del celular),
 * o pegar el enlace de Google Maps o las coordenadas.
 */
export function LocationPicker({ slug, lat, lng }: { slug: string; lat: number | null; lng: number | null }) {
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState("");
  const action = setLocation.bind(null, slug);

  const locate = () => {
    if (!navigator.geolocation) return setMsg("Este celular no permite usar la ubicación. Pega el enlace de Google Maps.");
    setMsg("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGps({ lat: p.coords.latitude, lng: p.coords.longitude });
        setMsg(p.coords.accuracy > 100 ? `Ubicación aproximada (±${Math.round(p.coords.accuracy)} m). Si puedes, sal a un lugar abierto y vuelve a intentarlo.` : "");
      },
      () => setMsg("No pudimos leer tu ubicación. Revisa que el permiso de ubicación esté activado, o pega el enlace de Google Maps."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="box f">
      {lat != null && lng != null ? (
        <p className="small" style={{ margin: 0 }}>
          ✅ Tu negocio tiene su punto en el mapa.{" "}
          <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noopener noreferrer">Ver en Google Maps</a>
        </p>
      ) : (
        <p className="small" style={{ margin: 0 }}>
          Sin punto exacto, Google Maps busca por tu dirección y a veces muestra un sitio aproximado. Marca el punto para que llegue justo a tu puerta.
        </p>
      )}

      {gps ? (
        <form action={action} className="f" style={{ gap: 8 }}>
          <input type="hidden" name="lat" value={gps.lat} />
          <input type="hidden" name="lng" value={gps.lng} />
          <p className="small" style={{ margin: 0 }}>
            Encontramos tu ubicación.{" "}
            <a href={`https://www.google.com/maps/search/?api=1&query=${gps.lat},${gps.lng}`} target="_blank" rel="noopener noreferrer">Revisa que sea tu negocio</a> y guarda.
          </p>
          <button className="btn" type="submit">Guardar este punto</button>
        </form>
      ) : (
        <button className="btn ghost" type="button" onClick={locate}>📍 Estoy en mi negocio: usar mi ubicación</button>
      )}
      {msg && <p className="small warn-note" style={{ margin: 0 }}>{msg}</p>}

      <form action={action} className="f" style={{ gap: 8 }}>
        <label>O pega el enlace de Google Maps
          <input name="link" type="text" inputMode="url" maxLength={500} placeholder="https://maps.app.goo.gl/…" />
        </label>
        <button className="btn ghost" type="submit">Guardar enlace</button>
        <p className="small" style={{ margin: 0 }}>En Google Maps, busca o toca tu negocio, luego «Compartir» → «Copiar vínculo», y pégalo aquí.</p>
      </form>

      {lat != null && (
        <form action={action}>
          <input type="hidden" name="remove" value="1" />
          <button className="btn ghost sm" type="submit">Quitar el punto del mapa</button>
        </form>
      )}
    </div>
  );
}
