# ADR-008: Autenticación con Sanctum (cookie SPA) + Fortify + 2FA

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Usuarios institucionales con acceso a datos sensibles, prestadores externos y, en Fase 2, turistas. Se exige 2FA, sesiones seguras y protección CSRF/XSS.

## Decisión
- **Laravel Sanctum en modo SPA**: sesión en cookie `HttpOnly; Secure; SameSite=Lax`, sesiones almacenadas en `redis-store`.
- Frontend y API en el **mismo dominio** (Nginx enruta por ruta) → sin CORS.
- **Laravel Fortify** (headless) para login, registro de prestadores, reset, verificación de email y **2FA TOTP** con códigos de recuperación.
- 2FA obligatorio para SUPER_ADMIN, DIRECTOR, TECNICO, INSPECTOR.
- Argon2id; `Password::uncompromised()`.
- Tokens personales de Sanctum reservados para integraciones máquina a máquina futuras.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| JWT en `localStorage` | Robable por XSS; revocación compleja |
| Laravel Passport (OAuth2) | Innecesario mientras no seamos proveedor OAuth para terceros |
| Keycloak / SSO externo | Valioso si la institución ya lo tiene; se puede integrar luego vía Socialite |

## Consecuencias
- ✔ Revocación inmediata de sesiones, protección CSRF estándar.
- ✖ Requiere mismo dominio raíz para frontend y API (aceptado por diseño).
