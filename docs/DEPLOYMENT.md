# Despliegue

## Entornos

| Entorno | Origen | URL | Variables |
|---|---|---|---|
| Development | `npm run dev` local | http://localhost:3000 | `.env.local` (no versionado) |
| Preview | Cada push a una rama ≠ `main` / cada PR | `*.vercel.app` (protegido por Vercel Authentication) | Vercel → Preview |
| Production | Push/merge a `main` | https://juliosis.lat | Vercel → Production |

Las tres usan hoy el mismo proyecto Supabase (plan Free: 2 proyectos activos). Para aislar datos, Preview puede apuntar a un segundo proyecto Supabase cambiando solo sus variables.

## Flujo

```text
feature/* ──push──▶ GitHub ──▶ CI (lint · tipos · tests · audit · build · gitleaks)
    │                     └──▶ Vercel Preview Deployment (URL única por commit)
    └──PR → revisión → merge a main ──▶ Vercel Production ──▶ juliosis.lat (vía Cloudflare)
```

Cambios de BD: nueva migración en `supabase/migrations/` dentro del mismo PR, aplicada en Supabase antes del merge. Las migraciones son aditivas, compatibles con la versión anterior del código.

## 1. Supabase

1. Proyecto `turismo-juliosis`, región `sa-east-1`, plan Free.
2. Aplicar `supabase/migrations/*.sql` en orden y `supabase/seed.sql`.
3. Crear el primer usuario: **Authentication → Users → Add user** (marcar *Auto Confirm User*). Luego, en el SQL Editor:
   ```sql
   update public.profiles set role_code = 'SUPER_ADMIN' where id = (select id from auth.users where email = 'TU_CORREO');
   ```
4. **Authentication → Sign In / Providers → desactivar “Allow new users to sign up”** (las cuentas internas se crean por invitación).
5. **Authentication → URL Configuration → Site URL** = `https://juliosis.lat`.
6. Verificar **Advisors → Security** (solo debe quedar el aviso intencional de `has_permission`).

## 2. Vercel

1. vercel.com/new → importar `juliobermudo16-source/turismo-juliosis` (dar acceso a la GitHub App si es privado).
2. Framework: Next.js (detectado). Node 24.
3. Variables (Production, Preview, Development): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
4. **Settings → Functions → Function Region: `gru1` (São Paulo)**, la misma región que Supabase.
5. Deploy y verificar el build. Cada push posterior despliega solo.
6. **Settings → Domains → Add** `juliosis.lat` y `www.juliosis.lat` (www redirige a la raíz). Vercel muestra los registros DNS exactos que hay que crear.

## 3. Namecheap → Cloudflare

1. Cloudflare → *Add a domain* → `juliosis.lat` → plan Free.
2. Namecheap → Domain List → Manage → **Nameservers: Custom DNS** → los dos nameservers que asigna Cloudflare.
3. Esperar el estado *Active* en Cloudflare.

## 4. Cloudflare → Vercel

**DNS** (usar los valores que muestra Vercel en *Domains*, no valores supuestos):
- Eliminar los registros importados de Namecheap (`A 162.255.118.65/66`, `CNAME www → juliosis.lat`).
- Crear el registro de la raíz y el de `www` que indique Vercel, con **Proxy status: Proxied** (nube naranja).

**SSL/TLS**
- Modo **Full (strict)**: Cloudflare valida el certificado que Vercel emite para el dominio. *Flexible* no se usa porque dejaría el tramo Cloudflare→origen sin cifrar y causa bucles de redirección con Vercel.
- Edge Certificates: **Always Use HTTPS** activado, **Minimum TLS 1.2**, **HSTS** (después de comprobar que HTTPS funciona).

**Cache Rules** (Caching → Cache Rules):

| Orden | Regla | Acción |
|---|---|---|
| 1 | `starts_with(http.request.uri.path, "/admin") or starts_with(http.request.uri.path, "/api/") or starts_with(http.request.uri.path, "/auth")` | **Bypass cache** |
| 2 | `starts_with(http.request.uri.path, "/_next/static/")` | Eligible for cache · Edge TTL: respetar origen (los archivos tienen hash, `immutable`) |

Por defecto Cloudflare ya cachea las extensiones estáticas (css, js, imágenes) y **no** cachea HTML. Las páginas públicas quedan en el cache de Vercel por ISR. No se cachea HTML dinámico ni privado en Cloudflare.

**Seguridad**
- Security → WAF: reglas administradas disponibles en el plan Free.
- Regla personalizada de **rate limiting** para `/admin/login` (método POST), según disponibilidad del plan.
- **Bot Fight Mode** y **AI Crawl Control** (bloquear o permitir crawlers de IA y robots.txt administrado), según las opciones visibles en la cuenta.

**Verificación**
```bash
curl -sI https://juliosis.lat | findstr /i "server cf-ray cf-cache-status strict-transport"
curl -sI https://juliosis.lat/_next/static/<archivo>.js | findstr /i cf-cache-status
nslookup -type=NS juliosis.lat
```
`server: cloudflare` y `cf-ray` prueban que el tráfico pasa por Cloudflare. `cf-cache-status: HIT` (en la segunda petición de un estático) prueba el CDN.

## 5. Backups

GitHub → Settings → Secrets and variables → Actions → **New secret** `SUPABASE_DB_URL`: la cadena de conexión *Session pooler* de Supabase (Connect → Session pooler), con la contraseña de BD. Después, Actions → *Backup de base de datos* → *Run workflow* para la primera prueba.

## 6. Rollback

Vercel → Deployments → elegir el último deployment sano → **Instant Rollback**. En BD, restaurar el último artefacto de backup (ver DATABASE.md).

## Checklist de producción

- [ ] GitHub y branching (`main`, `develop`, PR) · [ ] CI verde
- [ ] Supabase: migraciones, semilla, RLS, Advisors · [ ] Auth: SUPER_ADMIN creado, registro público desactivado
- [ ] Vercel: deploy de producción, variables por entorno, región gru1
- [ ] Dominio: nameservers en Cloudflare · DNS hacia Vercel proxied
- [ ] HTTPS Full (strict), Always Use HTTPS, HSTS
- [ ] CDN: `cf-cache-status: HIT` en estáticos · Cache Rules con bypass de /admin y /api
- [ ] WAF, rate limiting, bots/IA revisados
- [ ] Roles, permisos y auditoría probados en producción
- [ ] Backup ejecutado al menos una vez · [ ] Pruebas ejecutadas · [ ] Documentación y evidencias
