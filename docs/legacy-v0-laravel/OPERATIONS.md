# Operaciones — Backups, monitoreo, logs y disponibilidad

> Estado: **Propuesta v0.1 — pendiente de aprobación**
> Cubre los entregables 15 (backups) y 16 (monitoreo), más logs y health checks.

## 1. Estrategia de backups

### Objetivos

| Métrica | Objetivo MVP | Significado |
|---|---|---|
| **RPO** | ≤ 15 min | pérdida máxima de datos aceptable |
| **RTO** | ≤ 4 h | tiempo máximo para volver a operar |

### Qué se respalda y cómo

| Activo | Método | Frecuencia | Retención |
|---|---|---|---|
| PostgreSQL — base completa | `pgBackRest` backup full | semanal (domingo) | 4 semanas |
| PostgreSQL — diferencial | `pgBackRest` diff | diario | 7 días |
| PostgreSQL — WAL continuo | archivado de WAL | continuo | lo necesario para PITR de 7 días |
| PostgreSQL — lógico | `pg_dump -Fc` | mensual + antes de cada deploy | 12 meses (mensual), 5 últimos (pre-deploy) |
| Object Storage (media, documentos) | versionado del bucket + replicación a bucket en **otro proveedor/región** | continuo | versiones previas 90 días |
| Configuración (`.env`, compose) | gestor de secretos / copia cifrada | en cada cambio | historial |
| Redis store | AOF (solo para sobrevivir reinicios) | — | no se respalda: sesiones y colas son reconstruibles |

Principios:
- **3-2-1:** 3 copias, 2 medios distintos, 1 fuera del proveedor principal.
- Backups **cifrados** (pgBackRest `repo-cipher-type=aes-256-cbc`) y con credenciales de **solo escritura** desde el servidor (un atacante en el servidor no puede borrar los backups: bucket con *object lock* / retención).
- Los backups se monitorean: si un backup no termina, alerta.

### Pruebas de restauración

> Un backup que nunca se ha restaurado no es un backup.

- **Mensual, automatizado:** un workflow programado levanta un contenedor PostGIS efímero, restaura el último backup, ejecuta `backup-verify.sh` (conteos por tabla vs. producción del día, `SELECT` de muestra, integridad de FK) y reporta resultado. Falla → alerta.
- **Trimestral, manual:** simulacro completo de recuperación ante desastre (servidor nuevo desde cero) cronometrando el RTO real. Se documenta en `docs/runbooks/`.

## 2. Estrategia de monitoreo (por etapas)

No se instala todo el stack el primer día. Se agrega cuando aporta.

| Etapa | Herramientas | Qué resuelve |
|---|---|---|
| **MVP** | `/health`, monitor de uptime externo (p. ej. UptimeRobot / Better Stack), **Sentry** (o GlitchTip autohospedado), Horizon dashboard, logs JSON en disco con rotación | ¿Está arriba? ¿Qué excepción ocurrió? ¿Se atascan las colas? |
| **Fase 2** | **Prometheus** + exporters (node, postgres, redis, nginx, php-fpm) + **Grafana** + **Loki** (logs centralizados) + Alertmanager | Tendencias, capacidad, correlación de logs entre instancias |
| **Fase 3** | Tracing (OpenTelemetry) si hay servicios extraídos | Latencia entre servicios |

### Métricas clave y alertas

| Métrica | Alerta (warning / crítica) |
|---|---|
| Disponibilidad `/health/ready` | 2 fallos seguidos / 5 min caído |
| Latencia p95 API | > 500 ms / > 1,5 s (10 min) |
| Tasa de errores 5xx | > 1 % / > 5 % (5 min) |
| CPU host | > 75 % / > 90 % (15 min) |
| RAM host | > 80 % / > 92 % |
| Disco | > 75 % / > 90 % |
| PostgreSQL conexiones | > 70 % / > 90 % de `max_connections` |
| PostgreSQL consultas lentas | `pg_stat_statements` mean > 200 ms en top 10 |
| Redis store memoria | > 70 % / > 85 % de `maxmemory` (crítico: es `noeviction`) |
| Redis cache hit ratio | < 80 % (revisar claves/TTL) |
| Colas | jobs en espera > 500 / jobs fallidos > 10 en 1 h |
| Backups | último backup exitoso > 26 h |
| Certificado TLS | vence en < 21 días |

Canal de alertas: correo + Telegram/Slack del equipo (a definir).

## 3. Logs

| Tipo | Destino | Contenido |
|---|---|---|
| Aplicación | canal `stack` → stdout JSON | nivel, mensaje, `request_id`, `user_id`, módulo |
| Errores | Sentry + stdout | excepción con contexto (sin datos sensibles) |
| Seguridad | canal `security` | logins fallidos, bloqueos, cambios de permisos, accesos denegados (403) |
| Auditoría | tabla `audit_logs` (no archivo) | ver DATABASE.md |
| Colas | Horizon + canal `queue` | job, duración, reintentos, fallos |
| Nginx | stdout JSON | acceso con tiempo de respuesta y `X-Request-Id` |

- Todos los contenedores escriben a **stdout**; Docker rota (`max-size: 20m, max-file: 5`). En Fase 2, Promtail los envía a Loki.
- Cada request recibe `X-Request-Id` en Nginx, se propaga a Laravel y a los jobs encolados → trazabilidad de punta a punta.
- **Nunca** se registran contraseñas, tokens, secretos 2FA, cookies ni números de documento completos (procesador de Monolog que enmascara).

## 4. Disponibilidad y health checks

| Endpoint | Comprueba | Uso |
|---|---|---|
| `GET /health/live` | el proceso PHP responde | liveness de Docker / orquestador |
| `GET /health/ready` | conexión PostgreSQL (`SELECT 1`), Redis store y cache (`PING`), escritura en Object Storage (cacheado 60 s) | load balancer, deploy, uptime |
| `GET /health` | alias de `ready` con detalle JSON solo para IPs internas | diagnóstico |

Respuesta `200 {"status":"ok","checks":{...}}` o `503` si falla una dependencia crítica. El load balancer retira la instancia tras 2 fallos y la reincorpora tras 2 éxitos.

## 5. Runbooks a escribir (Sprint 0–1)

- Restaurar base de datos a un punto en el tiempo.
- Rollback de un despliegue.
- Rotar credenciales (BD, Redis, S3, APP_KEY).
- Disco lleno.
- Cola atascada / workers caídos.
- Respuesta a incidente de seguridad.
