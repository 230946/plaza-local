#!/bin/bash
# Plaza Local · publicar la última versión (la primera vez y cada actualización).
# Se ejecuta como bunnyburgerdj (el usuario de las aplicaciones), desde la consola SSH:
#   sudo -H -u bunnyburgerdj bash /home/bunnyburgerdj/plaza-local/deploy.sh
set -e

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

echo "▶ Instalando dependencias"
npm ci

echo "▶ Actualizando la base de datos"
# Si un cambio fuera a borrar datos, Prisma se detiene aquí y no aplica nada
npx prisma db push

echo "▶ Compilando (puede tardar unos minutos)"
npm run build

echo "▶ Reiniciando"
if pm2 describe plaza-local >/dev/null 2>&1; then
  pm2 restart plaza-local --update-env
else
  pm2 start npm --name plaza-local -- start -- -p 3002
fi
pm2 save

sleep 4
code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3002/ || true)
if [ "$code" = "200" ]; then echo "✅ Plaza Local publicado"; else echo "⚠️  Respondió $code. Revisa: pm2 logs plaza-local"; exit 1; fi
