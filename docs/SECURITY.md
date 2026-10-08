# Seguridad

## Roles y permisos (RBAC)

El código y la BD verifican **permisos**, no nombres de rol. La matriz vigente se ve en `/admin/usuarios`.

| Permiso | SUPER_ADMIN | DIRECTOR | TECNICO | INSPECTOR | EDITOR | PRESTADOR |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| dashboard.view | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| users.view / users.manage | ✔/✔ | ✔/— | | | | |
| attractions.view / create / update | ✔ | ✔ / — / ✔ | ✔ | ✔ / — / — | ✔ | |
| attractions.publish | ✔ | ✔ | ✔ | | | |
| attractions.delete | ✔ | ✔ | | | | |
| providers.view / create / update | ✔ | ✔ / — / — | ✔ | ✔ / — / — | | propio (RLS) |
| providers.approve / delete | ✔ | ✔ / ✔ | ✔ / — | | | |
| events.view / create / update / delete | ✔ | ✔ / — / ✔ / ✔ | ✔ / ✔ / ✔ / — | | ✔ / ✔ / ✔ / — | |
| media.manage, catalogs.manage | ✔ | | ✔ | | media | |
| statistics.manage | ✔ | ✔ | ✔ | | | |
| audit.view | ✔ | ✔ | | | | |
| reports.view / export | ✔ | ✔ | ✔ | | | |

TURISTA no tiene permisos internos (el rol por defecto de toda cuenta nueva).

## Autenticación

```text
Navegador ──POST /admin/login (Server Action)──▶ Next.js ──signInWithPassword──▶ Supabase Auth
   ◀── Set-Cookie sb-…-auth-token (HttpOnly · Secure · SameSite=Lax) ──
Cada request a /admin/* → proxy.ts → auth.getClaims() (valida JWT) → refresca cookies si expiran
Server Components/Actions → getCurrentUser() → perfil + permisos → requirePermission()
Consultas → Supabase con el JWT del usuario → RLS
```

- Mensaje de error genérico (no revela si el correo existe). Redirección post-login solo a rutas `/admin*` (evita open redirect).
- Supabase Auth aplica rate limiting propio a los intentos de login. En Cloudflare se agrega una regla de rate limiting sobre `/admin/login`.
- **2FA:** Supabase Auth soporta MFA TOTP. Queda como mejora siguiente (spec 002), obligatoria para SUPER_ADMIN y DIRECTOR.

## Controles implementados

| Amenaza | Control |
|---|---|
| Acceso no autorizado | RLS en las 10 tablas, triggers de permisos, `requirePermission()` en cada Server Action/página |
| Escalamiento de privilegios | Solo `users.manage` cambia roles; nadie cambia su propio rol (UI + trigger) |
| SQL injection | Cliente Supabase (PostgREST) con parámetros; sin SQL dinámico en la app; filtros `ilike` sanitizados |
| XSS | React escapa por defecto; sin `dangerouslySetInnerHTML` salvo JSON-LD (con `<` escapado); CSP restrictiva |
| CSRF | Server Actions de Next.js verifican origen; cookies SameSite=Lax |
| Clickjacking | `X-Frame-Options: DENY` y `frame-ancestors 'none'` |
| Validación de entradas | Zod en servidor + CHECK constraints en BD |
| Subida de archivos | MIME permitido, 4 MB máx. (5 MB en bucket), nombre aleatorio, solo `media.manage` |
| Inyección CSV | Valores que empiezan con `= + - @` se prefijan con `'` |
| Fuga de secretos | `.env*` en `.gitignore`; gitleaks en CI; la app no usa la service role key |
| Cache de datos privados | `/admin/*` con `Cache-Control: private, no-store`; `@supabase/ssr` envía cabeceras no-cache al refrescar cookies; bypass en Cloudflare |
| Manipulación de auditoría | `audit_logs` de solo inserción (trigger + revoke) |
| Transporte | HTTPS extremo a extremo: Cloudflare Full (strict) + HSTS |

Cabeceras: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. Además se quita la cabecera `X-Powered-By` (`poweredByHeader: false`).

**Concesión documentada:** la CSP permite `'unsafe-inline'` en scripts porque la hidratación de Next.js sin nonces lo requiere. Usar nonces obligaría a renderizar dinámicamente todas las páginas y se perdería el cache en CDN.

## Claves y variables

| Variable | Dónde | ¿Pública? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel (3 entornos), GitHub Variables | Sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel, GitHub Variables | Sí: solo permite lo que RLS autoriza |
| `NEXT_PUBLIC_SITE_URL` | Vercel | Sí |
| `SUPABASE_DB_URL` | GitHub **Secrets** (solo backup) | **No** |
| Service role key | No se usa | **No**: nunca en el frontend ni en el repositorio |

## Avisos conocidos

- Supabase Security Advisor marca `has_permission()` como ejecutable por `anon`/`authenticated`. Es intencional: las políticas RLS la necesitan, y solo responde si el **propio** usuario tiene un permiso.
- El plan Hobby de Vercel es para uso no comercial; un despliegue institucional real requiere el plan Pro.
