# Tareas — Spec 001

Leyenda: [x] hecho y verificado · [ ] pendiente

## Fase 1 — Análisis
- [x] T01 Analizar requerimiento e inconsistencias (Vercel vs proxy Cloudflare, límites plan Free, flujo de prestadores)
- [x] T02 Definir metodología SDD (constitución, spec, plan, tareas)

## Fase 2 — Arquitectura
- [x] T03 Plan técnico y modelo de datos

## Fase 3 — GitHub
- [x] T04 Repositorio privado, ramas `main` y `develop`
- [x] T05 CI (lint, tipos, tests, audit, build, gitleaks) y plantilla de PR

## Fase 4 — Supabase
- [x] T06 Proyecto `turismo-juliosis` (sa-east-1, plan Free)
- [x] T07 Migración: RBAC, catálogos, atractivos, prestadores, eventos, estadísticas, auditoría, RLS, storage
- [x] T08 Semilla: roles/permisos, categorías, atractivos reales (sin horarios/precios), datos demo etiquetados
- [x] T09 Revisión de Security Advisor y corrección (revocar RPC de funciones trigger)
- [ ] T10 Crear usuario SUPER_ADMIN (lo crea el titular en Supabase Auth) y asignar rol

## Fase 5 — Desarrollo base
- [x] T11 Clientes Supabase servidor/proxy, DAL de autenticación y permisos
- [x] T12 Portal: inicio, atractivos, prestadores, eventos (lista/mapa/filtros/orden)
- [x] T13 Mapa con capas y “¿Qué hay cerca?” (PostGIS) + API `/api/v1/cercanos`
- [x] T14 Planificador de itinerarios
- [x] T15 SEO: metadata, OG, sitemap, robots, JSON-LD; manifest PWA
- [x] T16 Panel: login, dashboard, CRUD atractivos/prestadores/eventos, transiciones, usuarios, auditoría, reportes CSV
- [x] T17 Pruebas unitarias (18) y build de producción

## Fase 6 — Vercel
- [ ] T18 Proyecto Vercel enlazado al repo, variables por entorno, deploy de producción
## Fase 7–8 — Namecheap y Cloudflare
- [x] T19 Nameservers de Namecheap → Cloudflare (titular)
- [ ] T20 DNS hacia Vercel (proxied), SSL Full (strict), Always Use HTTPS, HSTS
- [ ] T21 Cache Rules (estáticos / bypass /admin y /api) y verificación `cf-cache-status`
- [ ] T22 WAF / reglas personalizadas / rate limiting en `/admin/login`, Bot Fight Mode, AI Crawl Control
## Fase 9 — Seguridad
- [ ] T23 Desactivar registro público en Supabase Auth; verificar cabeceras en producción
## Fase 10 — Pruebas
- [x] T24 Pruebas de autorización en BD
- [ ] T25 E2E manual en producción con capturas
## Fase 11 — Documentación
- [x] T26 README, ARCHITECTURE, DATABASE, SECURITY, DEPLOYMENT, CONTRIBUTING, CHANGELOG, ADRs
- [ ] T27 Evidencias e informe final
