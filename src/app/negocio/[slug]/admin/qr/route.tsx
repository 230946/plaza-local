/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { isOwner } from "@/lib/auth";
import { categoryLabel, limitsOf, ZONES_TEXT } from "@/lib/constants";

/**
 * Afiche para imprimir (PNG tamaño media carta a 150 ppp): nombre del negocio, su QR y la publicidad de Plaza Local.
 * Solo para el dueño y en los planes que incluyen el QR.
 */

export const dynamic = "force-dynamic";

const W = 1240, H = 1754;
const INK = "#10212d", CORAL = "#ff5a3c";

const file = (...p: string[]) => readFile(path.join(process.cwd(), ...p));

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await prisma.business.findUnique({ where: { slug } });
  if (!b || !(await isOwner(b.id))) return new Response("No autorizado", { status: 403 });
  if (!limitsOf(b).qr) return new Response("Tu plan no incluye el código QR", { status: 403 });

  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const url = `${site}/negocio/${b.slug}`;
  const shortSite = site.replace(/^https?:\/\//, "");
  const [qr, logo, regular, bold] = await Promise.all([
    QRCode.toDataURL(url, { width: 720, margin: 0, errorCorrectionLevel: "M", color: { dark: INK, light: "#ffffff" } }),
    file("public", "img", "djpos-logo.png"),
    file("src", "assets", "fonts", "archivo-500.woff"),
    file("src", "assets", "fonts", "archivo-800.woff"),
  ]);
  const color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : INK;
  const place = [categoryLabel(b.category), b.barrio ? `${b.barrio}, ${b.zone}` : b.zone].join(" · ");
  const food = ["Comidas", "Antojos", "Bares", "Panadería"].includes(b.category);
  const nameSize = b.name.length > 26 ? 76 : b.name.length > 16 ? 92 : 112;

  const img = new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: color, fontFamily: "Archivo", color: INK }}>
        {/* Encabezado con el nombre */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "90px 80px 56px", color: "#fff", textAlign: "center" }}>
          <div style={{ display: "flex", background: "rgba(255,255,255,.18)", border: "3px solid rgba(255,255,255,.55)", borderRadius: 99, padding: "10px 30px", fontSize: 30, fontWeight: 800, letterSpacing: 4 }}>
            {food ? "MENÚ DIGITAL" : "CATÁLOGO DIGITAL"}
          </div>
          <div style={{ display: "flex", marginTop: 34, fontSize: nameSize, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, textAlign: "center", justifyContent: "center" }}>
            {b.name}
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 36, fontWeight: 500, opacity: 0.92 }}>{place}</div>
        </div>

        {/* Tarjeta con el QR */}
        <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", margin: "0 90px", padding: "60px 60px 50px", background: "#fff", borderRadius: 48, boxShadow: "0 30px 60px rgba(0,0,0,.22)" }}>
          <div style={{ display: "flex", fontSize: 58, fontWeight: 800, letterSpacing: -1 }}>Escanea y pide</div>
          <div style={{ display: "flex", marginTop: 10, fontSize: 32, fontWeight: 500, color: "#4b5a66" }}>{food ? "Mira el menú, los precios y escríbenos por WhatsApp" : "Mira nuestros productos y precios, y escríbenos por WhatsApp"}</div>
          <div style={{ display: "flex", marginTop: 46, padding: 28, borderRadius: 36, border: `8px solid ${color}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={620} height={620} alt="" />
          </div>
          <div style={{ display: "flex", marginTop: 40, fontSize: 30, fontWeight: 800, color: "#4b5a66" }}>{`${shortSite}/negocio/${b.slug}`}</div>
        </div>

        {/* Publicidad de Plaza Local */}
        <div style={{ display: "flex", alignItems: "center", gap: 34, margin: "56px 0 0", padding: "44px 90px 54px", background: INK, color: "#fff" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${logo.toString("base64")}`} width={124} height={124} style={{ borderRadius: 999 }} alt="" />
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
              Encuéntranos en <span style={{ color: "#ffd23f", marginLeft: 12 }}>Plaza Local</span>
            </div>
            <div style={{ display: "flex", marginTop: 6, fontSize: 27, fontWeight: 500, opacity: 0.85 }}>
              {`Los negocios de ${ZONES_TEXT} en un solo lugar`}
            </div>
            <div style={{ display: "flex", marginTop: 14, fontSize: 28, fontWeight: 800 }}>
              ¿Tienes un negocio? Crea tu página gratis en <span style={{ color: CORAL, marginLeft: 10 }}>{shortSite}</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "Archivo", data: regular, weight: 500, style: "normal" },
        { name: "Archivo", data: bold, weight: 800, style: "normal" },
      ],
    },
  );
  img.headers.set("Content-Disposition", `attachment; filename="qr-${b.slug}.png"`);
  img.headers.set("Cache-Control", "private, no-store");
  return img;
}
