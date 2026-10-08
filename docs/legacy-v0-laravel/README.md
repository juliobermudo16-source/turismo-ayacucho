# Plataforma Integral de Gestión Turística

Plataforma web para una Dirección de Turismo: inventario de atractivos, prestadores y empresas turísticas, eventos, gestión documental, mapa GIS, portal público para turistas, reportes y auditoría. Más adelante: inspecciones, reclamos, encuestas, estadísticas, planificador y asistente con IA.

> **Estado:** fase de diseño. La documentación de arquitectura está **pendiente de aprobación** antes de iniciar el Sprint 0.

## Stack

Laravel 12 (PHP 8.4) · Nuxt 3 (Vue 3 + TypeScript) · PostgreSQL 17 + PostGIS · Redis 7 · Nginx · Docker · S3/MinIO · Cloudflare · GitHub Actions

## Documentación

| Documento | Contenido |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitectura general, componentes, módulos, infraestructura, carpetas, estrategia Redis |
| [docs/DATABASE.md](docs/DATABASE.md) | Modelo de datos inicial y diagrama ER |
| [docs/SECURITY.md](docs/SECURITY.md) | Roles, permisos, flujo de autenticación, controles de seguridad |
| [docs/API.md](docs/API.md) | Convenciones de la API REST v1 y endpoints MVP |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Docker, CI/CD, flujo de despliegue y rollback, CDN |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Backups, monitoreo, logs, health checks |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Roadmap MVP → Fase 2 → Fase 3 y plan de desarrollo SSD |
| [docs/ISSUES.md](docs/ISSUES.md) | Lista inicial de issues por sprint |
| [docs/adr/](docs/adr/) | Architecture Decision Records 001–012 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Estrategia Git/GitHub, commits, PRs |

## Inicio rápido (disponible desde el Sprint 0)

```bash
cp .env.example .env
make up        # levanta todos los servicios con Docker
make migrate   # migraciones + seeders
make test
```

Requisitos: Docker Desktop (en Windows, con WSL2), Git, Make.

## Licencia

A definir por la institución.
