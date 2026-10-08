# Plan técnico — Spec 001

## Arquitectura

```text
Usuario ──HTTPS──▶ Cloudflare (DNS · CDN · WAF · SSL · Bots)
                        │ proxy (nube naranja), SSL Full (strict)
                        ▼
                   Vercel (Next.js 16)
                   ├─ Portal público: páginas estáticas/ISR (revalidate 300 s)
                   ├─ Panel /admin: render dinámico, Server Actions
                   ├─ API /api/v1/*: Route Handlers
                   └─ proxy.ts: refresco de sesión y protección de /admin
                        │ HTTPS (clave publicable + JWT del usuario)
                        ▼
                   Supabase (sa-east-1)
                   ├─ PostgreSQL 17 + PostGIS (RLS, triggers, auditoría)
                   ├─ Auth (email/contraseña, cookies vía @supabase/ssr)
                   └─ Storage (bucket público "media")
GitHub ──push/PR──▶ Vercel (Preview / Production) · GitHub Actions (CI, backup)
```

**Monolito modular en Next.js.** Módulos por carpeta de ruta (`atractivos`, `prestadores`, `eventos`, …) y una capa compartida en `src/lib` (auth, dominio, validación, acceso a datos). La lógica de negocio crítica vive en la BD, de modo que un backend futuro (Railway) reutiliza las mismas reglas.

## Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Framework | Next.js 16 App Router, **sin** `cacheComponents` | Modelo de caché clásico (ISR) más simple y estable para el plazo |
| Autorización | RLS + `has_permission()` + triggers | Requisito “verificar en backend”; protege incluso llamadas directas a la API de Supabase |
| Sesión | `@supabase/ssr` con cookies; `proxy.ts` | Cookies HttpOnly; sin tokens en localStorage |
| Geografía | PostGIS `geography(Point,4326)` generada desde lat/lng | Distancias en metros e índices GIST desde el día 1 |
| Archivos | Supabase Storage, nombres UUID inmutables, `cacheControl` 1 año | Cache largo en CDN sin purgas |
| Mapas | Leaflet + OpenStreetMap, `divIcon` | Libre, sin claves, compatible con CSP |
| Validación | Zod (servidor) + constraints SQL | Doble barrera |
| Backups | GitHub Actions `pg_dump` diario | Plan Free sin backups |
| Cloudflare | Proxy activo | Requisito académico; desvío documentado frente a la recomendación de Vercel (ADR-003) |

## Modelo de datos

Ver [docs/DATABASE.md](../../docs/DATABASE.md) y la migración `supabase/migrations/20261008150000_esquema_inicial.sql`.

## Seguridad

Ver [docs/SECURITY.md](../../docs/SECURITY.md).

## Estrategia de pruebas

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitarias | Vitest | slug, RUC, máquina de estados, geo/planificador, esquemas Zod, CSV |
| Autorización (BD) | SQL con `set local role` + claims simulados | RLS por rol, triggers de estado y publicación, inmutabilidad de auditoría |
| Humo / API | Peticiones HTTP al build de producción | códigos 200/307/400/404 y cabeceras de cache |
| E2E manual | Navegador sobre producción | login → dashboard → crear → editar → publicar atractivo |
