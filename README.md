# Turismo Ayacucho — Plataforma Web Turística

Plataforma para una Dirección de Turismo: portal público (atractivos, prestadores, eventos, mapa, planificador) y panel administrativo con RBAC y auditoría.

**Producción:** https://juliosis.lat

## Arquitectura

```text
Namecheap (dominio) → Cloudflare (DNS · CDN · SSL · WAF · Bots) → Vercel (Next.js) → Supabase (PostgreSQL+PostGIS · Auth · Storage)
                                                                        ↑
                                                                  GitHub (código · CI/CD)
```

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL 17, PostGIS, Auth, Storage, RLS) · Leaflet + OpenStreetMap · Zod · Vitest · GitHub Actions · Vercel · Cloudflare

## Metodología

**Spec-Driven Development (SDD)**, nivel *spec-anchored*. Ver [`specs/`](specs/):
[constitución](specs/constitution.md) · [spec 001](specs/001-mvp-plataforma-turistica/spec.md) · [plan](specs/001-mvp-plataforma-turistica/plan.md) · [tareas](specs/001-mvp-plataforma-turistica/tasks.md)

## Desarrollo local

Requisitos: Node.js 24+.

```bash
npm install
cp .env.example .env.local   # completar con la URL y la clave publicable de Supabase
npm run dev                  # http://localhost:3000
npm test                     # pruebas unitarias (Vitest)
npm run test:e2e             # pruebas E2E (Playwright, Chrome instalado) contra https://juliosis.lat
npm run test:carga           # prueba de carga (k6)
npm run lint && npm run typecheck && npm run build
```

Las pruebas E2E recorren el portal en escritorio y móvil: navegación, destinos sin imágenes repetidas, ficha, calendario con Google Calendar e `.ics`, rutas, gastronomía, directorio, reserva de demostración y controles de seguridad del panel. Para probar en local: `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`.

Base de datos: aplicar `supabase/migrations/*.sql` en orden y luego `supabase/seed.sql`.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitectura, módulos, evolución futura |
| [docs/DATABASE.md](docs/DATABASE.md) | Modelo de datos, ER, RLS, PostGIS |
| [docs/SECURITY.md](docs/SECURITY.md) | Roles, permisos, autenticación, controles |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub → Vercel → Cloudflare, entornos, backups |
| [docs/adr/](docs/adr/) | Decisiones de arquitectura |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Ramas, commits, PRs |
| [CHANGELOG.md](CHANGELOG.md) | Historial de versiones |

> Los prestadores, eventos y estadísticas marcados “(demo)” son ficticios. Los atractivos son lugares reales con coordenadas aproximadas.

>soy manu