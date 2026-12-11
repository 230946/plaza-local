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

### 2. Crear el paquete (en tu PC)
En la terminal de VS Code:
```powershell
cd C:\Users\jlman\git\plaza-local
npm run empaquetar
```
Crea `C:\Users\jlman\git\plaza-local\plaza-local.tar.gz` con la última versión guardada en git
(sin el `.env` ni la base de datos de tu PC).

### 3. Subir el paquete al servidor
1. Google Cloud → **Compute Engine → Instancias de VM → `bunnydjpos-prod` → SSH**.
2. Pulsa **Subir archivo** (arriba a la derecha) y elige `plaza-local.tar.gz`.
3. Pásalo al usuario de las aplicaciones y ábrelo:
   ```bash
   sudo bash -c 'mv -f /home/$SUDO_USER/plaza-local.tar.gz /home/bunnyburgerdj/ && chown bunnyburgerdj: /home/bunnyburgerdj/plaza-local.tar.gz'
   sudo -H -u bunnyburgerdj bash -c 'mkdir -p ~/plaza-local && tar -xzf ~/plaza-local.tar.gz -C ~/plaza-local && ls ~/plaza-local'
   ```
   Debe listar `deploy`, `deploy.sh`, `src`, `package.json`…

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
Llena `PLAZA_WHATSAPP` (tu número), las llaves de Bold (`BOLD_API_KEY`, `BOLD_SECRET_KEY`) y
`ADMIN_PASSWORD` (mínimo 10 caracteres): es la contraseña para publicar en «Vida en el municipio» desde
`https://plaza.djmpos.com/admin`. Si ya tenías el `.env`, agrega la línea `ADMIN_PASSWORD="tu-contraseña"`.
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

## Actualizar: commit y push (se publica solo)

El servidor revisa GitHub cada 2 minutos. Si hay cambios nuevos en `main`, los publica solo
(baja el código, compila y reinicia). Si una versión falla, la de antes sigue funcionando y no reintenta
hasta el siguiente push.

**En VS Code:** panel **Control de código fuente** (`Ctrl+Shift+G`) → escribe el mensaje → **Confirmar** → **Sincronizar cambios**.
O en la terminal:
```powershell
git add .
git commit -m "descripción del cambio"
git push
```

Ver qué se publicó (en el SSH):
```bash
sudo tail -n 40 /home/bunnyburgerdj/plaza-deploy.log
```

### Conectar con GitHub (una sola vez)
1. **En VS Code:** panel **Control de código fuente** → **Publicar en GitHub** → elige **repositorio privado**,
   nombre `plaza-local`. VS Code te pide iniciar sesión en GitHub por el navegador (no hace falta recordar la contraseña
   si ya tienes la sesión abierta en el navegador).
2. **En el SSH** (cambia `230946` si tu usuario de GitHub es otro):
   ```bash
   sudo bash /home/bunnyburgerdj/plaza-local/deploy/conectar-github.sh 230946/plaza-local
   ```
   Muestra una llave: pégala en GitHub → repositorio `plaza-local` → **Settings → Deploy keys → Add deploy key**
   (sin «Allow write access»), vuelve al SSH y presiona Enter.

### Sin GitHub (plan B)
En tu PC `npm run empaquetar`; en el SSH **Subir archivo** → `plaza-local.tar.gz` y escribe `plaza-actualizar`.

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
