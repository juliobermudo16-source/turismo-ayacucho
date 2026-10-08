# ADR-009: RBAC con spatie/laravel-permission y Policies

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Siete roles iniciales con permisos que la Dirección querrá ajustar sin desplegar código. Algunos accesos dependen de propiedad (el prestador solo ve lo suyo).

## Decisión
- `spatie/laravel-permission` con permisos `recurso.acción`.
- **El código comprueba permisos, nunca nombres de rol.**
- Policies por modelo combinan permiso + propiedad.
- Acciones de flujo (`publish`, `approve`) separadas de `update`.
- `Gate::before` concede todo a SUPER_ADMIN salvo acciones vetadas para todos.
- Cache de permisos en Redis, reiniciada al cambiar asignaciones.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| Roles fijos en código (`if role == 'DIRECTOR'`) | Cada ajuste requiere deploy |
| ABAC completo (motor de políticas) | Complejidad innecesaria; las Policies cubren las reglas de propiedad |

## Consecuencias
- ✔ Roles reconfigurables desde el panel; autorización testeable por matriz.
- ✖ Hay que mantener el seeder de permisos sincronizado con el código (test que verifica que todo permiso usado existe).
