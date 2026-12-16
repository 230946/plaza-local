#!/bin/bash
# PLAZA LOCAL / DJPOS
# © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
# Software de uso propietario y registrado. Prohibida su reproducción,
# distribución o modificación sin autorización expresa del autor.
# Plaza Local · publicar la última versión (la primera vez y cada actualización).
# Se ejecuta como bunnyburgerdj (el usuario de las aplicaciones), desde la consola SSH:
#   sudo -H -u bunnyburgerdj bash /home/bunnyburgerdj/plaza-local/deploy.sh
set -e
# Todo va entre llaves: bash lee el script completo antes de empezar, así no le afecta que la versión nueva lo reemplace mientras corre.
{

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
command -v npm >/dev/null || { echo "❌ Node/npm no está instalado"; exit 1; }
command -v pm2 >/dev/null || npm install -g pm2

# Versión nueva: el paquete plaza-local.tar.gz (subido con "Subir archivo" del SSH) o git pull si es un clon de GitHub
PAQUETE="$HOME/plaza-local.tar.gz"
mkdir -p ~/plaza-local
if [ -f "$PAQUETE" ]; then
  echo "▶ Instalando el paquete $PAQUETE"
  tar -xzf "$PAQUETE" -C ~/plaza-local
  mkdir -p ~/plaza-anteriores && mv "$PAQUETE" ~/plaza-anteriores/plaza-local-$(date +%F-%H%M).tar.gz
elif [ -d ~/plaza-local/.git ]; then
  echo "▶ Bajando cambios de GitHub"
  git -C ~/plaza-local fetch -q origin main && git -C ~/plaza-local reset -q --hard origin/main
elif [ -f ~/plaza-local/package.json ]; then
  echo "▶ No hay paquete nuevo: recompilo la versión que ya está en el servidor"
else
  echo "❌ No encuentro el programa: sube plaza-local.tar.gz a $HOME (ver DEPLOY_MANUAL.md)"; exit 1
fi

cd ~/plaza-local
[ -f .env ] || { echo "❌ Falta el archivo .env (corre primero deploy/instalar-servidor.sh)"; exit 1; }

# Para ir más rápido, solo se reinstala y se toca la base de datos si cambió lo que las afecta.
# Para hacerlo todo completo de nuevo:  COMPLETO=1 plaza-actualizar
huella() { sha256sum "$1" | cut -d' ' -f1; }
LOCK_OK="node_modules/.plaza-lock"      # se borra junto con node_modules
SCHEMA_OK="$HOME/.plaza-schema"

if [ -n "$COMPLETO" ] || [ ! -f "$LOCK_OK" ] || [ "$(cat "$LOCK_OK")" != "$(huella package-lock.json)" ]; then
  echo "▶ Instalando dependencias"
  npm ci
  huella package-lock.json > "$LOCK_OK"
  rm -f "$SCHEMA_OK" # npm ci regenera Prisma: volver a revisar la base de datos
else
  echo "▶ Dependencias sin cambios: no reinstalo"
fi

if [ -n "$COMPLETO" ] || [ ! -f "$SCHEMA_OK" ] || [ "$(cat "$SCHEMA_OK")" != "$(huella prisma/schema.prisma)" ]; then
  echo "▶ Actualizando la base de datos"
  # Si un cambio fuera a borrar datos, Prisma se detiene aquí y no aplica nada
  npx prisma db push
  huella prisma/schema.prisma > "$SCHEMA_OK"
else
  echo "▶ Base de datos sin cambios"
fi

echo "▶ Compilando (puede tardar unos minutos)"
# .next/cache se conserva entre publicaciones: Next solo recompila lo que cambió
export NEXT_TELEMETRY_DISABLED=1
export PLAZA_SERVIDOR=1 # sin revisión de tipos: ya se hizo en el PC (ver next.config.ts)
npm run build

echo "▶ Reiniciando"
if pm2 describe plaza-local >/dev/null 2>&1; then
  pm2 restart plaza-local --update-env
else
  pm2 start npm --name plaza-local -- start -- -p 3002
fi
pm2 save

# Next tarda unos segundos en arrancar: prueba cada 2 s hasta 30 s antes de avisar
echo "▶ Esperando que la página responda..."
code=000
for _ in $(seq 1 15); do
  sleep 2
  code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3002/ || true)
  [ "$code" = "200" ] && break
done
if [ "$code" = "200" ]; then echo "✅ Plaza Local publicado"; else echo "⚠️  Respondió $code después de 30 s. Revisa: pm2 logs plaza-local"; exit 1; fi
exit 0
}
