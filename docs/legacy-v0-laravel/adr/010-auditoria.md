# ADR-010: Auditoría en tabla append-only

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Una entidad pública debe poder demostrar quién cambió qué y cuándo (aprobaciones de prestadores, publicaciones, cambios de permisos). Los usuarios normales no deben poder alterar ese registro.

## Decisión
- Tabla `audit_logs` propia (ver DATABASE.md) escrita por un trait `Auditable` en los modelos y por listeners de eventos de seguridad (login, cambios de permisos, exportaciones).
- Solo se guardan los campos modificados; campos sensibles excluidos.
- **Inmutabilidad en dos capas:** trigger que rechaza `UPDATE`/`DELETE` y rol de BD de la aplicación con solo `INSERT, SELECT` sobre la tabla.
- Escritura síncrona dentro de la transacción del cambio (no se pierde un registro si el cambio se confirma).
- Particionado mensual al crecer; archivado de particiones antiguas a almacenamiento frío según la política de retención que defina la institución.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| `spatie/laravel-activitylog` / `owen-it/laravel-auditing` | Buenas librerías, pero no garantizan inmutabilidad a nivel BD y su esquema no coincide con el requerido (IP, módulo, request_id). Podemos inspirarnos en ellas |
| Solo logs de aplicación | Fáciles de perder o alterar y difíciles de consultar |

## Consecuencias
- ✔ Trazabilidad consultable y difícil de manipular.
- ✖ Las actualizaciones masivas por query builder no disparan el trait → deben auditarse explícitamente (regla en revisión de código).
