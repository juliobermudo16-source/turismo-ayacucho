# Base de datos — Modelo inicial

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 6 (modelo de datos inicial) y 7 (diagrama ER). Alcance: MVP; las tablas de Fase 2 aparecen esbozadas al final.

## Convenciones

| Aspecto | Convención |
|---|---|
| Nombres | `snake_case`, tablas en plural inglés (`attractions`), columnas en inglés; valores de enums en español (`PUBLICADO`) como en el Prompt Maestro |
| PK de entidades de dominio | `uuid` v7 (ordenable en el tiempo, no enumerable desde la API) — ADR-012 |
| PK de catálogos y logs | `bigint generated always as identity` |
| Fechas | `timestamptz`; la app trabaja en UTC y muestra en `America/Lima` |
| Dinero | `numeric(10,2)` + `currency char(3) default 'PEN'` |
| Geografía | `geography(Point, 4326)` para puntos; `geography(LineString, 4326)` para rutas; `geometry(MultiPolygon, 4326)` para límites de distrito |
| Enums | `varchar` + `CHECK` (más fácil de migrar que `CREATE TYPE`); fuente de verdad en un Enum PHP |
| Borrado | `deleted_at` (soft delete) en entidades de negocio; los catálogos se desactivan con `is_active` |
| Autoría | `created_by`, `updated_by` → `users.id` en entidades editables |
| Texto con mayúsculas/minúsculas | `citext` para emails |

### Extensiones requeridas

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS unaccent;   -- búsqueda sin tildes
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- búsqueda difusa por nombre
```

Configuración de búsqueda: `CREATE TEXT SEARCH CONFIGURATION es_unaccent (COPY = spanish)` + mapeo `unaccent`.

---

## Diagrama ER (MVP)

```mermaid
erDiagram
    users ||--o{ model_has_roles : tiene
    roles ||--o{ model_has_roles : asignado
    roles ||--o{ role_has_permissions : agrupa
    permissions ||--o{ role_has_permissions : incluido

    users ||--o{ audit_logs : genera
    users ||--o| providers : "administra (PRESTADOR)"

    districts ||--o{ attractions : ubica
    districts ||--o{ providers : ubica
    districts ||--o{ events : ubica

    categories ||--o{ categories : subcategoria
    categories ||--o{ attractions : clasifica
    categories ||--o{ providers : clasifica
    categories ||--o{ events : clasifica

    attractions ||--o{ attraction_schedules : horarios
    attractions ||--o{ attraction_fees : tarifas
    attractions }o--o{ amenities : servicios
    attractions }o--o{ activities : actividades
    attractions ||--o{ events : "sede opcional"

    businesses ||--o{ providers : opera
    providers ||--o{ provider_status_history : historial
    providers }o--o{ amenities : servicios

    documents ||--o{ document_versions : versiones
    media }o--|| attractions : "polimórfico"
    documents }o--|| providers : "polimórfico"

    users ||--o{ report_exports : solicita

    users {
        uuid id PK
        varchar name
        citext email UK
        varchar password
        timestamptz email_verified_at
        text two_factor_secret
        text two_factor_recovery_codes
        timestamptz two_factor_confirmed_at
        varchar status
        timestamptz last_login_at
        timestamptz deleted_at
    }
    districts {
        bigint id PK
        char ubigeo UK
        varchar name
        varchar province
        varchar department
        geometry boundary
    }
    categories {
        bigint id PK
        bigint parent_id FK
        varchar scope
        varchar name
        varchar slug
        boolean is_active
    }
    attractions {
        uuid id PK
        bigint category_id FK
        bigint district_id FK
        varchar name
        varchar slug UK
        text description
        geography location
        varchar difficulty
        varchar status
        timestamptz published_at
        tsvector search_vector
    }
    businesses {
        uuid id PK
        char ruc UK
        varchar legal_name
        varchar legal_representative
    }
    providers {
        uuid id PK
        uuid business_id FK
        uuid user_id FK
        bigint category_id FK
        bigint district_id FK
        varchar trade_name
        geography location
        varchar status
    }
    events {
        uuid id PK
        bigint category_id FK
        bigint district_id FK
        uuid attraction_id FK
        varchar title
        timestamptz starts_at
        timestamptz ends_at
        geography location
        varchar status
        varchar visibility
    }
    documents {
        uuid id PK
        varchar documentable_type
        uuid documentable_id
        varchar document_type
        date expires_at
        varchar status
    }
    document_versions {
        uuid id PK
        uuid document_id FK
        int version
        varchar path
        char sha256
    }
    audit_logs {
        bigint id PK
        timestamptz occurred_at
        uuid user_id FK
        varchar action
        varchar module
        varchar auditable_type
        varchar auditable_id
        jsonb old_values
        jsonb new_values
        inet ip
    }
```

---

## Tablas MVP

### Plataforma

**`users`** — ver diagrama. Además: `remember_token`, `created_at`, `updated_at`.
`status IN ('ACTIVO','SUSPENDIDO')`. Índice único en `email` (citext → insensible a mayúsculas).

**`roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`** — esquema estándar de `spatie/laravel-permission` (con `model_id` tipo `uuid`). Ver [SECURITY.md](SECURITY.md).

**`password_reset_tokens`** — estándar Laravel.
**Sesiones** — en Redis, **sin tabla**.

**`audit_logs`** (ADR-010)

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint identity | PK |
| occurred_at | timestamptz not null default now() | |
| user_id | uuid null | FK `users` (null = sistema/anónimo) |
| action | varchar(30) | `CREATE`, `UPDATE`, `DELETE`, `RESTORE`, `STATUS_CHANGE`, `LOGIN`, `LOGIN_FAILED`, `EXPORT`, `PERMISSION_CHANGE` |
| module | varchar(50) | `Providers`, `Attractions`… |
| auditable_type | varchar(100) null | |
| auditable_id | varchar(36) null | uuid o bigint como texto |
| old_values / new_values | jsonb null | solo campos modificados; campos sensibles excluidos |
| ip | inet null | |
| user_agent | varchar(500) null | |
| request_id | uuid null | correlación con logs de aplicación |

Índices: `(auditable_type, auditable_id)`, `(user_id, occurred_at desc)`, `BRIN(occurred_at)`.
Protección: trigger `BEFORE UPDATE OR DELETE` que lanza excepción + el rol de BD de la aplicación solo tiene `INSERT, SELECT` sobre la tabla. Particionado mensual cuando supere ~10 M filas.

### Catálogos

**`districts`** — distritos con código UBIGEO INEI (`char(6)` único), provincia, departamento y `boundary geometry(MultiPolygon,4326)` opcional (para filtros "por distrito" en el mapa). Se carga por seeder.

**`categories`** — árbol de un nivel (`parent_id`) con `scope IN ('ATTRACTION','PROVIDER','EVENT','MEDIA')`. Único `(scope, slug)`. Ejemplos de seeder: *Atractivos → Natural / Cultural / Arqueológico / Religioso*, *Prestadores → Hotel / Hostal / Restaurante / Agencia / Guía / Transporte / Artesano / Operador / Centro recreativo*.

**`amenities`** (servicios: estacionamiento, SS.HH., wifi, accesible en silla de ruedas…) con `scope`. Pivots `attraction_amenity`, `provider_amenity`.

**`activities`** (trekking, observación de aves, fotografía…) y pivot `activity_attraction`.

### Atractivos turísticos

**`attractions`**

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid | PK |
| category_id | bigint FK | subcategoría o categoría |
| district_id | bigint FK | |
| name | varchar(200) | |
| slug | varchar(220) unique | URL amigable |
| summary | varchar(300) | para tarjetas y meta description |
| description, history, how_to_get_there, recommendations | text | |
| address | varchar(300) null | |
| location | geography(Point,4326) not null | |
| altitude_m | integer null | |
| difficulty | varchar(10) null | `BAJA`, `MEDIA`, `ALTA` |
| accessibility_notes | text null | |
| conservation_status | varchar(20) null | `BUENO`, `REGULAR`, `MALO`, `EN_RIESGO` |
| best_months | smallint[] null | temporadas recomendadas (1–12) |
| contact_phone, contact_email | varchar null | |
| status | varchar(15) | `BORRADOR`, `EN_REVISION`, `PUBLICADO`, `SUSPENDIDO`, `ARCHIVADO` |
| published_at | timestamptz null | |
| search_vector | tsvector **generated** | `name` (A) + `summary` (B) + `description` (C), config `es_unaccent` |
| created_by, updated_by | uuid FK users | |
| timestamps, deleted_at | | |

Índices:
- `GIST(location)` — radio, cercanía, bounding box.
- `GIN(search_vector)` — búsqueda full-text.
- `GIN(name gin_trgm_ops)` — autocompletado tolerante a errores.
- `(category_id)`, `(district_id)`.
- Parcial `(published_at desc) WHERE status = 'PUBLICADO' AND deleted_at IS NULL` — consulta dominante del portal.

**`attraction_schedules`**: `attraction_id`, `day_of_week smallint (1–7)`, `opens_at time`, `closes_at time`, `notes`. Único `(attraction_id, day_of_week, opens_at)`.

**`attraction_fees`**: `attraction_id`, `visitor_type IN ('NACIONAL','EXTRANJERO','ESTUDIANTE','NINO','ADULTO_MAYOR')`, `amount numeric(10,2) CHECK (amount >= 0)`, `currency`, `notes`.

**`attraction_status_history`**: `attraction_id`, `from_status`, `to_status`, `notes`, `changed_by`, `created_at` — trazabilidad del flujo editorial (complementa `audit_logs` con una consulta barata para la UI).

### Empresas y prestadores

**Modelo:** una *empresa* (`businesses`) es la persona jurídica o natural con RUC; un *prestador* (`providers`) es la unidad que presta el servicio turístico y se registra/aprueba (un hotel, un restaurante, un guía). Una empresa puede tener varios prestadores (cadena con dos hoteles). Un guía o artesano independiente puede ser prestador **sin** empresa.

**`businesses`**: `id uuid`, `ruc char(11) unique` (validación de dígito verificador), `legal_name`, `trade_name`, `taxpayer_type` (`PERSONA_NATURAL`/`PERSONA_JURIDICA`), `legal_representative`, `representative_document`, `fiscal_address`, `phone`, `email citext`, timestamps, `deleted_at`.

**`providers`**

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid | PK |
| business_id | uuid FK null | |
| user_id | uuid FK null | cuenta PRESTADOR que gestiona su ficha |
| category_id | bigint FK | tipo de prestador |
| district_id | bigint FK | |
| trade_name | varchar(200) | |
| slug | varchar(220) unique | |
| description | text | |
| person_name, person_document | varchar null | para personas sin empresa (guías) |
| address | varchar(300) | |
| location | geography(Point,4326) null | |
| phone, email, website | varchar | |
| social_links | jsonb | `{"facebook": "...", "instagram": "..."}` validado en Request |
| price_range | smallint null | 1–4, para filtro "precio" del portal |
| capacity | integer null | habitaciones/plazas/mesas según tipo |
| status | varchar(15) | `REGISTRADO`, `EN_EVALUACION`, `OBSERVADO`, `APROBADO`, `SUSPENDIDO` |
| approved_at, approved_by | | |
| is_public | boolean generated | `status = 'APROBADO'` |
| created_by, updated_by, timestamps, deleted_at | | |

Índices: `GIST(location)`, `(category_id, district_id) WHERE status='APROBADO'`, `(business_id)`, `(user_id)`, `GIN(trade_name gin_trgm_ops)`.

**`provider_status_history`**: igual que el de atractivos; el motivo (`notes`) es **obligatorio** en `OBSERVADO` y `SUSPENDIDO`.

Transiciones válidas (máquina de estados en un Enum PHP, verificada en la Action):

```mermaid
stateDiagram-v2
    [*] --> REGISTRADO
    REGISTRADO --> EN_EVALUACION
    EN_EVALUACION --> OBSERVADO
    EN_EVALUACION --> APROBADO
    OBSERVADO --> EN_EVALUACION: subsanación
    APROBADO --> SUSPENDIDO
    SUSPENDIDO --> EN_EVALUACION: rehabilitación
```

### Eventos

**`events`**: `id uuid`, `category_id`, `district_id`, `attraction_id null` (sede), `title`, `slug unique`, `summary`, `description`, `program jsonb` (lista de `{fecha, hora, actividad}`), `starts_at timestamptz`, `ends_at timestamptz CHECK (ends_at >= starts_at)`, `venue`, `location geography(Point) null`, `organizer`, `contact`, `status IN ('BORRADOR','PUBLICADO','CANCELADO','FINALIZADO')`, `visibility IN ('PUBLICO','INTERNO')`, autoría, timestamps, `deleted_at`.
Índices: `(starts_at) WHERE status='PUBLICADO' AND visibility='PUBLICO'`, `GIST(location)`.
Eventos recurrentes (festividades anuales) se modelan en Fase 2; en MVP se registra cada edición.

### Multimedia

**`media`** — esquema de `spatie/laravel-medialibrary` (polimórfico `model_type`/`model_id`, `collection_name`, `disk`, `file_name`, `mime_type`, `size`, `custom_properties` con `alt` y `caption`, `generated_conversions`, `order_column`). Disco `s3`. Las conversiones (thumb 400px, card 800px, hero 1600px, en WebP) se generan en la cola `media`.

### Gestión documental básica

**`documents`**: `id uuid`, `documentable_type`/`documentable_id` (prestador, empresa, evento), `document_type IN ('LICENCIA','CERTIFICADO','RESOLUCION','ACTA','INFORME','EXPEDIENTE','SOLICITUD')`, `number`, `title`, `issuer`, `issued_at date`, `expires_at date null`, `status IN ('VIGENTE','POR_VENCER','VENCIDO','ANULADO')`, `visibility IN ('PRIVADO','PUBLICO')`, `current_version_id`, autoría, timestamps, `deleted_at`.
Índices: `(documentable_type, documentable_id)`, `(expires_at) WHERE status IN ('VIGENTE','POR_VENCER')` (para el job diario de alertas).

**`document_versions`**: `id uuid`, `document_id FK`, `version int`, `disk`, `path`, `original_name`, `mime_type`, `size`, `sha256 char(64)`, `uploaded_by`, `created_at`. Único `(document_id, version)`. **Inmutables**: nunca se sobrescriben, se agrega una versión.

### Reportes

**`report_exports`**: `id uuid`, `user_id`, `report_type`, `format IN ('PDF','XLSX','CSV')`, `filters jsonb`, `status IN ('PENDIENTE','PROCESANDO','LISTO','FALLIDO')`, `path null`, `error null`, `expires_at` (los archivos se borran a los 7 días), timestamps.

---

## Consultas PostGIS de referencia

```sql
-- Atractivos publicados a ≤ 5 km de un punto, ordenados por distancia
SELECT id, name, ST_Distance(location, ST_MakePoint(:lng, :lat)::geography) AS meters
FROM attractions
WHERE status = 'PUBLICADO' AND deleted_at IS NULL
  AND ST_DWithin(location, ST_MakePoint(:lng, :lat)::geography, 5000)
ORDER BY location <-> ST_MakePoint(:lng, :lat)::geography
LIMIT 50;

-- Elementos dentro del viewport del mapa (bounding box)
SELECT id, name, ST_AsGeoJSON(location)::json AS geometry
FROM attractions
WHERE status = 'PUBLICADO'
  AND location && ST_MakeEnvelope(:west, :south, :east, :north, 4326)::geography;
```

Ojo con el orden de coordenadas: PostGIS usa **(longitud, latitud)**. El DTO `GeoPoint` lo encapsula para que nadie lo invierta a mano.

Toda consulta nueva sobre tablas grandes se revisa con `EXPLAIN (ANALYZE, BUFFERS)` en el PR.

---

## Fase 2 (esbozo, no se crea en MVP)

| Tabla | Propósito |
|---|---|
| `tourist_routes`, `route_stops` | rutas con `geography(LineString)` y paradas ordenadas (atractivos/prestadores) |
| `inspections`, `inspection_checklists`, `inspection_items`, `inspection_results` | programación, checklist versionado, resultados, actas |
| `complaints`, `complaint_status_history` | reclamos y denuncias con ubicación y adjuntos |
| `surveys`, `survey_questions`, `survey_responses`, `survey_answers` | encuestas configurables |
| `reviews`, `review_reports` | opiniones con moderación (polimórfico) |
| `visitor_stats` | estadística mensual agregada por atractivo/distrito/tipo de visitante |
| `itineraries`, `itinerary_items` | planificador turístico |
| `notifications` | notificaciones internas (tabla estándar Laravel) |

## Datos de semilla iniciales

Roles y permisos · usuario SUPER_ADMIN (credenciales por variable de entorno, cambio obligatorio en primer login) · distritos del ámbito de la Dirección (UBIGEO) · categorías, amenidades y actividades base.
