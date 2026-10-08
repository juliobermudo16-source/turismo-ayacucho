# ADR-005: Monolito modular; Railway solo ante necesidad medida

- **Estado:** Aceptado · 2026-10-08 · Reemplaza la propuesta v0 (Laravel + Docker + Redis + VPS)

## Contexto
El sistema tiene ~20 módulos previstos y debe poder crecer, pero hoy lo mantiene una sola persona con carga baja. La propuesta v0 ([legacy-v0-laravel](../legacy-v0-laravel/)) suponía un VPS, Docker, Nginx y Redis: demasiada operación para el alcance actual y fuera del stack exigido.

## Decisión
- Una sola app Next.js, organizada por módulos (rutas + `lib/`). Reglas de negocio y autorización en PostgreSQL.
- **No** se usan microservicios, Redis, colas ni servidores propios hasta que una métrica lo justifique.
- Railway se incorporará como backend/worker cuando aparezca alguna de estas necesidades: procesos de más de 300 s (reportes PDF masivos), workers persistentes, procesamiento de imágenes o una API separada para terceros.

## Consecuencias
- Simplicidad máxima hoy.
- La migración a `Vercel → Railway → Supabase` no obliga a reescribir: Railway se conecta al mismo Supabase y hereda RLS y triggers.
- Riesgo de acoplamiento entre módulos: se mitiga con la capa `lib/` y specs por módulo.
