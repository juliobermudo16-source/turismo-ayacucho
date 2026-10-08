# Seguridad — Roles, permisos y autenticación

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 8 (roles y permisos) y 9 (flujo de autenticación), más la línea base de seguridad.

## 1. Modelo de autorización (RBAC)

- Paquete: `spatie/laravel-permission`. **El código verifica permisos, nunca roles** (`$user->can('providers.approve')`), así los roles se pueden reconfigurar sin tocar código.
- Cada endpoint pasa por una **Policy**; las Policies combinan permiso + regla de propiedad (un PRESTADOR solo ve *su* ficha).
- `SUPER_ADMIN` pasa todas las comprobaciones vía `Gate::before`, **excepto** las acciones que nadie debe poder hacer (editar `audit_logs`).
- Cambios de roles/permisos se auditan (`PERMISSION_CHANGE`).

### Roles

| Rol | Descripción | 2FA |
|---|---|---|
| `SUPER_ADMIN` | Administración técnica total, gestión de usuarios y roles | Obligatorio |
| `DIRECTOR` | Visión global, aprobaciones, reportes | Obligatorio |
| `TECNICO` | Gestión de atractivos, prestadores, eventos y documentos | Obligatorio |
| `INSPECTOR` | Inspecciones (Fase 2); lectura de prestadores | Obligatorio |
| `EDITOR` | Contenido del portal: atractivos, eventos, multimedia (sin publicar) | Recomendado |
| `PRESTADOR` | Gestiona su propia ficha, documentos y solicitudes | Opcional |
| `TURISTA` | Cuenta pública: favoritos, opiniones, itinerarios (Fase 2) | Opcional |

> En el MVP el turista navega **anónimo**; el rol `TURISTA` se activa con opiniones y planificador (Fase 2).

### Catálogo de permisos (MVP)

Formato `recurso.acción`. Las acciones de flujo (`publish`, `approve`) van separadas de `update` para respetar el principio de "cuatro ojos": quien redacta no necesariamente publica.

| Permiso | SUPER_ADMIN | DIRECTOR | TECNICO | INSPECTOR | EDITOR | PRESTADOR |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `users.view` / `users.manage` | ✔ / ✔ | ✔ / — | — | — | — | — |
| `roles.manage` | ✔ | — | — | — | — | — |
| `attractions.view` | ✔ | ✔ | ✔ | ✔ | ✔ | — |
| `attractions.create` / `update` | ✔ | — | ✔ | — | ✔ | — |
| `attractions.publish` | ✔ | ✔ | ✔ | — | — | — |
| `attractions.delete` | ✔ | ✔ | — | — | — | — |
| `providers.view` | ✔ | ✔ | ✔ | ✔ | — | propio |
| `providers.create` / `update` | ✔ | — | ✔ | — | — | propio* |
| `providers.approve` (evaluar, observar, aprobar, suspender) | ✔ | ✔ | ✔ | — | — | — |
| `providers.delete` | ✔ | ✔ | — | — | — | — |
| `businesses.view` / `manage` | ✔ | ✔ / — | ✔ / ✔ | ✔ / — | — | propio |
| `events.view` | ✔ | ✔ | ✔ | — | ✔ | — |
| `events.create` / `update` | ✔ | — | ✔ | — | ✔ | — |
| `events.publish` | ✔ | ✔ | ✔ | — | — | — |
| `events.delete` | ✔ | ✔ | — | — | — | — |
| `media.manage` | ✔ | — | ✔ | — | ✔ | propio |
| `documents.view` | ✔ | ✔ | ✔ | ✔ | — | propio |
| `documents.manage` | ✔ | — | ✔ | — | — | propio* |
| `catalogs.manage` | ✔ | — | ✔ | — | — | — |
| `audit.view` | ✔ | ✔ | — | — | — | — |
| `reports.view` / `reports.export` | ✔ | ✔ / ✔ | ✔ / ✔ | — | — | — |
| `dashboard.global` | ✔ | ✔ | ✔ | — | — | — |

\* El prestador edita su ficha y sube documentos, pero cualquier cambio en datos regulados (RUC, categoría, ubicación) devuelve el estado a `EN_EVALUACION`.

Fase 2 añadirá: `inspections.*`, `complaints.*`, `surveys.*`, `reviews.moderate`, `statistics.*`.

## 2. Flujo de autenticación

**Mecanismo:** Laravel Sanctum en modo **SPA con cookie de sesión** (ADR-008), no tokens Bearer en `localStorage` (vulnerables a XSS). Frontend y API comparten dominio, así que basta `SameSite=Lax`. Fortify aporta login, reset de contraseña, verificación de email y 2FA TOTP.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant N as Nuxt (navegador)
    participant L as Laravel
    participant R as Redis store
    participant DB as PostgreSQL

    N->>L: GET /sanctum/csrf-cookie
    L-->>N: Set-Cookie XSRF-TOKEN
    U->>N: email + contraseña
    N->>L: POST /auth/login (X-XSRF-TOKEN)
    L->>R: rate limit login:{email}|{ip} (5/min)
    L->>DB: buscar usuario, verificar hash Argon2id
    alt credenciales inválidas
        L->>DB: audit LOGIN_FAILED
        L-->>N: 422 mensaje genérico
    else usuario con 2FA activo
        L->>R: guardar login.id pendiente en sesión
        L-->>N: 200 {two_factor: true}
        U->>N: código TOTP o código de recuperación
        N->>L: POST /auth/two-factor-challenge
        L->>L: verificar TOTP (ventana ±1, código no reutilizable)
    end
    L->>R: regenerar ID de sesión
    L->>DB: last_login_at, audit LOGIN
    L-->>N: 200 + Set-Cookie session (HttpOnly, Secure, SameSite=Lax)
    N->>L: GET /api/v1/me
    L-->>N: usuario + roles + permisos efectivos
    Note over N: la UI oculta acciones sin permiso;<br/>la API vuelve a verificar siempre
```

Reglas complementarias:

- **Primer ingreso** de roles con 2FA obligatorio: tras el login se fuerza el enrolamiento antes de acceder al panel (middleware `EnsureTwoFactorEnrolled`).
- **Recuperación de contraseña:** respuesta idéntica exista o no el correo (evita enumeración); token de un solo uso, 60 min.
- **Sesión:** expiración por inactividad 120 min (30 min para SUPER_ADMIN); logout invalida la sesión en Redis. Pantalla "sesiones activas" con cierre remoto.
- **Bloqueo:** tras 10 intentos fallidos en 15 min se bloquea la cuenta temporalmente y se notifica al usuario.
- **SSR:** cuando Nuxt renderiza páginas del panel en servidor, reenvía la cookie del usuario a Laravel por red interna; nunca usa una credencial de servicio con privilegios.
- **Contraseñas:** Argon2id; mínimo 12 caracteres; comprobación contra filtraciones conocidas (`Password::uncompromised()`).

## 3. Línea base de seguridad

| Control | Implementación |
|---|---|
| HTTPS | Cloudflare (modo Full Strict) + certificado de origen; HSTS 1 año |
| CSRF | Sanctum `XSRF-TOKEN` en toda mutación |
| XSS | Vue escapa por defecto; prohibido `v-html` sin sanitizar (regla ESLint); contenido enriquecido sanitizado en backend con HTML Purifier |
| SQL injection | Eloquent / query builder con bindings; prohibido `DB::raw` con interpolación (revisión en PR + PHPStan) |
| CSP | `default-src 'self'`; `img-src 'self' media.dominio data:`; teselas del mapa en lista blanca; nonces para scripts inline de Nuxt |
| Cabeceras | `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY` |
| Rate limiting | Ver ARCHITECTURE §13 |
| Subida de archivos | Validación de MIME real (no extensión), tamaño máx. por tipo, nombres aleatorios, nunca ejecutables; bucket sin listado público; documentos privados solo por URL firmada de 5 min |
| Mass assignment | `$fillable` explícito; los Form Requests devuelven solo `validated()` |
| IDs | UUIDv7 en la API (no enumerables) + Policy en cada acceso |
| Datos sensibles en logs | Se enmascaran `password`, `token`, `two_factor_*`, documentos de identidad |
| Dependencias | `composer audit`, `npm audit`, Dependabot semanal |
| Secretos | Nunca en Git; `gitleaks` en CI; en producción, secretos en variables del servidor/GitHub Environments; rotación anual o ante incidente |
| Base de datos | Usuario de app sin privilegios DDL en producción; migraciones con usuario separado |
| Contenedores | Imágenes oficiales mínimas, usuario no root, escaneo con Trivy |

## 4. Variables sensibles

Nunca en el repositorio: `APP_KEY`, `DB_PASSWORD`, `REDIS_PASSWORD`, `AWS_SECRET_ACCESS_KEY`, `MAIL_PASSWORD`, `SENTRY_DSN`, claves de APIs externas. `.env.example` contiene solo nombres y valores de ejemplo inofensivos.

## 5. Reporte de vulnerabilidades

Canal: correo institucional del equipo (a definir). No abrir issues públicos para vulnerabilidades.
