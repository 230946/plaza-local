# PLAZA LOCAL / DJPOS
# © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
# Software de uso propietario y registrado. Prohibida su reproducción,
# distribución o modificación sin autorización expresa del autor.
# Plaza Local · publicar desde tu PC con un clic (en VS Code: npm run publicar)
# Guarda los cambios en git, crea el paquete, lo sube al servidor y lo publica.
# Usa la llave SSH ~/.ssh/bunnydjpos_deploy. Si no te deja entrar, usa el método manual (DEPLOY_MANUAL.md).
param(
  [string]$Mensaje = "Actualización $(Get-Date -Format 'yyyy-MM-dd HH:mm')",
  [string]$Usuario = "bunnyburgerdj",
  [string]$Servidor = "34.30.112.71"
)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$llave = Join-Path $HOME ".ssh\bunnydjpos_deploy"

Write-Host "▶ Revisando el código"
npm run typecheck
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Hay errores en el código: corrígelos antes de publicar."; exit 1 }

if (git status --porcelain) {
  Write-Host "▶ Guardando cambios: $Mensaje"
  git add -A
  git commit -q -m $Mensaje
}

Write-Host "▶ Creando paquete"
git archive --format=tar.gz -o plaza-local.tar.gz HEAD

Write-Host "▶ Subiendo a $Servidor"
scp -i $llave -o IdentitiesOnly=yes plaza-local.tar.gz "${Usuario}@${Servidor}:~/plaza-local.tar.gz"
if ($LASTEXITCODE -ne 0) { Write-Host "❌ No pude subir el paquete. Usa 'Subir archivo' en el SSH del navegador."; exit 1 }

Write-Host "▶ Publicando (tarda unos minutos)"
ssh -i $llave -o IdentitiesOnly=yes "${Usuario}@${Servidor}" "plaza-actualizar"
if ($LASTEXITCODE -ne 0) { Write-Host "❌ La publicación falló. Revisa el mensaje de arriba."; exit 1 }
Write-Host "✅ Listo: https://plaza.djmpos.com"
