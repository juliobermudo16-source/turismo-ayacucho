# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · versionado [SemVer](https://semver.org/lang/es/).

## [0.1.0] — 2026-10-08

### Added
- Portal público: inicio, atractivos (búsqueda, filtros, orden, lista/mapa), prestadores por tipo, eventos por categoría, fichas con SEO y JSON-LD.
- Mapa turístico con capas y búsqueda por radio (PostGIS) + API `GET /api/v1/cercanos`.
- Planificador de itinerarios por días con orden sugerido, distancias y tiempos estimados.
- Panel administrativo: login, dashboard con indicadores y gráfico mensual, CRUD de atractivos, prestadores y eventos, máquina de estados de prestadores con historial, usuarios y roles, visor de auditoría, reportes CSV.
- Base de datos: RBAC con RLS, triggers de reglas de negocio, auditoría de solo inserción, storage de imágenes.
- SEO (sitemap, robots, Open Graph), manifest PWA, cabeceras de seguridad y CSP.
- SDD: constitución, spec 001, plan y tareas.
- CI con GitHub Actions y backup diario `pg_dump`.
- 18 pruebas unitarias y 15 pruebas de autorización en BD.

### Changed
- Arquitectura: se reemplaza la propuesta inicial Laravel + Docker + Redis + VPS por Next.js + Vercel + Supabase + Cloudflare (ver `docs/legacy-v0-laravel/` y ADR-005).
