# ADR-002: Supabase (PostgreSQL + PostGIS, Auth, Storage)

- **Estado:** Aceptado · 2026-10-08

## Contexto
Se necesita una base relacional con soporte geográfico, autenticación y almacenamiento de archivos, gestionados y con plan gratuito.

## Decisión
Supabase en `sa-east-1` (la región más cercana a Perú):
- PostgreSQL 17 con **PostGIS activo desde el inicio** (geografía, distancias, índices GIST).
- **Row Level Security** en todas las tablas como capa principal de autorización.
- Supabase Auth con cookies vía `@supabase/ssr`.
- Supabase Storage para imágenes, sin archivos grandes en PostgreSQL.
- Migraciones SQL versionadas en `supabase/migrations/`.

## Alternativas
| Opción | Motivo de descarte |
|---|---|
| Neon / Vercel Postgres + Auth.js + S3 | Tres servicios que integrar en vez de uno |
| Firebase | NoSQL; sin PostGIS ni SQL relacional |
| PostgreSQL propio en Railway | Requiere operar backups, Auth y Storage |

## Consecuencias
- Plan Free: **sin backups automáticos** (se compensa con `pg_dump` diario en GitHub Actions), pausa tras 7 días sin actividad, 500 MB de BD y 1 GB de archivos. Los videos se incrustan desde YouTube.
- La clave publicable es pública por diseño; la seguridad depende de que RLS esté bien hecho (por eso existen las pruebas de autorización).
- Como es PostgreSQL estándar, se puede migrar con `pg_dump`.
