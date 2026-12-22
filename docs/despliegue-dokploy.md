# OboroCRM en Dokploy — Despliegue en 30 minutos

> **Ruta C**: Dokploy (PaaS auto-hospedado) sobre tu propio VPS.
> HTTPS automático, reinicios automáticos, migraciones automáticas al arrancar.
> Es la manera más cómoda de administrar el CRM sin tocar la terminal.

---

## 0) ¿Necesito Supabase? — NO

Dokploy **incluye PostgreSQL 16 como servicio interno** (lo creas desde el
panel, en 2 clics). La app ya está hecha para Postgres 16: no hace falta
ningún servicio externo.

| | Postgres de Dokploy | Supabase |
|---|---|---|
| Costo | $0 (vive en tu VPS) | $0 (free tier) |
| Latencia | Red interna Docker | Internet + SSL |
| Pausas por inactividad | Nunca | Sí: 7 días sin uso |
| Backups | Dokploy → S3/Bunny (o pg_dump) | Free tier: solo manuales |
| Cuentas extra | Ninguna | Otra plataforma, otra contraseña |
| Migrar después | — | Fácil (pg_dump → restore) |

**Recomendación:** empieza con el Postgres de Dokploy. Si un día quieres
resiliencia extra (BD separada del VPS, backups gestionados), migras a
Supabase con un `pg_dump` — cambiar es solo la variable `DATABASE_URL`.

---

## 1) Lo que necesitas hoy

| Cosa | Detalle | Costo |
|---|---|---|
| VPS | 4 GB RAM (Hetzner CX22, DigitalOcean, Contabo) | ~€4/mes |
| Dominio | Dos subdominios: `dok.` (panel) y `crm.` (app) | ~$10/año |
| GitHub | Cuenta gratuita para hospedar el repo (privado) | $0 |
| Dokploy | Se instala gratis en tu VPS | $0 |

> **RAM:** el VPS compila la app en cada deploy (Next.js). 4 GB van
> cómodos; con 2 GB el build puede quedarse sin memoria.

## 2) Instalar Dokploy (si aún no lo tienes) — 10 min

1. En el DNS de tu dominio: registro **A** `dok.tudominio.com` → IP del VPS.
2. Entra al VPS: `ssh root@LA_IP` (Ubuntu 22/24 limpio).
3. Ejecuta el instalador oficial:

```bash
curl -fsSL https://dokploy.com/install.sh | bash
```

4. Abre `https://dok.tudominio.com` y crea tu cuenta de administrador.

## 3) El código — ya está en GitHub

El código vive en **`github.com/deivid2025/oboro-crm`** (rama `main`).
No necesitas descargar ni subir nada: Dokploy lo clona directo en el paso 5.

## 4) Base de datos en Dokploy — 2 min

1. Panel → **Projects** → crear proyecto `oboro`.
2. Dentro del proyecto: **Databases** → **PostgreSQL**.
3. Configura:
   - Nombre del servicio: `postgres`
   - `POSTGRES_USER`: `postgres`
   - `POSTGRES_PASSWORD`: tu contraseña generada
   - `POSTGRES_DB`: `oboro`
4. Dokploy te muestra la **Remote URL** interna — apúntala (algo como
   `postgres://postgres:…@postgres:5432/oboro`).

## 5) La aplicación — 5 min + build

1. En el mismo proyecto: **Applications** → **Docker**.
2. Conecta GitHub (Dokploy te pide instalar su GitHub App o un token) y
   elige el repo `oboro-crm`, rama `main`.
3. **Build type: Dockerfile** (lo detecta solo). Puerto: **3000**.
4. **Environment variables** (pega las tuyas generadas):

```
APP_BASE_URL=https://crm.tudominio.com
DATABASE_URL=postgresql://postgres:TU_PASSWORD@postgres:5432/oboro
BETTER_AUTH_SECRET=<generado: openssl rand -base64 32>
ENCRYPTION_KEY=<generado: openssl rand -base64 32 — 32 bytes exactos>
META_WEBHOOK_VERIFY_TOKEN=<generado: openssl rand -hex 32>
META_GRAPH_API_VERSION=v25.0
AGENDA=on
```

> `AGENDA=on` enciende Citas. Opcionales más adelante:
> `CHANNELS=whatsapp,instagram,messenger,tiktok`, `ATRIBUCION=on`,
> `OPENROUTER_API_TOKEN` (o pega la IA en Ajustes → IA de la app).

5. **Persistent Storage**: agrega un volumen montado en **`/data`**
   (ahí viven los adjuntos, logo e icono).
6. **Domains**: agrega `crm.tudominio.com` (antes crea el registro A
   `crm` → IP del VPS). Dokploy emite el certificado HTTPS solo.
7. **Deploy**. El primer build tarda 5-10 min en el VPS.

Al arrancar, el contenedor **migra la base de datos solo**
(`node migrate.mjs && node server.js`) y se reporta sano vía
`/api/health`. Verifica: `https://crm.tudominio.com/api/health`.

## 6) Primer uso

1. Abre `https://crm.tudominio.com` → **Registrarse** → crea tu cuenta
   (queda como Propietario y se crea tu organización). Empieza limpio:
   los datos del sandbox eran de evaluación.
2. La IA del Agente se conecta pegando la llave en **Ajustes → IA**
   (OpenRouter o cualquier proveedor compatible).

## 7) Conectar WhatsApp REAL (el motivo de todo esto)

Con dominio + HTTPS ya cumples el requisito de Meta Cloud API:

1. **Meta for Developers** → crea una app tipo *Business* → agrégale el
   producto **WhatsApp** → obtén WABA ID, Phone Number ID y token
   permanente (usuario de sistema).
2. En la app de Meta → **Webhooks** → URL de callback:

```
https://crm.tudominio.com/api/webhooks/wa/TU_META_WEBHOOK_VERIFY_TOKEN
```

   Verify token: el mismo `META_WEBHOOK_VERIFY_TOKEN` del .env.
   La URL lleva el token incrustado: no hace falta `META_APP_SECRET`
   (puedes agregarlo igual, la app valida la firma si está).

3. En el CRM: **Ajustes → WhatsApp** → WABA ID, Phone Number ID y token →
   **Probar y guardar**. Listo: bandeja real, respuestas reales.

## 8) Operación

- **Actualizar el CRM**: `git push` a main → Dokploy redeployea solo
  (botón o webhook automático).
- **Backups**: Dokploy → tu base de datos → *Backups* → destino
  S3-compatible (Backblaze, Bunny, Cloudflare R2). Sin S3: `pg_dump`
  manual desde la terminal del contenedor Postgres.
- **Monitoreo gratis**: [UptimeRobot](https://uptimerobot.com) → monitor
  HTTP a `https://crm.tudominio.com/api/health` cada 5 min → email.
- **Registros**: Dokploy → Application → *Logs* (app) y *Deployment logs*.

## Resumen de costos

| Concepto | Costo |
|---|---|
| VPS (Hetzner CX22 u similar) | ~€3.79/mes |
| Dokploy | $0 |
| PostgreSQL (servicio Dokploy) | $0 |
| HTTPS (Let's Encrypt) | $0 |
| Dominio | ~$10/año |
| Supabase | No lo necesitas |
