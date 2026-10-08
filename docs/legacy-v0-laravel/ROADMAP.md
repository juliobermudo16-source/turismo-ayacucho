# Roadmap y plan de desarrollo SSD

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 17 (roadmap MVP → Fase 2 → Fase 3) y 20 (plan de desarrollo siguiendo SSD).
> Supuesto de capacidad: equipo pequeño (1–3 desarrolladores + asistencia de IA), sprints de **2 semanas**. Ajustar cuando se conozca el equipo real.

## 1. Roadmap

```mermaid
gantt
    title Roadmap (estimado, sprints de 2 semanas)
    dateFormat YYYY-MM-DD
    axisFormat %b %Y

    section Fundaciones
    Sprint 0 — Infra, repo, CI, esqueleto      :s0, 2026-10-19, 14d
    section MVP
    S1 — Auth, usuarios, roles, auditoría      :s1, after s0, 14d
    S2 — Catálogos, media, atractivos (admin)  :s2, after s1, 14d
    S3 — Empresas y prestadores + flujo        :s3, after s2, 14d
    S4 — Eventos + gestión documental básica   :s4, after s3, 14d
    S5 — Portal público + SEO                  :s5, after s4, 14d
    S6 — Mapa GIS + dashboard por rol          :s6, after s5, 14d
    S7 — Reportes, hardening, UAT              :s7, after s6, 14d
    Release MVP v1.0                           :milestone, after s7, 0d
    section Fase 2
    Inspecciones, reclamos, notificaciones     :f2a, after s7, 42d
    Encuestas, opiniones, rutas, planificador  :f2b, after f2a, 42d
    Estadísticas avanzadas, multimedia, Prometheus/Grafana :f2c, after f2b, 28d
    section Fase 3
    PWA, IA (RAG), recomendaciones, integraciones :f3, after f2c, 84d
```

### MVP (v1.0) — ~16 semanas

| Sprint | Entregable | Criterio de salida |
|---|---|---|
| **0** | Monorepo, Docker dev, Laravel + Nuxt esqueleto, CI (lint+tests+audit), estructura modular, arch tests, `/health`, ADRs aprobados | `make up` levanta todo; CI verde; PR template activo |
| **1** | Login, logout, reset, verificación de email, 2FA, sesiones activas, usuarios, roles/permisos, `audit_logs` con trait `Auditable` | Tests de autorización por rol en verde; auditoría inmutable comprobada |
| **2** | Distritos (UBIGEO), categorías, amenidades, actividades; módulo Media (S3 + conversiones en cola); CRUD de atractivos con flujo editorial | Un EDITOR crea un atractivo con fotos; un TECNICO lo publica |
| **3** | Empresas (validación RUC), prestadores, máquina de estados, historial, cuenta PRESTADOR con acceso a su ficha | Flujo REGISTRADO → APROBADO completo y auditado |
| **4** | Eventos; documentos con versiones, vencimientos y job diario de alertas (correo) | Documento por vencer genera correo en Mailpit |
| **5** | Portal: inicio, qué visitar, dónde dormir/comer, qué hacer, eventos, contacto; filtros; SSR, sitemap, Open Graph, Schema.org | Lighthouse SEO ≥ 95, Performance ≥ 85 móvil |
| **6** | Mapa (MapLibre, clustering, capas, radio, geolocalización); dashboards DIRECTOR / TECNICO / PRESTADOR | Búsqueda por radio < 200 ms con 5 000 puntos |
| **7** | Reportes PDF/XLSX/CSV en cola; revisión de seguridad; pruebas de carga básicas; staging, backups probados, despliegue a producción; UAT con la Dirección | Restauración de backup probada; checklist de calidad completo |

### Fase 2 (v2.x) — ~6 meses
Inspecciones (checklists, actas, historial) · Reclamos y denuncias · Notificaciones internas + correo · Encuestas configurables · Opiniones con moderación y antispam · Rutas turísticas (LineString) · Planificador de itinerarios (reglas, sin IA) · Estadísticas y observatorio (`visitor_stats`, importación de datos) · Multimedia avanzada (videos, galerías por etiquetas) · Prometheus/Grafana/Loki · Cuenta TURISTA.

### Fase 3 (v3.x)
PWA instalable con contenido offline y mapa en cache · Asistente turístico con IA usando **RAG sobre datos publicados** del sistema (sin inventar horarios ni precios; responde "no tengo ese dato" cuando falta) · Recomendaciones · Analítica avanzada · Integraciones externas (MINCETUR, sistemas municipales) · Automatizaciones. Evaluar extracción de `Statistics` o `AI` como servicio **solo** si las métricas lo justifican.

## 2. Plan de desarrollo SSD

> **Nota:** el Prompt Maestro menciona la "metodología SSD definida para el proyecto" sin incluir su definición. Este plan aplica el ciclo de 16 pasos de la §5 del Prompt Maestro. Si SSD tiene un documento propio, se adapta este apartado.

### Ciclo por funcionalidad

```mermaid
flowchart LR
    A[1-4 Análisis<br/>requerimiento, módulo,<br/>dependencias, impacto] --> B[5-6 Diseño<br/>propuesta según §57]
    B --> C{7 ¿Cambio<br/>arquitectónico?}
    C -- sí --> D[Aprobación<br/>+ ADR]
    C -- no --> E
    D --> E[8 Implementación<br/>en feature/*]
    E --> F[9-12 Pruebas,<br/>validaciones,<br/>seguridad, rendimiento]
    F --> G[13-16 Documentación,<br/>commit, PR]
    G --> H[Revisión + CI verde<br/>→ merge a develop]
```

### Artefactos por fase del ciclo

| Paso | Artefacto | Dónde |
|---|---|---|
| Análisis + diseño | Especificación de la funcionalidad (formato §57: análisis, impacto, diseño, BD, backend, frontend, API, seguridad, testing) | cuerpo del issue o `docs/specs/<modulo>-<feature>.md` |
| Decisión arquitectónica | ADR | `docs/adr/` |
| Implementación | Commits Conventional Commits pequeños | rama `feature/*` |
| Pruebas | Pest (unit/feature/authorization), Vitest, Playwright para flujos críticos | `backend/tests`, `frontend/tests` |
| Revisión | PR con plantilla completa | GitHub |
| Documentación | API.md / OpenAPI, DATABASE.md, CHANGELOG.md | repo |

### Definition of Ready (antes de empezar)
- Issue con criterio de aceptación verificable.
- Módulo y permisos identificados.
- Diseño aprobado si toca BD, seguridad o arquitectura.

### Definition of Done (§58 del Prompt Maestro)
- [ ] Funcionalidad cumple criterios de aceptación.
- [ ] Policy y permisos aplicados; tests de autorización (permitido / denegado / ajeno).
- [ ] Tests en verde; cobertura de la lógica nueva ≥ 80 %.
- [ ] Sin N+1 (`Model::preventLazyLoading()` en dev/test); consultas nuevas revisadas con `EXPLAIN`.
- [ ] Mutaciones auditadas.
- [ ] Larastan, Pint, ESLint, vue-tsc sin errores; arch tests en verde.
- [ ] Documentación y CHANGELOG actualizados.
- [ ] PR revisado y fusionado; desplegado en staging sin errores.

### Pirámide de pruebas priorizada

| Tipo | Herramienta | Foco MVP |
|---|---|---|
| Unit | Pest | máquinas de estado, validación RUC, GeoPoint, cálculo de vencimientos |
| Feature / API | Pest + PostGIS real (no SQLite: necesitamos PostGIS) | CRUDs, filtros, paginación, consultas geográficas |
| Authorization | Pest datasets rol × permiso | cada endpoint con cada rol |
| Integration | Pest | eventos entre módulos, jobs, S3 (MinIO en CI) |
| Arquitectura | Pest `arch()` | fronteras de módulos, controladores sin lógica |
| E2E | Playwright | login + 2FA, publicar atractivo, aprobar prestador, portal y mapa |
