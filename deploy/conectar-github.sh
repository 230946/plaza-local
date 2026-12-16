#!/bin/bash
# PLAZA LOCAL / DJPOS
# © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
# Software de uso propietario y registrado. Prohibida su reproducción,
# distribución o modificación sin autorización expresa del autor.
# Plaza Local · conectar el servidor con GitHub (UNA sola vez, con sudo).
#   sudo bash /home/bunnyburgerdj/plaza-local/deploy/conectar-github.sh 230946/plaza-local
# Después de esto, cada "commit y push" a la rama main se publica solo en unos 2 minutos.
set -euo pipefail

REPO="${1:-230946/plaza-local}"
APP_USER="bunnyburgerdj"
CASA="$(getent passwd "$APP_USER" | cut -d: -f6)"
APP="$CASA/plaza-local"
comoapp() { sudo -H -u "$APP_USER" bash -c "$1"; }

[ "$(id -u)" -eq 0 ] || { echo "❌ Ejecuta con sudo"; exit 1; }
[ -f "$APP/.env" ] || { echo "❌ Primero instala Plaza Local (instalar-servidor.sh)"; exit 1; }
command -v git >/dev/null || apt-get install -y -qq git

echo "▶ Llave de despliegue (solo lectura)"
comoapp 'mkdir -p ~/.ssh && chmod 700 ~/.ssh
if [ ! -f ~/.ssh/plaza_deploy ]; then
  ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/plaza_deploy -C "plaza-deploy@$(hostname)"
  printf "\nHost github-plaza\n  HostName github.com\n  User git\n  IdentityFile ~/.ssh/plaza_deploy\n  IdentitiesOnly yes\n" >> ~/.ssh/config
  chmod 600 ~/.ssh/config
fi
grep -q "^github.com " ~/.ssh/known_hosts 2>/dev/null || ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts 2>/dev/null'

echo
echo "  En GitHub: repositorio $REPO → Settings → Deploy keys → Add deploy key"
echo "  Título: servidor DJPOS · NO marques «Allow write access» · pega esta línea:"
echo
comoapp 'cat ~/.ssh/plaza_deploy.pub'
echo
read -r -p "  Cuando la hayas guardado en GitHub, presiona Enter… " _

PRUEBA="$(comoapp 'ssh -T git@github-plaza' 2>&1 || true)"
if [[ "$PRUEBA" != *"successfully authenticated"* ]]; then
  echo "❌ GitHub no aceptó la llave: $PRUEBA"
  echo "   Revisa que la pegaste en el repositorio $REPO y vuelve a correr este script."
  exit 1
fi
echo "  ✓ GitHub acepta la llave"

echo "▶ Enlazando $APP con GitHub"
comoapp "cd '$APP' && { [ -d .git ] || git init -q -b main; } && { git remote remove origin 2>/dev/null || true; } \
  && git remote add origin 'git@github-plaza:$REPO.git' && git fetch -q origin main && git reset -q --hard origin/main && git branch -q -u origin/main \
  && git log -1 --format='  ✓ Versión en el servidor: %h %s'"

echo "▶ Publicación automática cada 2 minutos"
install -m 755 "$APP/deploy/plaza-vigilar" /usr/local/bin/plaza-vigilar
[ -f "$APP/deploy/plaza-actualizar" ] && install -m 755 "$APP/deploy/plaza-actualizar" /usr/local/bin/plaza-actualizar
cat > /etc/systemd/system/plaza-vigilar.service <<EOF
[Unit]
Description=Plaza Local: publicar cambios nuevos de GitHub
After=network-online.target

[Service]
Type=oneshot
User=$APP_USER
ExecStart=/usr/local/bin/plaza-vigilar
StandardOutput=append:$CASA/plaza-deploy.log
StandardError=append:$CASA/plaza-deploy.log
EOF
cat > /etc/systemd/system/plaza-vigilar.timer <<EOF
[Unit]
Description=Plaza Local: revisar GitHub cada 2 minutos

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min

[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now plaza-vigilar.timer

echo "▶ Publicando la versión de GitHub"
comoapp "bash '$APP/deploy.sh'"

echo
echo "✅ Listo. Desde ahora: commit y push en VS Code → en unos 2 minutos queda publicado."
echo "   Ver el historial:  sudo tail -n 40 $CASA/plaza-deploy.log"
