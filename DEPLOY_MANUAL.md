# Manual de despliegue — Plaza Local

Plaza Local se publica **igual que las tiendas de DAMACore** (erp, maryvelas, admin.djmpos.com):
mismo servidor de Google Cloud, subdominio de djmpos.com en Squarespace, Nginx con HTTPS y PM2.
No toca DJPOS ni las tiendas.

| Dato | Valor |
|------|-------|
| Dirección | `https://plaza.djmpos.com` |
| Servidor | Google Cloud · VM `bunnydjpos-prod` · IP `34.30.112.71` |
| Usuario de las aplicaciones | `bunnyburgerdj` |
| Carpeta | `/home/bunnyburgerdj/plaza-local` |
| Puerto interno | `3002` (DJPOS usa el 3001; las tiendas, del 3010 en adelante) |
| Base de datos | PostgreSQL · base `plaza_local` · usuario `plaza` |
| Fotos de los negocios | `/var/www/plaza-uploads` (fuera del código: no se pierden al actualizar) |
| Proceso | PM2 · `plaza-local` |

---

## Instalación (una sola vez)

### 1. Subdominio (Squarespace)
Squarespace → **Dominios** → `djmpos.com` → **DNS** → **Registros personalizados**, agrega:

| Host | Tipo | Datos |
|---|---|---|
| `plaza` | `A` | `34.30.112.71` |

Puede tardar de 5 minutos a 1 hora en funcionar.

### 2. Subir el código a GitHub (en tu PC)
Crea en GitHub un repositorio **privado** llamado `plaza-local` (vacío, sin README). En la terminal de VS Code:

```powershell
cd C:\Users\jlman\git\plaza-local
git remote add origin https://github.com/230946/plaza-local.git
git push -u origin main
```

### 3. Llave de despliegue y descarga en el servidor
Google Cloud → **Compute Engine → Instancias de VM → `bunnydjpos-prod` → SSH**.

1. Crear la llave y mostrarla:
   ```bash
   sudo -H -u bunnyburgerdj bash -c 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/plaza_deploy -C plaza-deploy@$(hostname) && printf "Host github-plaza\n  HostName github.com\n  User git\n  IdentityFile ~/.ssh/plaza_deploy\n  IdentitiesOnly yes\n" >> ~/.ssh/config && chmod 600 ~/.ssh/config && cat ~/.ssh/plaza_deploy.pub'
   ```
2. En GitHub: repositorio `plaza-local` → **Settings → Deploy keys → Add deploy key**. Título: `servidor DJPOS`.
   Pega la línea que empieza por `ssh-ed25519`. **No** marques «Allow write access». Guarda.
3. Descargar el repositorio:
   ```bash
   sudo -H -u bunnyburgerdj bash -c 'cd ~ && ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts 2>/dev/null && git clone -q git@github-plaza:230946/plaza-local.git plaza-local && git -C plaza-local log --oneline -1'
   ```
   Debe mostrar el último cambio, por ejemplo `52292fa Plaza Local: …`.

### 4. Preparar el servidor
```bash
sudo bash /home/bunnyburgerdj/plaza-local/deploy/instalar-servidor.sh plaza.djmpos.com
```
Comprueba que el subdominio ya apunte al servidor, instala PostgreSQL, crea la base de datos, la carpeta de fotos
y el archivo `.env` con contraseñas aleatorias, y publica el subdominio en Nginx con HTTPS.
Si algo no cuadra (DNS, puerto ocupado), se detiene **sin cambiar nada** y dice qué revisar.

### 5. Completar el `.env`
```bash
sudo nano /home/bunnyburgerdj/plaza-local/.env
```
Llena `PLAZA_WHATSAPP` (tu número) y las llaves de Bold (`BOLD_API_KEY`, `BOLD_SECRET_KEY`).
Guardar: `Ctrl+O`, `Enter`, `Ctrl+X`. **Nunca subas este archivo a GitHub.**

### 6. Publicar
```bash
sudo -H -u bunnyburgerdj bash /home/bunnyburgerdj/plaza-local/deploy.sh
```
Al final debe decir **✅ Plaza Local publicado**. Abre `https://plaza.djmpos.com`.

### 7. Bold
En bold.co → Integraciones → **Webhooks**, registra:
`https://plaza.djmpos.com/api/bold/webhook`
Prueba un pago con la tarjeta `4111 1111 1111 1111`. Cuando Bold te certifique, cambia las llaves por las de
producción en el `.env` y vuelve a correr el paso 6.

---

## Actualizar (cada vez que haya cambios)

**En tu PC:**
```powershell
cd C:\Users\jlman\git\plaza-local
git add .
git commit -m "descripción del cambio"
git push
```

**En el servidor (SSH):**
```bash
sudo -H -u bunnyburgerdj bash /home/bunnyburgerdj/plaza-local/deploy.sh
```

---

## Comandos útiles (servidor)

| Para | Comando |
|------|---------|
| Ver si está corriendo | `sudo -H -u bunnyburgerdj bash -ic 'pm2 status'` |
| Ver errores | `sudo -H -u bunnyburgerdj bash -ic 'pm2 logs plaza-local --lines 100 --nostream'` |
| Reiniciar | `sudo -H -u bunnyburgerdj bash -ic 'pm2 restart plaza-local --update-env'` |
| Copia de la base de datos | `pg_dump -U plaza -h localhost plaza_local > plaza-$(date +%F).sql` |
| Copia de las fotos | `tar czf fotos-$(date +%F).tgz /var/www/plaza-uploads` |

> Los negocios de ejemplo (Pizzería La Leña, etc.) **no** se cargan en producción. La página arranca vacía,
> lista para los comerciantes reales.
