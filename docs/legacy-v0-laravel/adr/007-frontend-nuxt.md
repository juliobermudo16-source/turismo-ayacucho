# ADR-007: Frontend con Nuxt 3 (Vue 3 + TypeScript)

- **Estado:** Propuesto — **requiere confirmación del equipo**
- **Fecha:** 2026-10-08

## Contexto
Hay dos experiencias: un **portal público** que necesita SEO (SSR) y un **panel administrativo** interactivo. El Prompt Maestro permite React o Vue y exige API REST.

## Decisión
Una sola aplicación **Nuxt 3** con TypeScript estricto:
- Portal público con SSR (y cache en el borde) → SEO, Open Graph, rendimiento.
- Panel `/admin/**` en modo SPA (`routeRules: { '/admin/**': { ssr: false } }`).
- Consume exclusivamente `/api/v1` → la misma API servirá a una app móvil o al asistente IA.
- Pinia, Tailwind CSS, VeeValidate + Zod, MapLibre GL, `@vite-pwa/nuxt` en Fase 3.
- Tipos generados desde el OpenAPI del backend.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| Laravel + Inertia + Vue | Muy productivo, pero acopla frontend y backend y no deja una API pública limpia para móvil/IA |
| Next.js (React) | Equivalente técnico. Elegimos Vue por curva de aprendizaje más suave para equipos institucionales; si el equipo domina React, cambiar a Next no altera el resto de la arquitectura |
| Dos apps (portal + admin) | Duplica tooling y despliegues sin beneficio en esta etapa |

## Consecuencias
- ✔ SEO resuelto, un solo proyecto frontend, API-first real.
- ✖ Un proceso Node adicional en producción (contenedor `web`).
