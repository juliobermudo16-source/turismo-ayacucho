# Base de datos

PostgreSQL 17 (Supabase, sa-east-1) con PostGIS. Fuente de verdad: `supabase/migrations/`.

## Diagrama ER

```mermaid
erDiagram
    auth_users ||--|| profiles : "1 perfil"
    roles ||--o{ profiles : asigna
    roles ||--o{ role_permissions : agrupa
    permissions ||--o{ role_permissions : incluye
    categories ||--o{ attractions : clasifica
    auth_users ||--o{ providers : "owner (PRESTADOR)"
    auth_users ||--o{ audit_logs : genera

    profiles { uuid id PK "= auth.users.id"  text full_name  text role_code FK }
    roles { text code PK  text name }
    permissions { text code PK "recurso.accion"  text description }
    role_permissions { text role_code PK  text permission_code PK }
    categories { bigint id PK  text scope  text name  text slug }
    attractions {
      uuid id PK  bigint category_id FK  text name  text slug UK
      float latitude  float longitude  geography location "generada, GIST"
      text status  timestamptz published_at  timestamptz deleted_at
    }
    providers {
      uuid id PK  text type  text trade_name  text slug UK  text ruc
      geography location  text status  text status_notes  uuid owner_id FK
    }
    events {
      uuid id PK  text category  text title  text slug UK
      timestamptz starts_at  timestamptz ends_at  geography location  text status
    }
    visitor_stats { bigint id PK  smallint year  smallint month  int national_visitors  int foreign_visitors }
    audit_logs {
      bigint id PK  timestamptz occurred_at  uuid user_id  text user_email
      text action  text module  text record_id  jsonb old_values  jsonb new_values  text ip  text user_agent
    }
```

## Tablas

| Tabla | Propósito | Claves e índices |
|---|---|---|
| `roles`, `permissions`, `role_permissions` | RBAC configurable sin desplegar código | PK compuesta; índice por permiso |
| `profiles` | Perfil y rol de cada usuario de Supabase Auth (se crea con trigger al registrarse) | FK a `auth.users` y `roles` |
| `categories` | Categorías de atractivos | único `(scope, slug)` |
| `attractions` | Inventario de atractivos (§7 del requerimiento) | `slug` único; GIST(`location`); parcial `(published_at) WHERE status='PUBLICADO'` |
| `providers` | Prestadores turísticos y su estado | `slug` único; GIST; parcial por tipo de activos; CHECK RUC; CHECK lat/lng juntas |
| `events` | Agenda de eventos | `slug` único; parcial por fecha de publicados; CHECK fin ≥ inicio |
| `visitor_stats` | Estadística mensual agregada | único `(year, month)` |
| `audit_logs` | Auditoría de solo inserción | `(module, record_id)`, `(occurred_at desc)` |

Convenciones: UUID en entidades de negocio, `timestamptz`, `created_at`/`updated_at` (trigger), **soft delete** con `deleted_at`, estados como `text` + `CHECK`, `created_by`/`updated_by`.

## PostGIS

`location geography(Point, 4326)` es una **columna generada** a partir de `latitude`/`longitude`, de modo que nunca se desincroniza. La función `nearby_places(lat, lng, radius_m)` usa `ST_DWithin` (con índice GIST) y `ST_Distance` (en metros). Es `security invoker`, así que respeta RLS.

```sql
select * from nearby_places(-13.1631, -74.2236, 3000);
```

## Reglas en la base de datos

| Regla | Mecanismo |
|---|---|
| Quién lee/escribe cada tabla | Políticas RLS con `has_permission('recurso.accion')` |
| Publicar/suspender/archivar atractivos exige `attractions.publish` | Trigger `enforce_attraction_rules` |
| Máquina de estados de prestadores + motivo obligatorio | Trigger `enforce_provider_rules` + `provider_transition_allowed()` |
| Eliminación lógica exige `*.delete` | Triggers `enforce_*_rules` |
| Solo `users.manage` cambia roles; nadie se cambia a sí mismo | Trigger `enforce_profile_rules` |
| Auditoría automática | Trigger `audit_trigger` (security definer) en attractions, providers, events, profiles |
| Auditoría inmutable | Trigger que rechaza UPDATE/DELETE/TRUNCATE + `revoke` de privilegios |

Las comprobaciones de permisos aplican a sesiones de la API (`anon`/`authenticated`). Las sesiones administrativas de BD (SQL Editor o migraciones) están exentas de esos checks, pero no de las reglas de integridad (`is_api_session()`).

## Storage

Bucket `media` público (lectura) con límite de 5 MB y solo JPG/PNG/WebP. Subir, actualizar o borrar exige `media.manage` (políticas sobre `storage.objects`). Los nombres de archivo son UUID inmutables con `cache-control` de 1 año.

## Backups

El plan Free no incluye backups. El workflow `.github/workflows/backup.yml` ejecuta `pg_dump` diario de los esquemas `public` y `auth`, verifica el archivo con `pg_restore --list` y lo guarda como artefacto privado durante 30 días. Necesita el secreto `SUPABASE_DB_URL`.

Restauración:
```bash
pg_restore --no-owner --dbname "$DESTINO_DB_URL" backup-AAAAMMDD-HHMM.dump
```
