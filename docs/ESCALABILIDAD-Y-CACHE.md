# Escalabilidad y caché

Cubre los puntos 8 (escalabilidad del frontend y backend), 9 (escalabilidad de la base de datos) y 11 (implementación de caché). Las cifras de caché se midieron sobre producción (`https://juliosis.lat`) el 6 de diciembre de 2026.

## 1. Visión general

```
Turista ──► Cloudflare (DNS, TLS, WAF, CDN de estáticos)
              │
              ▼
           Vercel (CDN propio + funciones serverless, región gru1 São Paulo)
              │  páginas ISR (se regeneran cada 300 s)
              ▼
           Supabase (PostgreSQL 17 + PostGIS, región sa-east-1 São Paulo)
              ├─ RLS: permisos en la base de datos
              └─ Storage: fotos con caché de 1 año
```

Cada capa escala por separado y sin servidores propios que administrar.

## 2. Escalabilidad del frontend y backend (punto 8)

| Mecanismo | Cómo escala | Dónde está |
|---|---|---|
| **Next.js en Vercel (serverless)** | Cada petición que no está en caché la atiende una función que Vercel multiplica según la demanda. No hay un servidor fijo que se sature. | Despliegue automático desde `main` |
| **ISR (Incremental Static Regeneration)** | Las páginas públicas se generan una vez y se sirven desde la CDN de Vercel. Se regeneran en segundo plano cada 300 s, así que miles de visitas cuestan una sola consulta a la base. | `export const revalidate = 300` en portada, atractivos, prestadores, eventos, mapa y planificador |
| **Región cercana** | Funciones (gru1) y base de datos (sa-east-1) en São Paulo: menor latencia entre ellas y hacia Perú. | Configuración de Vercel y Supabase |
| **Componentes de servidor** | La mayoría de páginas se renderiza en el servidor y envía poco JavaScript. El mapa (Leaflet) se carga solo en el navegador y bajo demanda. | `dynamic(..., { ssr: false })` |
| **API versionada y cacheable** | `/api/v1/cercanos` responde con `s-maxage=60, stale-while-revalidate=300`, así que la CDN absorbe consultas repetidas. | `src/app/api/v1/cercanos/route.ts` |
| **Arquitectura modular** | Módulos separados (atractivos, prestadores, eventos, estadísticas, hospedaje) con su propia lógica en `src/lib/`. Se pueden extraer a servicios si un módulo crece. | ADR-005 |

### Cómo crecería
- **Más tráfico público:** no requiere cambios; ISR y CDN absorben la carga. Ver la prueba de carga en `docs/PRUEBAS.md`.
- **Más carga en el panel:** el panel no se cachea (datos privados). Si crece mucho, se pasa a plan Pro de Vercel (más concurrencia) y se agregan índices según las consultas lentas.
- **Funciones pesadas** (importar Excel grandes): se moverían a una cola o a Supabase Edge Functions para no bloquear la petición.

## 3. Escalabilidad de la base de datos (punto 9)

| Mecanismo | Detalle |
|---|---|
| **Índices espaciales GIST** | `attractions_location_gix`, `providers_location_gix`, `events_location_gix`: las búsquedas "¿Qué hay cerca?" (`ST_DWithin`) no recorren toda la tabla. |
| **Índices parciales** | `providers_active_type_idx` (solo prestadores activos y no borrados) y `events_published_idx` (solo eventos publicados): índices pequeños para las consultas más frecuentes del portal. |
| **Índices por año** | `estadisticas_anio_idx` y `estadisticas_hospedaje_anio_idx`: el análisis filtra por año. |
| **Agregados en lugar de filas** | Hospedaje guarda totales por provincia, mes y tipo, no un registro por establecimiento: la tabla crece poco y protege datos personales. |
| **Borrado lógico** | `deleted_at` en lugar de borrar: no hay que reconstruir índices ni se pierde historial. |
| **RLS con función cacheada** | Las políticas usan `(select public.has_permission(...))`, que PostgreSQL evalúa una vez por consulta y no una vez por fila. |
| **Conexiones** | La aplicación consulta la base por la API REST de Supabase (PostgREST), que mantiene su propio grupo de conexiones: las funciones serverless no abren conexiones directas a PostgreSQL y no las agotan. Para conexiones directas existe el pooler Supavisor. |
| **Respaldo** | Workflow `backup.yml` (pg_dump diario), pendiente de configurar el secreto `SUPABASE_DB_URL`. |

### Cómo crecería
- **Más datos históricos:** particionar `estadisticas_visitantes` y `audit_logs` por año si superan millones de filas.
- **Más lecturas:** réplicas de lectura de Supabase para el portal y el análisis.
- **Más escritura:** subir de instancia (plan Pro) sin cambiar el código.

## 4. Implementación de caché (punto 11)

Hay cuatro niveles. Medición con `curl -I` sobre producción:

| Nivel | Qué guarda | Duración | Evidencia medida |
|---|---|---|---|
| **Navegador** | Fotos de Storage y estáticos de Next.js | 1 año: los archivos tienen nombre único y nunca cambian de contenido | Fotos: `cacheControl: '31536000'` en `src/lib/storage.ts`. Estáticos: `/_next/static/...js` → `Cache-Control: public, max-age=31536000, immutable` y `cf-cache-status: HIT` |
| **Cloudflare (CDN)** | Imágenes y archivos estáticos | 4 h (`max-age=14400`) | `/images/atractivos/catedral-ayacucho.jpg` → `cf-cache-status: MISS` la primera vez y `REVALIDATED` después (Cloudflare la sirve desde su caché tras confirmar con el origen) |
| **Vercel (CDN + ISR)** | HTML de las páginas públicas | Regeneración cada 300 s | Portada → `x-vercel-cache: STALE` / `HIT`, con encabezado `Age` |
| **Vercel (API)** | Respuestas de `/api/v1/cercanos` | 60 s, y 300 s más mientras revalida | `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` |

### Qué NO se cachea, a propósito
- **Panel administrativo (`/admin/*`):** `Cache-Control: private, no-store`, configurado en `next.config.ts`, y una regla de Cloudflare que omite la caché en `/admin`. Comprobado por la prueba E2E "las páginas del panel no se guardan en caché".
- **API en Cloudflare (`/api/`):** omitida por regla para que la caché la gobierne Vercel con `s-maxage`.
- **Exportaciones y plantillas Excel:** `private, no-store`, porque dependen del usuario.

### Por qué Cloudflare no guarda el HTML
Las páginas ya las cachea Vercel con ISR, que sabe cuándo regenerarlas. Si Cloudflare también guardara el HTML, un cambio publicado en el panel podría tardar horas en verse. Por eso el HTML queda `DYNAMIC` en Cloudflare y la caché de páginas vive en Vercel.
