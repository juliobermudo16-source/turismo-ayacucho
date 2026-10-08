# ADR-002: PostgreSQL como base de datos principal

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
El sistema maneja datos relacionales (prestadores, empresas, documentos, auditoría), datos geográficos y búsqueda de texto en español.

## Problema
Elegir un motor que cubra integridad relacional, GIS y búsqueda sin añadir sistemas extra en el MVP.

## Decisión
**PostgreSQL 17** con extensiones `postgis`, `citext`, `unaccent`, `pg_trgm`. Búsqueda full-text nativa (`tsvector` + configuración `es_unaccent`) en lugar de un motor de búsqueda externo.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| MySQL/MariaDB | Soporte espacial inferior a PostGIS; sin `tsvector` ni índices parciales tan flexibles |
| Elasticsearch/Meilisearch para búsqueda | Otro sistema que operar y sincronizar; innecesario para miles de registros. Se reevalúa si la búsqueda lo exige |
| MongoDB | El dominio es relacional y requiere integridad referencial |

## Consecuencias
- ✔ Un solo motor para relacional, geográfico, JSON y búsqueda.
- ✔ Constraints, índices parciales, `jsonb`, réplicas de lectura nativas.
- ✖ Los tests deben correr contra PostgreSQL real (no SQLite) → servicio PostGIS en CI.
