# ADR-004: Vercel como plataforma de despliegue

- **Estado:** Aceptado · 2026-10-08

## Contexto
La aplicación debe publicarse desde GitHub con despliegues automáticos, previews por rama y variables por entorno, sin administrar servidores.

## Decisión
Vercel enlazado al repositorio de GitHub:
- `main` → **Production**; ramas y PRs → **Preview** con URL propia.
- Variables separadas para Development, Preview y Production.
- Región de funciones `gru1` (São Paulo), junto a Supabase `sa-east-1`, para reducir la latencia a la BD.
- Rollback instantáneo desde el panel.

## Alternativas
| Opción | Motivo de descarte |
|---|---|
| Netlify | Soporte de Next.js menos directo |
| Railway / VPS con Docker | Hay que operar el servidor; se reserva para workers (ADR-005) |
| Cloudflare Pages/Workers | Viable, pero el requerimiento fija Vercel |

## Consecuencias
- Plan Hobby: **solo uso personal/no comercial** y funciones de hasta 300 s. Basta para el laboratorio; un uso institucional requiere el plan Pro.
- Cero administración de infraestructura.
