# Arquitectura

## 1. Vista general

```text
                 USUARIO
                    │ HTTPS
                    ▼
              juliosis.lat  (registrado en Namecheap, nameservers → Cloudflare)
                    │
                    ▼
               CLOUDFLARE  (proxy activo)
        ┌───────────┼───────────┐
       DNS         CDN       SEGURIDAD (WAF, rate limiting, bots, DDoS)
        └───────────┼───────────┘
                    │ HTTPS · SSL Full (strict)
                    ▼
                 VERCEL  (Next.js 16 · funciones en gru1/São Paulo)
                    │ HTTPS · clave publicable + JWT del usuario
                    ▼
                SUPABASE (sa-east-1/São Paulo)
          ┌─────────┼─────────┐
      PostgreSQL   Auth     Storage
      + PostGIS
                    ▲
                    │
                 GitHub  (código · PR → Preview · main → Production · Actions: CI y backup)
```

## 2. Estilo: monolito modular

Una sola aplicación Next.js desplegable, organizada por módulos funcionales. No hay microservicios ni servidores propios. Railway queda reservado para cuando aparezca una carga que no encaje en funciones serverless (ADR-005).

```text
src/
├── app/
│   ├── (public)/            # Portal: inicio, atractivos, prestadores, eventos, mapa, planificador
│   ├── admin/
│   │   ├── login/           # Autenticación
│   │   └── (panel)/         # Dashboard + módulos: atractivos, prestadores, eventos,
│   │                        #   usuarios, auditoría, reportes (cada uno con actions.ts)
│   ├── api/v1/              # API REST versionada (cercanos)
│   ├── sitemap.ts robots.ts manifest.ts
├── components/              # UI compartida (mapa, tarjetas, formularios)
├── lib/
│   ├── supabase/server.ts   # Clientes Supabase (sesión de usuario / anónimo)
│   ├── auth.ts              # DAL: usuario actual, permisos, requirePermission()
│   ├── domain.ts            # Reglas de dominio (estados, RUC, slug)
│   ├── validation.ts        # Esquemas Zod
│   ├── public-data.ts       # Consultas del portal (cacheables)
│   ├── geo.ts               # Distancias y planificador
│   └── storage.ts csv.ts
└── proxy.ts                 # Refresco de sesión y protección de /admin
supabase/
├── migrations/              # Esquema versionado (fuente de verdad de la BD)
├── seed.sql                 # Datos semilla
└── tests/autorizacion.sql   # Pruebas de RLS y triggers
specs/                       # SDD: constitución, spec, plan, tareas
```

## 3. Flujo de una petición

**Página pública** (`/atractivos/plaza-mayor-de-huamanga`)
1. Cloudflare recibe la petición. Si la regla de cache lo permite y hay copia, responde desde el borde.
2. Si no hay copia, la petición sigue a Vercel. La página se generó con ISR (`revalidate = 300`) y Vercel la sirve desde su cache o la regenera.
3. La regeneración consulta Supabase con un cliente **anónimo**; RLS devuelve solo contenido publicado.

**Acción administrativa** (publicar un atractivo)
1. `proxy.ts` refresca la sesión (cookie) y exige login en `/admin`.
2. La Server Action llama a `requirePermission('attractions.update')`, valida con Zod y ejecuta el `update` con la sesión del usuario.
3. En PostgreSQL: la **política RLS** comprueba `attractions.update`, el **trigger** `enforce_attraction_rules` comprueba `attractions.publish` y el **trigger** de auditoría registra el cambio.
4. `revalidatePath` invalida las páginas públicas afectadas.

## 4. Decisiones (ADR)

| ADR | Decisión |
|---|---|
| [001](adr/ADR-001-Seleccion-de-NextJS.md) | Next.js como frontend y backend (Route Handlers / Server Actions) |
| [002](adr/ADR-002-Seleccion-de-Supabase.md) | Supabase (PostgreSQL + PostGIS, Auth, Storage, RLS) |
| [003](adr/ADR-003-Cloudflare.md) | Cloudflare en modo proxy delante de Vercel |
| [004](adr/ADR-004-Vercel.md) | Vercel como plataforma de despliegue |
| [005](adr/ADR-005-Arquitectura-modular.md) | Monolito modular; Railway solo si hay necesidad medida |
| [006](adr/ADR-006-Autorizacion-en-base-de-datos.md) | Autorización y auditoría en la base de datos |

La propuesta inicial (Laravel + Docker + Redis + VPS) se conserva en [legacy-v0-laravel/](legacy-v0-laravel/) como registro de cómo evolucionó la decisión.

## 5. Evolución futura

```text
Hoy:     Cloudflare → Vercel → Supabase
Paso 1:  + Railway (workers: reportes PDF, procesamiento de imágenes, importaciones)
Paso 2:  + Redis (cache compartida, rate limiting, colas)
Paso 3:  Cloudflare → Load Balancer → N servidores de aplicación → Redis → PostgreSQL/PostGIS (+ réplicas) → Object Storage
```

Lo que hace posible esa evolución sin reescribir:
- Las reglas de negocio y la autorización están en PostgreSQL, así que cualquier backend nuevo las hereda.
- La app no guarda estado local: sesiones en cookies JWT y archivos en Storage.
- El portal ya consume datos a través de una capa (`lib/public-data.ts`), que puede apuntar a una API externa.
- PostGIS ya está en uso; la migración a un PostgreSQL propio es un `pg_dump`/`pg_restore`.
