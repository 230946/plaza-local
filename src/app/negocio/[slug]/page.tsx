/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { capTo, limitsOf } from "@/lib/constants";
import { colombiaDay } from "@/lib/format";
import { ProfileView } from "./ProfileView";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const b = await prisma.business.findUnique({ where: { slug }, select: { name: true, slogan: true } });
  return b ? { title: b.name, description: b.slogan } : {};
}

export default async function BusinessPage({ params }: Params) {
  const { slug } = await params;
  const b = await prisma.business.findUnique({
    where: { slug },
    include: {
      products: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      gallery: { orderBy: { position: "asc" } },
    },
  });
  if (!b || !b.active) notFound();

  // Cuenta la visita (sin bloquear la página si falla)
  const day = colombiaDay();
  prisma
    .$transaction([
      prisma.business.update({ where: { id: b.id }, data: { views: { increment: 1 } } }),
      prisma.dailyStat.upsert({
        where: { businessId_day: { businessId: b.id, day } },
        create: { businessId: b.id, day, views: 1 },
        update: { views: { increment: 1 } },
      }),
    ])
    .catch(() => {});

  // Lo que ve el público depende del plan activo; lo demás queda guardado
  const limits = limitsOf(b);
  const products = capTo(b.products, limits.maxProducts);
  const gallery = capTo(b.gallery, limits.maxPhotos);

  return (
    <ProfileView
      b={{
        slug: b.slug, name: b.name, slogan: b.slogan, about: b.about, category: b.category, zone: b.zone,
        color: b.color, coverUrl: b.coverUrl, logoUrl: b.logoUrl, whatsapp: b.whatsapp, address: b.address, barrio: b.barrio, lat: b.lat, lng: b.lng,
        // Las redes se muestran desde el plan Plus (en el plan Gratis quedan guardadas, sin mostrarse)
        instagram: limits.social ? b.instagram : "", tiktok: limits.social ? b.tiktok : "", facebook: limits.social ? b.facebook : "", website: limits.social ? b.website : "", openHour: b.openHour, closeHour: b.closeHour, openDays: b.openDays, schedule: b.schedule, holidayMode: b.holidayMode, restShift: b.restShift,
        delivery: b.delivery,
        products: products.map((p) => ({
          id: p.id, name: p.name, price: p.price, section: p.section, description: p.description, available: p.available,
        })),
        gallery: gallery.map((g) => g.url),
      }}
      features={{ cart: limits.cart, sections: limits.sections }}
      siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? ""}
    />
  );
}
