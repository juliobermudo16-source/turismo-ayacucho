# ADR-004: PostGIS para información geográfica

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Atractivos, prestadores, eventos y rutas tienen ubicación. El portal necesita búsqueda por radio, cercanía, viewport del mapa y filtro por distrito.

## Decisión
- **PostGIS 3.5**.
- Puntos: `geography(Point, 4326)` → distancias en metros correctas sin proyecciones manuales.
- Rutas (Fase 2): `geography(LineString, 4326)`.
- Límites de distrito: `geometry(MultiPolygon, 4326)` (operaciones de contención más rápidas en `geometry`).
- Índices `GIST` en toda columna espacial consultada.
- Value object `GeoPoint(lat, lng)` en PHP para evitar inversiones de orden (PostGIS usa lng, lat).
- En el frontend: MapLibre GL JS (open source) con clustering en el cliente; GeoJSON servido por bbox.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| lat/lng como `decimal` + fórmula de Haversine | Sin índice espacial; consultas lentas y propensas a error |
| `geometry` para puntos | Distancias en grados; requiere transformar para metros |
| Google Maps | Costo por uso y dependencia de licencia; MapLibre + OSM es libre |

## Consecuencias
- ✔ Consultas de radio/bbox indexadas, en milisegundos para decenas de miles de puntos.
- ✖ Requiere imagen `postgis/postgis` y conocimiento GIS básico en el equipo.
