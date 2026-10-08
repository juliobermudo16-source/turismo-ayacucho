# ADR-011: Object Storage compatible con S3

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
Miles de fotografías, videos y documentos. El servidor de aplicación debe ser stateless y reemplazable.

## Decisión
- Todos los archivos en Object Storage S3-compatible vía `Storage::disk('s3')`.
- Dos buckets: `media-public` (lectura pública, detrás de `media.<dominio>` + CDN) y `private` (documentos, reportes; solo URLs firmadas).
- **Producción:** proveedor gestionado (p. ej. Cloudflare R2, DigitalOcean Spaces, Backblaze B2, AWS S3 — a elegir por costo y región). **Desarrollo/CI:** MinIO.
- Subidas grandes directo al bucket con URL prefirmada (el archivo no pasa por PHP); el backend registra y encola el procesamiento.
- Versionado de bucket + replicación a otro proveedor (ver OPERATIONS.md).

## Alternativas
| Alternativa | Por qué no |
|---|---|
| Disco local del servidor | Rompe el escalado horizontal y llena el disco |
| MinIO autohospedado en producción | Operar almacenamiento durable propio es caro y arriesgado para el equipo |

## Consecuencias
- ✔ App stateless, almacenamiento prácticamente ilimitado, CDN directo.
- ✖ Costo mensual variable por almacenamiento/egreso (R2 no cobra egreso).
