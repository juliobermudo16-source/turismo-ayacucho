# Despliegue — Docker, CI/CD y CDN

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 10 (flujo de despliegue), 12 (estrategia Docker) y 14 (estrategia CDN).

## 1. Entornos

| Entorno | Rama | Dónde | Datos |
|---|---|---|---|
| Local | cualquiera | Docker Compose en el equipo del desarrollador | seeders + factories |
| Staging | `develop` | VPS pequeño (o el mismo host, otro stack) | copia anonimizada o seeders |
| Producción | `main` (tags `vX.Y.Z`) | VPS de producción | reales |

## 2. Estrategia Docker

### Imágenes propias (multi-stage)

| Imagen | Base | Contenido |
|---|---|---|
| `turismo-api` | `php:8.4-fpm-alpine` | código Laravel, extensiones `pdo_pgsql`, `redis`, `gd`/`imagick`, `intl`, `zip`, `opcache`; `composer install --no-dev`; usuario no root |
| `turismo-web` | `node:24-alpine` | build de Nuxt (`.output`); en runtime solo `node .output/server/index.mjs` |
| `turismo-nginx` | `nginx:1.27-alpine` | configuración + assets públicos de Laravel |

La **misma** imagen `turismo-api` se usa para los servicios `app`, `queue` (`php artisan horizon`) y `scheduler` (`php artisan schedule:work`), cambiando solo el comando. Se construye una vez por commit y se promueve entre entornos (build once, deploy many).

### Servicios por archivo

| Servicio | `docker-compose.yml` (base) | `.dev.yml` | `.prod.yml` |
|---|---|---|---|
| nginx | ✔ | puerto 8080 | puertos 80/443, solo IPs de Cloudflare |
| app | ✔ | bind mount del código, Xdebug | imagen GHCR, límites CPU/RAM |
| web | ✔ | `nuxt dev` con HMR | imagen GHCR |
| queue | ✔ | | réplicas configurables |
| scheduler | ✔ | | |
| postgres | ✔ (`postgis/postgis:17-3.5`) | puerto expuesto | volumen persistente, sin puerto público, `shared_buffers` ajustado |
| redis-cache / redis-store | ✔ | | contraseña, `maxmemory` |
| minio | — | ✔ (S3 local) | — (Object Storage gestionado) |
| mailpit | — | ✔ (captura correos) | — |

Reglas:
- Todos los servicios tienen `healthcheck`; `depends_on: condition: service_healthy`.
- Red interna única; solo `nginx` publica puertos.
- Volúmenes nombrados solo para `postgres` y `redis-store`. La app no tiene volúmenes de datos (stateless).
- Variables desde `.env` (no versionado); nunca `ARG` con secretos en el Dockerfile.

## 3. Pipeline CI/CD (GitHub Actions)

```mermaid
flowchart LR
    subgraph CI["ci.yml — en todo push y PR"]
        L[Lint<br/>Pint · ESLint · vue-tsc] --> SA[Análisis estático<br/>Larastan · arch tests]
        SA --> T[Tests<br/>Pest + servicio PostGIS/Redis<br/>Vitest]
        T --> SEC[Seguridad<br/>composer/npm audit<br/>gitleaks]
    end
    subgraph Build["build — develop / main / tags"]
        B[docker buildx<br/>api · web · nginx] --> SC[Trivy scan] --> P[push GHCR<br/>tag = sha]
    end
    subgraph CD["deploy"]
        STG[staging<br/>auto desde develop] --> E2E[E2E Playwright<br/>sobre staging]
        PROD[producción<br/>tag vX.Y.Z + aprobación manual]
    end
    SEC --> B
    P --> STG
    P --> PROD
```

Protecciones de rama: `main` y `develop` requieren PR, CI en verde y 1 revisión. Producción usa un *GitHub Environment* con aprobación manual.

### Despliegue a producción (detalle)

```mermaid
flowchart TB
    A[Tag v1.4.0 en main] --> B[CI + build de imágenes sha-abc123]
    B --> C{Aprobación manual}
    C --> D[SSH al servidor: deploy.sh v1.4.0]
    D --> E[docker compose pull]
    E --> F[backup rápido de BD<br/>pg_dump pre-deploy]
    F --> G[php artisan migrate --force<br/>migraciones expand-only]
    G --> H[docker compose up -d<br/>app web queue scheduler]
    H --> I[horizon:terminate<br/>workers toman código nuevo]
    I --> J{GET /health/ready<br/>5 intentos}
    J -- OK --> K[smoke tests + notificar]
    J -- falla --> R[rollback.sh: imagen anterior<br/>+ alerta]
```

**Migraciones seguras (expand/contract):** una migración nunca rompe la versión anterior del código. Renombrar una columna = agregar nueva → desplegar código que escribe en ambas → migrar datos → desplegar código que lee la nueva → eliminar la vieja en un release posterior. Así el rollback de imagen siempre es posible sin revertir la BD.

**Rollback:** `rollback.sh` vuelve a la etiqueta de imagen anterior (guardada en `/opt/turismo/.previous`). Si una migración fue destructiva (no debería), se restaura desde el backup pre-deploy.

## 4. Estrategia CDN (Cloudflare)

### Dominios

| Host | Origen | Cache |
|---|---|---|
| `turismo.<dominio>` | Nginx | HTML del portal: cache corto en el borde (`s-maxage=60, stale-while-revalidate=300`); `/admin`, `/api`, `/auth`: **bypass** |
| `turismo.<dominio>/_nuxt/*` | Nginx | `Cache-Control: public, max-age=31536000, immutable` (nombres con hash) |
| `media.<dominio>` | bucket de Object Storage (público, solo lectura) | `max-age=31536000, immutable` |

### Reglas

1. **URLs versionadas:** los assets de Vite/Nuxt llevan hash; los archivos de media usan nombre único por conversión (`{uuid}/card-800.webp`). Nunca se sobrescribe un archivo publicado: si cambia la foto, cambia la URL. Así no hace falta purgar.
2. **Imágenes optimizadas antes de llegar al CDN:** job en cola genera WebP en 3 tamaños; el frontend usa `srcset` y `loading="lazy"`.
3. **Documentos privados** (licencias, actas) en bucket **privado**, servidos por URL firmada de corta duración generada por Laravel tras verificar la Policy. Nunca pasan por cache público.
4. **API pública GET** (`/api/v1/public/*`): cache en el borde de 60 s con `Cache-Control` explícito desde Laravel; el resto de la API, `no-store`.
5. **Seguridad en el borde:** WAF con reglas administradas, rate limiting en `/auth/*`, el origen solo acepta tráfico de rangos IP de Cloudflare.
6. **Purga:** solo para HTML del portal tras publicar contenido urgente (vía API de Cloudflare desde un listener en cola). Media y assets nunca se purgan.

## 5. Configuración de un servidor nuevo (resumen)

1. Ubuntu LTS, usuario no root con sudo, SSH solo con llave, firewall (22 restringido, 80/443 desde Cloudflare).
2. Docker Engine + plugin Compose.
3. `/opt/turismo/` con `docker-compose.yml`, `docker-compose.prod.yml`, `.env` (permisos 600).
4. Login en GHCR con token de solo lectura.
5. `deploy.sh <tag>`.

Los pasos detallados y los scripts se versionan en `infra/scripts/` durante el Sprint 0.
