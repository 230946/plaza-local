# Manual de despliegue — Plaza Local

Plaza Local corre en el **mismo servidor de Google Cloud que BunnyDJPOS**, sin tocarlo:

| Dato | Valor |
|------|-------|
| Dirección | `https://plaza.djmpos.com` (cámbiala si usas otra) |
| Carpeta | `~/plaza-local` |
| Puerto interno | `3002` (BunnyDJPOS usa el 3001) |
| Base de datos | PostgreSQL · base `plaza_local` · usuario `plaza` |
| Fotos de los negocios | `/var/www/plaza-uploads` (fuera del código: no se pierden al actualizar) |
| Proceso | PM2 · `plaza-local` |

---

## Instalación (una sola vez)

### 1. Subdominio
En el panel donde compraste **djmpos.com**, crea un registro DNS:

| Tipo | Nombre | Valor |
|------|--------|-------|
| A | `plaza` | `34.63.16.136` |

Puede tardar de minutos a unas horas. Compruébalo en tu PC con `nslookup plaza.djmpos.com`: debe mostrar la IP.

### 2. Permitir HTTPS en Google Cloud
Compute Engine → Instancias de VM → `bunnydjpos-prod` → **Editar** → en *Firewall* marca
**Permitir tráfico HTTP** y **Permitir tráfico HTTPS** → Guardar.

### 3. Subir el código a GitHub (en tu PC)
Crea en GitHub un repositorio **privado** llamado `plaza-local` (vacío, sin README) y en la terminal de VS Code:

```powershell
cd C:\Users\jlman\git\plaza-local
git remote add origin https://github.com/TU_USUARIO/plaza-local.git
git push -u origin main
```

### 4. Clonar en el servidor
Entra por SSH (botón **SSH** de la VM) y, como el mismo usuario de BunnyDJPOS:

```bash
cd ~ && git clone https://github.com/TU_USUARIO/plaza-local.git
```

(Si GitHub pide clave: usa un *token* o una *deploy key*, igual que con BunnyDJPOS.)

### 5. Preparar el servidor
```bash
sudo bash ~/plaza-local/deploy/instalar-servidor.sh plaza.djmpos.com $USER
```
Instala PostgreSQL, Nginx y el certificado HTTPS, crea la base de datos, la carpeta de fotos y el archivo `.env`
con contraseñas aleatorias. Si el puerto 80 lo usa otro programa, se detiene **sin cambiar nada** y te dice cuál es.

### 6. Completar el `.env`
```bash
nano ~/plaza-local/.env
```
Llena `PLAZA_WHATSAPP` (tu número) y las llaves de Bold (`BOLD_API_KEY`, `BOLD_SECRET_KEY`).
Guardar: `Ctrl+O`, `Enter`, `Ctrl+X`. **Nunca subas este archivo a GitHub.**

### 7. Publicar
```bash
bash ~/plaza-local/deploy.sh
```
Al final debe decir **✅ Plaza Local publicado**. Abre `https://plaza.djmpos.com`.

### 8. Bold
En bold.co → Integraciones → **Webhooks**, registra:
`https://plaza.djmpos.com/api/bold/webhook`
Prueba un pago con la tarjeta `4111 1111 1111 1111`. Cuando Bold te certifique, cambia las llaves por las de
producción en el `.env` y corre `pm2 restart plaza-local --update-env`.

---

## Actualizar (cada vez que haya cambios)

**En tu PC:**
```powershell
cd C:\Users\jlman\git\plaza-local
git add .
git commit -m "descripción del cambio"
git push
```

**En el servidor:**
```bash
bash ~/plaza-local/deploy.sh
```

---

## Comandos útiles (servidor)

| Para | Comando |
|------|---------|
| Ver si está corriendo | `pm2 status` |
| Ver errores | `pm2 logs plaza-local --lines 100` |
| Reiniciar | `pm2 restart plaza-local --update-env` |
| Copia de la base de datos | `pg_dump -U plaza -h localhost plaza_local > plaza-$(date +%F).sql` |
| Copia de las fotos | `tar czf fotos-$(date +%F).tgz /var/www/plaza-uploads` |

> Los negocios de ejemplo (Pizzería La Leña, etc.) **no** se cargan en producción. La página arranca vacía,
> lista para los comerciantes reales.
