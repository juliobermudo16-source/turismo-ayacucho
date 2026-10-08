# ADR-001: Next.js como frontend y backend

- **Estado:** Aceptado · 2026-10-08

## Contexto
Hace falta un portal público con SEO, un panel administrativo y una API, desplegables en Vercel, por una sola persona y en un plazo de un día.

## Decisión
Next.js 16 (App Router) con React 19 y TypeScript:
- Portal con páginas estáticas/ISR para SEO y cache en CDN.
- Panel con Server Components y **Server Actions** (sin API intermedia para formularios).
- **Route Handlers** para la API pública versionada (`/api/v1`).
- `cacheComponents` desactivado: se usa el modelo de cache clásico (ISR + `revalidatePath`), más simple y predecible.

## Alternativas
| Opción | Motivo de descarte |
|---|---|
| React SPA + backend separado | Sin SSR/SEO nativo; dos despliegues |
| Laravel (propuesta v0) | Requiere servidor PHP persistente; no encaja en Vercel |
| Nuxt / SvelteKit | Válidos, pero el requerimiento prefiere Next.js/React |

## Consecuencias
- Un solo proyecto, un solo despliegue y tipado de extremo a extremo.
- La lógica de servidor corre en funciones serverless (límites de duración). Los procesos largos irán a Railway (ADR-005).
