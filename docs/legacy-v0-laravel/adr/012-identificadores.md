# ADR-012: Estrategia de identificadores

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Los IDs autoincrementales en URLs de la API permiten enumerar recursos y revelan volúmenes. Los UUID v4 aleatorios fragmentan los índices B-tree.

## Decisión
- **UUIDv7** (ordenado por tiempo) como PK de entidades de dominio expuestas por la API: `users`, `attractions`, `providers`, `businesses`, `events`, `documents`, `report_exports`… (trait `HasUuids` de Laravel genera v7).
- **bigint identity** para catálogos (`categories`, `districts`, `amenities`), pivots y `audit_logs`.
- URLs públicas del portal usan **slug**, no ID.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| bigint en todo + `public_id` | Dos identificadores por fila que mantener |
| UUIDv4 | Inserciones dispersas en el índice |
| ULID | Equivalente a UUIDv7; v7 es estándar (RFC 9562) y tipo nativo `uuid` en PostgreSQL |

## Consecuencias
- ✔ IDs no enumerables, inserción ordenada, fusión de datos entre entornos sin colisiones.
- ✖ 16 bytes por clave frente a 8; irrelevante a esta escala.
