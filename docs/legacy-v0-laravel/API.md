# API REST — Convenciones

> Estado: **Propuesta v0.1**. La referencia completa se genera como OpenAPI 3.1 (con `dedoc/scramble`) y se publica en `/docs/api` solo en entornos no productivos o para usuarios autenticados.

## Base

- Prefijo versionado: `/api/v1`. Un cambio incompatible crea `/api/v2`; la versión anterior se mantiene al menos 6 meses.
- Dos superficies:
  - `/api/v1/public/*` — sin autenticación, solo contenido publicado, cacheable.
  - `/api/v1/*` — autenticada (sesión Sanctum), con Policy en cada endpoint.
- JSON, `snake_case`, fechas ISO-8601 UTC, IDs UUID, coordenadas como `{ "lat": -12.94, "lng": -74.25 }`.

## Paginación, filtros y orden

```text
GET /api/v1/public/attractions?filter[category]=natural&filter[district]=050401
    &near=-12.94,-74.25&radius=5000&sort=-published_at&page=2&per_page=20
```

- `per_page` máx. 100. Listados grandes del mapa usan `bbox=west,south,east,north` y devuelven GeoJSON.
- Filtros y ordenamientos permitidos en lista blanca por endpoint (`spatie/laravel-query-builder`).

Respuesta de listado:

```json
{
  "data": [ { "id": "0192…", "name": "…", "slug": "…" } ],
  "meta": { "current_page": 2, "per_page": 20, "total": 134, "last_page": 7 },
  "links": { "next": "…", "prev": "…" }
}
```

## Errores

| Código | Uso |
|---|---|
| 401 | no autenticado |
| 403 | sin permiso (no revela si el recurso existe para recursos ajenos → se usa 404) |
| 404 | no existe o no visible |
| 409 | transición de estado inválida / conflicto |
| 422 | validación — `{ "message": "...", "errors": { "campo": ["..."] } }` |
| 429 | rate limit, con `Retry-After` |

## Endpoints MVP (resumen)

| Método | Ruta | Permiso |
|---|---|---|
| POST | `/auth/login`, `/auth/logout`, `/auth/two-factor-challenge` | — |
| GET | `/api/v1/me` | autenticado |
| GET/POST/PATCH/DELETE | `/api/v1/users` | `users.*` |
| GET/POST/PATCH/DELETE | `/api/v1/attractions` | `attractions.*` |
| POST | `/api/v1/attractions/{id}/transitions` `{to, notes}` | `attractions.publish` / `update` |
| GET/POST/PATCH/DELETE | `/api/v1/providers` | `providers.*` |
| POST | `/api/v1/providers/{id}/transitions` | `providers.approve` |
| GET/POST/PATCH | `/api/v1/businesses` | `businesses.*` |
| GET/POST/PATCH/DELETE | `/api/v1/events` | `events.*` |
| POST | `/api/v1/{resource}/{id}/media` | `media.manage` |
| GET/POST | `/api/v1/documents`, `/api/v1/documents/{id}/versions` | `documents.*` |
| GET | `/api/v1/documents/{id}/download` → URL firmada | `documents.view` |
| GET | `/api/v1/audit-logs` | `audit.view` |
| POST/GET | `/api/v1/reports` (crea export) / `/api/v1/reports/{id}` | `reports.export` |
| GET | `/api/v1/dashboard` | según rol |
| GET | `/api/v1/public/attractions[/{slug}]`, `/providers`, `/events`, `/categories`, `/districts` | público |
| GET | `/api/v1/public/map/{layer}?bbox=` | público |
| GET | `/health/live`, `/health/ready` | público (detalle solo interno) |

Las transiciones de estado se exponen como recurso (`/transitions`) y no como `PATCH status`, para validar la máquina de estados, exigir motivo y auditar en un solo lugar.
