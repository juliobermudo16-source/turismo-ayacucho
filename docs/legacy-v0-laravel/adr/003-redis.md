# ADR-003: Redis para cache, sesiones, colas y locks — dos instancias

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
El backend debe ser stateless para escalar horizontalmente. Necesita cache, sesiones compartidas, colas, rate limiting y locks distribuidos.

## Problema
Cache y datos operativos (sesiones, colas) tienen requisitos opuestos de expulsión de memoria: el cache *debe* poder perder claves; las colas y sesiones *no*.

## Decisión
Redis 7 en **dos instancias**:
- `redis-cache`: `maxmemory-policy allkeys-lru`, sin persistencia.
- `redis-store`: `maxmemory-policy noeviction`, AOF `everysec` — sesiones, colas (Horizon), locks, rate limiting.

Invalidación de cache por **claves versionadas** (`INCR cachever:{agregado}`) en lugar de borrado por patrón o tags.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| Una sola instancia Redis | O se pierden jobs/sesiones bajo presión de memoria, o fallan escrituras cuando el cache se llena |
| Colas en base de datos | Más carga en PostgreSQL y sin Horizon |
| Memcached para cache | Otro tecnología; Redis ya está y cubre el caso |

## Consecuencias
- ✔ Comportamiento predecible bajo presión de memoria.
- ✔ Horizon para visibilidad de colas.
- ✖ Un contenedor más que operar (coste mínimo).
- Alerta crítica si `redis-store` supera el 85 % de memoria.
