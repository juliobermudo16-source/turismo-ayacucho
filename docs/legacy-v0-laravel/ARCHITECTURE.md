# Arquitectura — Plataforma Integral de Gestión Turística

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 1–5 del Prompt Maestro (arquitectura general, componentes, módulos, infraestructura, estructura de carpetas) y la estrategia Redis (13).

---

## 1. Arquitectura general

**Estilo:** Monolito modular (ADR-001). Un solo backend desplegable (Laravel) dividido en módulos con fronteras explícitas, más un frontend (Nuxt) que sirve el portal público con SSR y el panel administrativo como SPA.

### Decisiones clave

| Tema | Decisión | ADR |
|---|---|---|
| Estilo | Monolito modular, extracción selectiva futura | 001 |
| Base de datos | PostgreSQL 17 + PostGIS 3.5 | 002, 004 |
| Cache / colas / sesiones | Redis 7 — **dos instancias** (cache volátil / store persistente) | 003 |
| Contenedores | Docker + Compose (dev/prod) | 005 |
| CDN | Cloudflare delante de todo; media en dominio propio | 006 |
| Frontend | Nuxt 3 + Vue 3 + TypeScript (SSR público, SPA admin) | 007 |
| Autenticación | Laravel Sanctum (cookie SPA) + Fortify (2FA TOTP) | 008 |
| Autorización | RBAC con `spatie/laravel-permission` + Policies | 009 |
| Auditoría | Tabla `audit_logs` append-only (trigger + grants) | 010 |
| Archivos | Object Storage S3 (MinIO en dev) | 011 |
| Identificadores | UUIDv7 en entidades de dominio; bigint en catálogos/logs | 012 |

### Versiones objetivo

- PHP 8.4 · Laravel 12 · Pest 3 · Larastan nivel 8
- Node 24 LTS · Nuxt 3 · Vue 3 · TypeScript estricto · Pinia · Tailwind CSS
- PostgreSQL 17 · PostGIS 3.5 · Redis 7 · Nginx 1.27 · MinIO (dev)

### Principios no negociables

1. **Backend stateless**: nada de archivos, sesiones ni cache locales → escalado horizontal sin rediseño.
2. **API-first**: todo dato pasa por `/api/v1`. El frontend no tiene acceso privilegiado.
3. **Mismo dominio**: Nginx enruta `/api`, `/sanctum`, `/auth` → Laravel; el resto → Nuxt. Sin CORS, cookies `SameSite=Lax`.
4. **Trabajo pesado fuera de la request**: imágenes, reportes, correos, importaciones → colas.
5. **Seguro por diseño**: permiso explícito en cada endpoint (Policy) y auditoría automática en cada mutación.

---

## 2. Diagrama de componentes

```mermaid
flowchart LR
    subgraph Cliente
        B[Navegador / PWA]
    end

    subgraph Edge
        CF[Cloudflare<br/>CDN · WAF · TLS]
    end

    subgraph Servidor["Host de aplicación"]
        NG[Nginx<br/>reverse proxy]
        NX[Nuxt SSR<br/>Node]
        APP[Laravel API<br/>PHP-FPM]
        Q[Horizon<br/>workers de cola]
        S[Scheduler<br/>cron]
    end

    subgraph Datos
        PG[(PostgreSQL<br/>+ PostGIS)]
        RC[(Redis cache<br/>allkeys-lru)]
        RS[(Redis store<br/>noeviction + AOF)]
        OS[(Object Storage<br/>S3 / MinIO)]
    end

    MAIL[SMTP / proveedor<br/>de correo]

    B --> CF
    CF -->|turismo.dominio| NG
    CF -->|media.dominio| OS
    NG -->|/api /sanctum /auth| APP
    NG -->|/ resto| NX
    NX -->|SSR fetch /api/v1| APP
    APP --> PG
    APP --> RC
    APP --> RS
    APP --> OS
    Q --> PG
    Q --> RS
    Q --> OS
    Q --> MAIL
    S --> RS
```

| Componente | Responsabilidad |
|---|---|
| **Cloudflare** | TLS, WAF, protección DDoS, cache de assets/media, reglas de bypass para `/api` y panel |
| **Nginx** | Terminación interna, enrutamiento por ruta, gzip/brotli, límites de cuerpo, cabeceras de seguridad |
| **Nuxt** | Portal público SSR (SEO), panel admin en modo SPA (`routeRules`), PWA futura |
| **Laravel API** | Lógica de dominio, validación, autorización, auditoría |
| **Horizon** | Procesamiento de colas (`default`, `media`, `reports`, `mail`) |
| **Scheduler** | Alertas de vencimiento, limpieza, agregados estadísticos |
| **Redis cache** | Cache de consultas/objetos; puede perder datos sin riesgo |
| **Redis store** | Sesiones, colas, locks, rate limiting; **no debe** expulsar claves |
| **PostgreSQL/PostGIS** | Fuente de verdad, consultas geográficas, búsqueda full-text |
| **Object Storage** | Fotos, videos, documentos, reportes generados |

---

## 3. Diagrama de módulos

```mermaid
flowchart TB
    subgraph Core["Núcleo (plataforma)"]
        AUTH[Auth]
        USERS[Users]
        ACL[Access<br/>roles + permisos]
        AUDIT[Audit]
    end

    subgraph Shared["Shared / Infrastructure"]
        GEO[Geo<br/>PostGIS casts]
        MEDIA[Media]
        DOCS[Documents]
        CAT[Catalogs<br/>categorías · distritos]
        NOTIF[Notifications]
    end

    subgraph Dominio["Dominio turístico"]
        ATT[Tourism/Attractions]
        ROUTES[Tourism/Routes<br/>Fase 2]
        PROV[Providers]
        BIZ[Businesses]
        EVT[Events]
        INSP[Inspections<br/>Fase 2]
        CMP[Complaints<br/>Fase 2]
        SRV[Surveys<br/>Fase 2]
    end

    subgraph Lectura["Consulta / agregación"]
        MAP[Map]
        PORTAL[PublicPortal]
        DASH[Dashboard]
        REP[Reports]
        STATS[Statistics]
        AI[AI<br/>Fase 3]
    end

    ATT --> GEO & MEDIA & CAT
    PROV --> GEO & MEDIA & DOCS & CAT
    PROV --> BIZ
    EVT --> GEO & MEDIA & CAT
    INSP -. contrato .-> PROV
    CMP -. contrato .-> PROV
    MAP -. contratos de lectura .-> ATT & PROV & EVT
    PORTAL -. contratos .-> ATT & PROV & EVT
    DASH & REP & STATS -. contratos .-> ATT & PROV & EVT
    AI -. contratos .-> ATT & PROV & EVT
    DOCS --> NOTIF
```

### Reglas de dependencia

1. Un módulo **solo** puede usar de otro módulo lo publicado en su carpeta `Contracts/` (interfaces + DTOs) o escuchar sus **eventos de dominio**.
2. Prohibido usar modelos Eloquent de otro módulo directamente (excepto los de `Shared/`).
3. Las relaciones Eloquent entre módulos se permiten **solo** a través de FKs ya declaradas y en sentido dominio → shared, nunca shared → dominio.
4. Los módulos de lectura (Map, Portal, Dashboard, Reports) **no escriben** en tablas de dominio.
5. Sin dependencias circulares. Se verifica en CI con **tests de arquitectura de Pest** (`arch()->expect('App\Modules\Events')->not->toUse('App\Modules\Providers\Models')`).

Estas reglas son las que harían posible extraer después, por ejemplo, `Statistics` como servicio (ADR-001, §55 del Prompt Maestro).

### Comunicación entre módulos

| Mecanismo | Uso | Ejemplo |
|---|---|---|
| Llamada síncrona a contrato | Necesito un dato ya | `Map` llama `AttractionQuery::publishedWithin(bbox)` |
| Evento de dominio (síncrono) | Reacción en la misma transacción | `ProviderApproved` → `Audit` |
| Evento + listener en cola | Reacción no crítica | `ProviderApproved` → `Notifications` envía correo |
| Job | Trabajo pesado | `GenerateReportJob`, `GenerateImageVariantsJob` |

---

## 4. Diagrama de infraestructura

### Fase inicial (MVP — 1 servidor)

```mermaid
flowchart TB
    U[Usuarios] --> CF[Cloudflare]
    CF --> VM

    subgraph VM["VPS 4 vCPU / 8 GB / 160 GB SSD — Docker Compose"]
        NG[nginx]
        NX[web · nuxt]
        APP[app · php-fpm]
        Q[queue · horizon]
        S[scheduler]
        PG[(postgres+postgis)]
        RC[(redis-cache)]
        RS[(redis-store)]
    end

    CF -->|media.dominio| OBJ[(Object Storage<br/>gestionado S3-compatible)]
    APP --> OBJ
    PG -. WAL + backups .-> BK[(Bucket de backups<br/>otra región/proveedor)]
```

> El Object Storage se usa **gestionado desde el día 1** (no MinIO en producción): evita llenar el disco del VPS y deja la app stateless. MinIO solo en desarrollo.

### Fase de escalamiento (cuando las métricas lo justifiquen)

```mermaid
flowchart TB
    U[Usuarios] --> CF[Cloudflare CDN]
    CF --> LB[Load Balancer<br/>health check /health/ready]
    LB --> A1[app+web #1] & A2[app+web #2] & A3[app+web #3]
    A1 & A2 & A3 --> RC[(Redis cache)]
    A1 & A2 & A3 --> RS[(Redis store)]
    A1 & A2 & A3 --> PGP[(PostgreSQL primario)]
    A1 & A2 & A3 -. lecturas .-> PGR[(Réplica de lectura)]
    W[Workers Horizon<br/>N instancias] --> RS & PGP
    PGP -- replicación --> PGR
    A1 & A2 & A3 & W --> OBJ[(Object Storage)]
```

Disparadores para cada salto (no antes):

| Salto | Disparador medido |
|---|---|
| Escalado vertical | CPU p95 > 70 % sostenido o RAM > 80 % |
| Separar DB a servidor propio | DB compite por recursos con la app; I/O wait > 20 % |
| 2+ instancias app + LB | Vertical agotado o requisito de alta disponibilidad |
| Réplica de lectura | > 70 % de carga DB son lecturas y el cache no alcanza |
| Extraer un servicio | Ver checklist §55 del Prompt Maestro (ADR-001) |

---

## 5. Estructura de carpetas

### Monorepo

```text
turismo-platform/
├── backend/                  # Laravel (API)
├── frontend/                 # Nuxt (portal + admin)
├── infra/
│   ├── docker/
│   │   ├── php/              # Dockerfile, php.ini, php-fpm.conf
│   │   ├── node/             # Dockerfile Nuxt
│   │   ├── nginx/            # nginx.conf, sites, security headers
│   │   └── postgres/         # init: extensiones postgis, unaccent, pg_trgm, citext
│   ├── monitoring/           # prometheus, grafana, loki (Fase 2)
│   └── scripts/              # deploy.sh, rollback.sh, backup-verify.sh
├── docs/
│   ├── adr/
│   ├── ARCHITECTURE.md  DATABASE.md  SECURITY.md  API.md
│   ├── DEPLOYMENT.md    OPERATIONS.md  ROADMAP.md  ISSUES.md
├── .github/
│   ├── workflows/            # ci.yml, deploy-staging.yml, deploy-prod.yml
│   ├── ISSUE_TEMPLATE/
│   └── pull_request_template.md
├── docker-compose.yml        # base común
├── docker-compose.dev.yml    # overrides dev (volúmenes, MinIO, Mailpit, xdebug)
├── docker-compose.prod.yml   # overrides prod (imágenes GHCR, límites, restart)
├── Makefile                  # atajos: make up, make test, make migrate
├── README.md  CONTRIBUTING.md  CHANGELOG.md
└── .env.example
```

### Backend (Laravel)

```text
backend/
├── app/
│   ├── Modules/
│   │   ├── Auth/
│   │   ├── Users/
│   │   ├── Access/                 # roles y permisos (agrupa Roles + Permissions)
│   │   ├── Audit/
│   │   ├── Catalogs/               # categorías, distritos (ubigeo), amenidades
│   │   ├── Tourism/
│   │   │   ├── Attractions/
│   │   │   ├── Activities/
│   │   │   └── Routes/             # Fase 2
│   │   ├── Providers/
│   │   ├── Businesses/
│   │   ├── Events/
│   │   ├── Media/
│   │   ├── Documents/
│   │   ├── Map/
│   │   ├── PublicPortal/
│   │   ├── Dashboard/
│   │   ├── Reports/
│   │   └── Notifications/
│   ├── Shared/
│   │   ├── Domain/                 # ValueObjects (GeoPoint, Money), Enums base
│   │   ├── Http/                   # BaseController, respuestas, paginación
│   │   ├── Concerns/               # traits: Auditable, HasPublicStatus
│   │   └── Contracts/
│   └── Infrastructure/
│       ├── Geo/                    # casts PostGIS, query macros (withinRadius, inBbox)
│       ├── Cache/                  # CacheVersion, claves y TTL centralizados
│       ├── Storage/                # URL firmadas, CDN URL builder
│       ├── Health/                 # checks /health
│       └── Logging/                # formateo JSON, request_id
├── bootstrap/  config/  routes/    # routes/api.php solo monta módulos
├── database/                       # migraciones transversales (extensiones)
└── tests/
    ├── Arch/                       # reglas de dependencias entre módulos
    └── Modules/<Modulo>/{Unit,Feature}
```

### Estructura interna de un módulo (ejemplo `Providers`)

```text
app/Modules/Providers/
├── Actions/                 # casos de uso: RegisterProvider, ApproveProvider, ObserveProvider
├── Contracts/               # API pública del módulo: ProviderQuery (interface) + DTOs
├── Data/                    # DTOs internos (cuando aportan valor)
├── Database/
│   ├── Migrations/
│   ├── Factories/
│   └── Seeders/
├── Enums/                   # ProviderStatus, ProviderType
├── Events/                  # ProviderApproved, ProviderObserved
├── Http/
│   ├── Controllers/         # delgados: request → action → resource
│   ├── Requests/            # Form Requests (validación)
│   └── Resources/           # API Resources (contrato JSON)
├── Jobs/
├── Listeners/
├── Models/
├── Policies/
├── Queries/                 # implementación de Contracts/ProviderQuery
├── Routes/api.php
└── ProvidersServiceProvider.php
```

**Actions vs Services vs Repositories:** usamos *Actions* (una clase = un caso de uso) para escrituras y *Queries* para lecturas complejas. Repositorios genéricos sobre Eloquent **no** se crean salvo que haya una razón concreta (p. ej. una consulta PostGIS reutilizada por varios módulos).

### Frontend (Nuxt)

```text
frontend/
├── app/
│   ├── pages/
│   │   ├── index.vue                    # Inicio
│   │   ├── que-visitar/[[slug]].vue
│   │   ├── donde-dormir/  donde-comer/  que-hacer/
│   │   ├── eventos/  mapa.vue  contacto.vue
│   │   └── admin/                       # SPA (ssr: false), middleware auth+permiso
│   │       ├── index.vue                # dashboard por rol
│   │       ├── atractivos/  prestadores/  eventos/
│   │       ├── documentos/  usuarios/  auditoria/  reportes/
│   ├── components/
│   │   ├── ui/          # base: Button, Input, Modal, DataTable, Badge de estado
│   │   ├── map/         # MapView (MapLibre GL), ClusterLayer, RadiusFilter
│   │   ├── public/      # tarjetas, hero, filtros
│   │   └── admin/       # formularios por módulo
│   ├── composables/     # useApi, useAuth, useCan(permission), useGeolocation
│   ├── stores/          # Pinia: auth, ui
│   ├── middleware/      # auth.ts, permission.ts, guest.ts
│   └── types/           # tipos generados desde OpenAPI
├── public/              # robots.txt, íconos
└── nuxt.config.ts       # routeRules: '/admin/**': { ssr: false }, ISR en portal
```

Mapa: **MapLibre GL JS** (open source, sin claves de licencia), con teselas de OpenStreetMap o un proveedor de teselas a definir.

---

## 13. Estrategia Redis

### Dos instancias, dos políticas

| Instancia | `maxmemory-policy` | Persistencia | Contiene |
|---|---|---|---|
| `redis-cache` | `allkeys-lru` | ninguna | cache de aplicación |
| `redis-store` | `noeviction` | AOF `everysec` | sesiones, colas (Horizon), locks, rate limiting |

**Por qué dos:** con una sola instancia, o el cache lleno expulsa sesiones y jobs (`allkeys-lru`), o el cache lleno hace fallar escrituras de colas y sesiones (`noeviction`). Separarlas cuesta un contenedor más y elimina ese riesgo. En MVP corren en el mismo host.

### Qué se cachea y TTL

| Dato | Clave (prefijo) | TTL | Invalidación |
|---|---|---|---|
| Catálogos (categorías, distritos) | `catalog:{type}:v{n}` | 24 h | versión al editar catálogo |
| Listados públicos de atractivos | `pub:attractions:v{n}:{hash(filtros)}` | 10 min | versión al publicar/editar |
| Detalle público de atractivo | `pub:attraction:{id}:v{n}` | 1 h | versión del registro |
| Eventos próximos | `pub:events:upcoming:v{n}` | 10 min | versión al cambiar evento |
| GeoJSON del mapa (por capa) | `map:{layer}:v{n}` | 15 min | versión de la capa |
| KPIs del dashboard | `dash:{role}:{scope}` | 5 min | expiración natural |
| Configuración del sistema | `settings:v{n}` | 24 h | versión al editar |
| Permisos de usuario | gestionado por spatie | 24 h | reset en cambio de rol |

**Invalidación por versión:** cada agregado tiene un contador `cachever:{nombre}`. Al modificar, se hace `INCR`; las claves viejas quedan huérfanas y expiran solas. Es más simple y fiable que borrar por patrón o depender de tags. Lo encapsula `Infrastructure/Cache/CacheVersion`.

**Qué NO se cachea:** datos del panel administrativo (necesitan frescura), cualquier respuesta dependiente del usuario salvo permisos, documentos privados.

### Otros usos

- **Rate limiting:** `login` 5/min por email+IP; API pública 60/min por IP; API autenticada 120/min por usuario; reseñas (Fase 2) 3/h por usuario.
- **Locks:** `Cache::lock()` en aprobación de prestadores y en generación de reportes para evitar doble ejecución.
- **Colas:** `mail` (alta prioridad), `default`, `media`, `reports` (baja prioridad, timeout largo).
