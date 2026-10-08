# Lista inicial de issues de GitHub

> Entregable 19. Organizados por *milestone* (sprint) y *épica*. Etiquetas: `type:*` (feature, chore, docs, security, test), `module:*`, `priority:*` (p0 bloqueante, p1, p2).
> Se pueden crear en lote con `gh issue create` una vez exista el repositorio.

## Milestone: Sprint 0 — Fundaciones

| # | Título | Etiquetas |
|---|---|---|
| 1 | chore: inicializar monorepo, ramas `main`/`develop` y protección de ramas | chore, p0 |
| 2 | docs: aprobar ADR 001–012 | docs, p0 |
| 3 | chore: crear proyecto Laravel 12 en `backend/` con estructura `app/Modules`, `Shared`, `Infrastructure` | chore, module:core, p0 |
| 4 | chore: crear proyecto Nuxt 3 + TypeScript + Tailwind en `frontend/` con `routeRules` portal/admin | chore, module:frontend, p0 |
| 5 | chore: Docker Compose dev (nginx, app, web, queue, scheduler, postgis, redis-cache, redis-store, minio, mailpit) | chore, infra, p0 |
| 6 | chore: Dockerfiles multi-stage de producción (api, web, nginx) no root | chore, infra, p1 |
| 7 | chore: CI en GitHub Actions — Pint, Larastan, ESLint, vue-tsc, Pest con PostGIS, Vitest | chore, ci, p0 |
| 8 | security: gitleaks, composer audit, npm audit y Dependabot | security, ci, p1 |
| 9 | feat: endpoints `/health/live` y `/health/ready` | feature, module:core, p1 |
| 10 | test: arch tests de fronteras entre módulos | test, module:core, p1 |
| 11 | chore: plantillas de PR e issues, CONTRIBUTING, Makefile | chore, docs, p1 |
| 12 | feat: migración de extensiones (postgis, citext, unaccent, pg_trgm) y config `es_unaccent` | feature, db, p0 |

## Milestone: Sprint 1 — Autenticación, usuarios y auditoría

| # | Título | Etiquetas |
|---|---|---|
| 13 | feat: login/logout con Sanctum SPA y rate limiting | feature, module:auth, p0 |
| 14 | feat: recuperación de contraseña y verificación de email | feature, module:auth, p0 |
| 15 | feat: 2FA TOTP con códigos de recuperación y enrolamiento obligatorio por rol | feature, module:auth, security, p0 |
| 16 | feat: gestión de sesiones activas y cierre remoto | feature, module:auth, p2 |
| 17 | feat: roles y permisos (seeder) + `GET /api/v1/me` con permisos efectivos | feature, module:access, p0 |
| 18 | feat: CRUD de usuarios y asignación de roles | feature, module:users, p0 |
| 19 | feat: tabla `audit_logs` append-only + trait `Auditable` + eventos de login | feature, module:audit, security, p0 |
| 20 | feat: visor de auditoría con filtros (admin) | feature, module:audit, p1 |
| 21 | feat: frontend — layout admin, login, 2FA, `useCan()`, middleware de permisos | feature, module:frontend, p0 |

## Milestone: Sprint 2 — Catálogos, multimedia y atractivos

| # | Título | Etiquetas |
|---|---|---|
| 22 | feat: catálogo de distritos (UBIGEO) con seeder | feature, module:catalogs, p0 |
| 23 | feat: categorías, amenidades y actividades (CRUD + cache versionado) | feature, module:catalogs, p0 |
| 24 | feat: módulo Media — subida a S3, validación, conversiones WebP en cola | feature, module:media, p0 |
| 25 | feat: Geo — cast `GeoPoint`, macros `withinRadius`/`inBbox` | feature, infra, p0 |
| 26 | feat: CRUD de atractivos con horarios, tarifas, amenidades y actividades | feature, module:attractions, p0 |
| 27 | feat: flujo editorial de atractivos (BORRADOR → EN_REVISION → PUBLICADO…) con historial | feature, module:attractions, p0 |
| 28 | feat: búsqueda full-text y trigram de atractivos | feature, module:attractions, p1 |
| 29 | feat: frontend — formularios de atractivos con selector de ubicación en mapa y galería | feature, module:frontend, p0 |

## Milestone: Sprint 3 — Empresas y prestadores

| # | Título | Etiquetas |
|---|---|---|
| 30 | feat: empresas con validación de RUC | feature, module:businesses, p0 |
| 31 | feat: CRUD de prestadores por categoría | feature, module:providers, p0 |
| 32 | feat: máquina de estados de prestadores con motivo obligatorio y lock | feature, module:providers, p0 |
| 33 | feat: cuenta PRESTADOR — ver/editar su ficha (Policy de propiedad) | feature, module:providers, security, p0 |
| 34 | test: matriz de autorización de prestadores por rol | test, module:providers, p0 |
| 35 | feat: frontend — bandeja de evaluación de prestadores | feature, module:frontend, p1 |

## Milestone: Sprint 4 — Eventos y documentos

| # | Título | Etiquetas |
|---|---|---|
| 36 | feat: CRUD de eventos con programa, visibilidad y publicación | feature, module:events, p0 |
| 37 | feat: documentos con versionado inmutable y checksum | feature, module:documents, p0 |
| 38 | feat: URLs firmadas para documentos privados | feature, module:documents, security, p0 |
| 39 | feat: job diario de vencimientos y correo de alerta | feature, module:documents, module:notifications, p1 |

## Milestone: Sprint 5 — Portal público

| # | Título | Etiquetas |
|---|---|---|
| 40 | feat: API pública `/api/v1/public/*` con cache y rate limit | feature, module:portal, p0 |
| 41 | feat: páginas del portal (inicio, qué visitar, dónde dormir/comer, qué hacer, eventos, contacto) | feature, module:frontend, p0 |
| 42 | feat: filtros por categoría, distrito, precio, distancia, actividad, dificultad | feature, module:portal, p0 |
| 43 | feat: SEO — meta, Open Graph, sitemap.xml, robots.txt, Schema.org (TouristAttraction, Event, LodgingBusiness) | feature, module:frontend, p1 |
| 44 | test: accesibilidad WCAG 2.1 AA (axe) en páginas públicas | test, module:frontend, p1 |

## Milestone: Sprint 6 — Mapa y dashboard

| # | Título | Etiquetas |
|---|---|---|
| 45 | feat: endpoint GeoJSON por capa y bbox | feature, module:map, p0 |
| 46 | feat: mapa MapLibre con clustering, capas, búsqueda por radio y geolocalización | feature, module:frontend, p0 |
| 47 | feat: dashboard por rol (DIRECTOR, TECNICO, PRESTADOR) | feature, module:dashboard, p1 |
| 48 | perf: índices GIST/parciales verificados con EXPLAIN ANALYZE sobre 5 000 puntos | perf, db, p1 |

## Milestone: Sprint 7 — Reportes y salida a producción

| # | Título | Etiquetas |
|---|---|---|
| 49 | feat: reportes PDF/XLSX/CSV asíncronos (prestadores, atractivos, eventos) | feature, module:reports, p0 |
| 50 | chore: servidor de staging y producción, `deploy.sh` y `rollback.sh` | chore, infra, p0 |
| 51 | chore: pgBackRest + replicación de bucket + workflow de prueba de restauración | chore, infra, p0 |
| 52 | chore: Sentry y monitor de uptime | chore, infra, p1 |
| 53 | security: revisión de seguridad (OWASP ASVS nivel 1) y cabeceras/CSP | security, p0 |
| 54 | test: E2E Playwright de flujos críticos | test, p1 |
| 55 | test: prueba de carga básica (k6) del portal y mapa | test, perf, p2 |
| 56 | docs: manual de usuario por rol y runbooks | docs, p1 |
