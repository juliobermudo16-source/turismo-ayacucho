# ADR-005: Docker y Docker Compose

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Varios servicios (PHP, Node, Nginx, PostgreSQL, Redis, MinIO). Los desarrolladores usan Windows y Linux. Se necesita paridad entre entornos.

## Decisión
- Imágenes multi-stage propias (`turismo-api`, `turismo-web`, `turismo-nginx`), usuario no root, publicadas en GHCR por SHA de commit.
- `docker-compose.yml` (base) + `docker-compose.dev.yml` + `docker-compose.prod.yml`.
- La misma imagen API sirve para `app`, `queue` y `scheduler`.
- Build once, deploy many: la imagen probada en staging es la que llega a producción.

## Alternativas
| Alternativa | Por qué no (por ahora) |
|---|---|
| Kubernetes | Sobredimensionado para 1–3 servidores. Las imágenes y health checks ya quedan listos para migrar si llega a hacer falta |
| Instalación directa en el servidor | Sin paridad, despliegues manuales frágiles |
| Laravel Sail | Útil en dev pero no cubre producción; preferimos un único set de Dockerfiles |

## Consecuencias
- ✔ `make up` levanta todo en cualquier equipo; rollback = cambiar etiqueta de imagen.
- ✖ En Windows, rendimiento de bind mounts: se recomienda trabajar dentro de WSL2.
