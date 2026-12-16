/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
// Datos de ejemplo para probar Plaza Local. Ejecuta: npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type P = [name: string, price: number, section?: string, description?: string];
type B = {
  name: string; category: string; zone: string; color: string; slogan: string; about: string;
  whatsapp: string; address: string; instagram?: string; tiktok?: string; facebook?: string;
  open: number; close: number; delivery: boolean; products: P[]; cover?: string; plan?: "vitrina" | "local" | "destacado";
};

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const businesses: B[] = [
  { name: "Asadero El Río", cover: "/img/cat-comidas.jpg", category: "Comidas", zone: "Girardot", color: "#e0453a", slogan: "El pollo asado de la orilla del río",
    about: "Asamos pollo al carbón con la receta de la casa. Ideal para el almuerzo en familia o para llevar al paseo.",
    whatsapp: "3000000001", address: "Cra 10 # 16-24, Girardot", instagram: "asaderoelrio", tiktok: "asaderoelrio", facebook: "asaderoelrio",
    open: 11, close: 22, delivery: true,
    products: [["Medio pollo con papa y arepa", 22000, "Asados", "Pollo al carbón, papa salada y arepa"], ["Pollo entero familiar", 39000, "Asados", "Para 4 personas, con papa, yuca y arepas"], ["Chuzo de cerdo", 12000, "Asados", "250 g con arepa"], ["Limonada de coco", 7000, "Bebidas", "Vaso de 16 oz"], ["Porción de yuca", 5000, "Adiciones"]] },
  { name: "Heladería Polo Norte", cover: "/img/cat-antojos.jpg", category: "Antojos", zone: "Girardot", color: "#2f8fcf", slogan: "Frío del bueno para el calor",
    about: "Helados artesanales, malteadas y copas con fruta fresca de la región.",
    whatsapp: "3000000002", address: "Calle 17 # 9-10, Girardot", instagram: "polonortegir", tiktok: "polonortegir",
    open: 10, close: 22, delivery: true,
    products: [["Copa de 3 sabores", 12000, "Helados", "Con salsa y galleta"], ["Banana split", 15000, "Helados"], ["Malteada de arequipe", 11000, "Malteadas", "16 oz"], ["Paleta de mango biche", 4000, "Paletas"]] },
  { plan: "destacado", name: "Pizzería La Leña", cover: "/img/biz-pizza.jpg", category: "Comidas", zone: "Ricaurte", color: "#a8322a", slogan: "Horno de leña, masa de 48 horas",
    about: "Pizzas al horno de leña con masa madurada y queso costeño.",
    whatsapp: "3000000003", address: "Vía Ricaurte km 1", instagram: "pizzerialalena", facebook: "pizzerialalena",
    open: 16, close: 23, delivery: true,
    products: [["Pizza hawaiana mediana", 32000, "Pizzas", "8 porciones"], ["Pizza de la casa grande", 48000, "Pizzas", "Carnes, champiñones y maíz"], ["Lasaña boloñesa", 24000, "Platos"], ["Gaseosa 1,5 L", 7000, "Bebidas"]] },
  { name: "Panadería Doña Rosa", cover: "/img/cat-panaderia.jpg", category: "Panadería", zone: "Flandes", color: "#d98a1f", slogan: "Pan calientico desde las 5 de la mañana",
    about: "Panadería de barrio con almojábanas, pandebonos y tortas por encargo.",
    whatsapp: "3000000005", address: "Calle 8 # 5-12, Flandes", facebook: "panaderiadonarosa",
    open: 5, close: 20, delivery: true,
    products: [["Pan aliñado", 5000, "Panes"], ["Almojábanas x 6", 9000, "Panes"], ["Torta de naranja", 28000, "Tortas", "Por encargo, 10 porciones"]] },
  { plan: "vitrina", name: "Ferretería La Esquina", cover: "/img/cat-ferreteria.jpg", category: "Ferretería", zone: "Flandes", color: "#0b3d5c", slogan: "Lo que necesitas para tu obra",
    about: "Materiales eléctricos, plomería y herramienta para el hogar.",
    whatsapp: "3000000006", address: "Cra 6 # 9-40, Flandes", open: 7, close: 18, delivery: false,
    products: [["Bombillo LED 12 W", 6500, "Eléctricos"], ["Cinta aislante", 3500, "Eléctricos"], ["Tubo PVC 1/2\" x 3 m", 14000, "Plomería"]] },
];

async function main() {
  const pinHash = await bcrypt.hash("1234", 10);
  for (const b of businesses) {
    const slug = slugify(b.name);
    await prisma.business.deleteMany({ where: { slug } });
    await prisma.business.create({
      data: {
        slug, name: b.name, category: b.category, zone: b.zone, color: b.color, slogan: b.slogan, about: b.about,
        whatsapp: b.whatsapp, address: b.address, instagram: b.instagram ?? "", tiktok: b.tiktok ?? "", facebook: b.facebook ?? "",
        openHour: b.open, closeHour: b.close, delivery: b.delivery, pinHash, plan: b.plan ?? "local", coverUrl: b.cover ?? null,
        products: {
          create: b.products.map(([name, price, section, description], i) => ({
            name, price, section: section ?? "Menú", description: description ?? "", position: i,
          })),
        },
      },
    });
  }
  console.log(`Listo: ${businesses.length} negocios de ejemplo (PIN 1234).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
