# Plaza Local

Centro comercial digital para negocios locales (Girardot, Flandes, Ricaurte y Melgar): directorio de negocios, página propia de cada negocio, menú con pedido por WhatsApp y panel del dueño con PIN.

**Tecnología:** Next.js 15 (App Router) · React 19 · TypeScript · PostgreSQL · Prisma 6.

## Requisitos

- Node.js 20 o superior (`node -v`)
- PostgreSQL 14 o superior. La forma más fácil es con Docker Desktop (`docker compose up -d`), pero sirve cualquier PostgreSQL local o en la nube (Neon, Supabase, Railway).

## Primeros pasos (en la terminal de VS Code)

```bash
# 1. Variables de entorno
copy .env.example .env        # en Windows (en Mac/Linux: cp .env.example .env)
#    Abre .env y cambia AUTH_SECRET por una cadena larga y aleatoria

# 2. Base de datos (si usas Docker)
docker compose up -d

# 3. Dependencias (también genera el cliente de Prisma)
npm install

# 4. Crear las tablas y cargar negocios de ejemplo
npm run db:push
npm run db:seed

# 5. Arrancar
npm run dev
```

Abre http://localhost:3000. Los negocios de ejemplo tienen el PIN **1234**.

## Qué hay en el proyecto

| Ruta | Qué hace |
|---|---|
| `/` | Directorio: buscador, categorías, zonas y planes |
| `/negocio/[slug]` | Página del negocio: redes, información, galería, menú y pedido por WhatsApp |
| `/negocio/[slug]/admin` | Panel del dueño (con PIN): visitas, pedidos, productos más pedidos, QR y edición del menú |
| `/crear` | El comerciante crea su página solo: datos, redes, logo, portada, galería y productos |
| `POST /api/negocios/[slug]/pedido` | Registra un pedido enviado (para las estadísticas) |

```
prisma/
  schema.prisma     Modelos: Business, Product, GalleryImage
  seed.ts           Negocios de ejemplo
src/
  app/              Páginas y acciones del servidor
  components/       Tarjeta de negocio, portada, iconos, ilustración
  lib/              Base de datos, sesión del dueño (PIN), imágenes, formatos
```

## Comandos útiles

- `npm run dev`: servidor de desarrollo
- `npm run db:studio`: ver y editar la base de datos en el navegador (Prisma Studio)
- `npm run typecheck`: revisar tipos de TypeScript
- `npm run build` y `npm start`: versión de producción

## Antes de publicar

- **Imágenes:** hoy se guardan en `public/uploads`. Funciona en un servidor propio (VPS), pero en Vercel el disco no es permanente: cambia `src/lib/uploads.ts` por Cloudinary, S3 o Supabase Storage.
- **PIN del dueño:** es un acceso simple para empezar. Cuando haya clientes que pagan, conviene pasar a inicio de sesión con correo o WhatsApp.
- **Cobro de planes:** el campo `plan` existe en la base de datos, pero todavía no hay pasarela de pago (por ejemplo Bold o Wompi).
- Cambia `NEXT_PUBLIC_SITE_URL` por tu dominio para que el QR y el botón Compartir apunten bien.
