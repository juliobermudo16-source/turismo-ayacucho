# ADR-006: Autorización y auditoría en la base de datos

- **Estado:** Aceptado · 2026-10-08

## Contexto
Con Supabase, la clave publicable es pública y cualquiera puede llamar a la API REST directamente. Una autorización que solo vive en la interfaz o en Next.js sería evitable. El requerimiento dice “nunca confiar solamente en la interfaz”.

## Decisión
- RBAC en tablas (`roles`, `permissions`, `role_permissions`, `profiles.role_code`).
- Función `has_permission(p)` (security definer) usada por **todas** las políticas RLS.
- Reglas de negocio sensibles en **triggers**: publicar, transiciones de prestadores, eliminación lógica, cambio de roles.
- Auditoría con trigger genérico `audit_trigger` (solo guarda campos cambiados, usuario, IP y user agent reenviados por el servidor) en una tabla de solo inserción.
- Next.js repite las comprobaciones (`requirePermission`) para dar mejores mensajes y no hacer viajes inútiles.

## Alternativas
| Opción | Motivo de descarte |
|---|---|
| Autorización solo en Next.js con service role key | Un solo error expondría todo; la clave privilegiada viviría en el servidor web |
| Roles en el JWT (custom claims) | Requiere refrescar la sesión al cambiar el rol; menos inmediato |

## Consecuencias
- Defensa en profundidad, verificada con 15 pruebas SQL (`supabase/tests/autorizacion.sql`).
- Un backend futuro (Railway) hereda las mismas reglas.
- La lógica queda repartida entre SQL y TypeScript (`domain.ts` replica la máquina de estados). Se mantienen sincronizadas con pruebas.
