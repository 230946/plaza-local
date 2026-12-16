#!/bin/bash
# PLAZA LOCAL / DJPOS
# © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
# Software de uso propietario y registrado. Prohibida su reproducción,
# distribución o modificación sin autorización expresa del autor.
# Plaza Local · instalación inicial del servidor (se corre UNA sola vez, con sudo).
#   sudo bash /home/bunnyburgerdj/plaza-local/deploy/instalar-servidor.sh plaza.djmpos.com
# Instala PostgreSQL, Nginx y Certbot; crea la base de datos, la carpeta de fotos,
# el archivo .env y el sitio en Nginx con HTTPS. No toca DJPOS ni las tiendas de DAMACore.
# Antes: registro DNS tipo A del subdominio apuntando a la IP del servidor (Squarespace → djmpos.com → DNS).
set -euo pipefail

DOMAIN="${1:?Uso: sudo bash instalar-servidor.sh plaza.djmpos.com [usuario]}"
APP_USER="${2:-bunnyburgerdj}"
CASA="$(getent passwd "$APP_USER" | cut -d: -f6)"
[ -n "$CASA" ] || { echo "❌ No existe el usuario $APP_USER."; exit 1; }
APP_DIR="$CASA/plaza-local"
UPLOADS="/var/www/plaza-uploads"
HERE="$(cd "$(dirname "$0")" && pwd)"

[ "$(id -u)" -eq 0 ] || { echo "❌ Ejecuta con sudo"; exit 1; }
[ -d "$APP_DIR" ] || { echo "❌ No encuentro $APP_DIR. Primero clona el repositorio como $APP_USER."; exit 1; }

# El subdominio debe apuntar a este servidor (si no, certbot fallará)
IP_DOMINIO="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}')"
IP_SERVIDOR="$(curl -fs --max-time 5 https://api.ipify.org || true)"
if [ -z "$IP_DOMINIO" ]; then echo "⚠ $DOMAIN todavía no existe en el DNS. Crea el registro A y espera unos minutos."; exit 1; fi
if [ -n "$IP_SERVIDOR" ] && [ "$IP_DOMINIO" != "$IP_SERVIDOR" ]; then
  echo "⚠ $DOMAIN apunta a $IP_DOMINIO, pero este servidor es $IP_SERVIDOR. Corrige el registro DNS."; exit 1; fi

# El puerto 80 debe estar libre o ser de Nginx (si BunnyDJPOS lo usa directo, avisa y no sigue)
if ss -ltnp | grep -E ':80\s' | grep -vq nginx; then
  echo "❌ El puerto 80 lo está usando otro programa (no Nginx):"
  ss -ltnp | grep -E ':80\s'
  echo "   Revisa cómo se publica BunnyDJPOS antes de seguir; no cambié nada."
  exit 1
fi
if ss -ltn | grep -q ':3002\s'; then
  echo "⚠️  El puerto 3002 ya está en uso. Plaza Local lo necesita; revisa con: sudo ss -ltnp | grep 3002"
  exit 1
fi

echo "▶ Memoria de intercambio (swap) para que el build no se quede sin memoria"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "▶ Paquetes: PostgreSQL, Nginx, Certbot"
apt-get update -qq
apt-get install -y -qq postgresql nginx certbot python3-certbot-nginx openssl
systemctl enable --now postgresql nginx

echo "▶ Base de datos"
ENV_FILE="$APP_DIR/.env"
if sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='plaza'" | grep -q 1; then
  echo "  El usuario 'plaza' ya existe en PostgreSQL; no lo cambio."
  DB_URL=""
else
  DB_PASS="$(openssl rand -hex 24)"
  sudo -u postgres psql -q -c "create user plaza with password '$DB_PASS';"
  sudo -u postgres psql -q -c "create database plaza_local owner plaza;"
  DB_URL="postgresql://plaza:$DB_PASS@localhost:5432/plaza_local?schema=public"
fi

echo "▶ Carpeta de fotos: $UPLOADS"
mkdir -p "$UPLOADS"
chown "$APP_USER:$APP_USER" "$UPLOADS"
chmod 755 "$UPLOADS"

echo "▶ Archivo .env"
if [ -f "$ENV_FILE" ]; then
  echo "  Ya existe $ENV_FILE; no lo sobrescribo."
else
  [ -n "$DB_URL" ] || { echo "❌ No hay .env y no pude crear la contraseña de la base. Créalo a mano (ver DEPLOY_MANUAL.md)."; exit 1; }
  cat > "$ENV_FILE" <<EOF
DATABASE_URL="$DB_URL"
AUTH_SECRET="$(openssl rand -hex 32)"
NEXT_PUBLIC_SITE_URL="https://$DOMAIN"
UPLOAD_DIR="$UPLOADS"
# Contraseña del administrador (publica «Vida en el municipio» en /admin). Cámbiala por una tuya.
ADMIN_PASSWORD="$(openssl rand -base64 18 | tr -d '/+=')"
# Tu WhatsApp real (para ayuda en pagos)
PLAZA_WHATSAPP=""
# Bold · Botón de pagos (llaves de pruebas primero)
BOLD_API_KEY=""
BOLD_SECRET_KEY=""
EOF
  chown "$APP_USER:$APP_USER" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
fi

echo "▶ Nginx para $DOMAIN"
sed "s#__DOMAIN__#$DOMAIN#g; s#__UPLOADS__#$UPLOADS#g" "$HERE/nginx-plaza.conf" > /etc/nginx/sites-available/plaza-local
ln -sf /etc/nginx/sites-available/plaza-local /etc/nginx/sites-enabled/plaza-local
nginx -t
systemctl reload nginx

echo "▶ Certificado HTTPS (Let's Encrypt)"
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect \
  || { echo "⚠ certbot falló. Revisa el DNS y repite: sudo certbot --nginx -d $DOMAIN"; exit 1; }

echo
echo "✅ Servidor listo. Ahora:"
echo "   1) Completa PLAZA_WHATSAPP y las llaves de Bold:  sudo nano $ENV_FILE"
echo "   2) Publica:  sudo -H -u $APP_USER bash $APP_DIR/deploy.sh"
