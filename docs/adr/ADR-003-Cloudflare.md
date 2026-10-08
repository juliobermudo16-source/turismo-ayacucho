# ADR-003: Cloudflare en modo proxy delante de Vercel

- **Estado:** Aceptado · 2026-10-08

## Contexto
La práctica exige demostrar DNS, CDN, SSL/TLS, WAF, cache y control de bots/IA con Cloudflare. Vercel, por su parte, indica en su guía oficial que **no recomienda** poner un reverse proxy delante: reduce la visibilidad de su firewall, agrega latencia y complica el cache.

## Decisión
- Nameservers del dominio (Namecheap) apuntando a Cloudflare.
- Registros hacia Vercel con **proxy activo** (nube naranja), para que el tráfico pase por la CDN y la seguridad de Cloudflare.
- SSL **Full (strict)**, Always Use HTTPS, HSTS.
- Cache Rules: **bypass** de `/admin`, `/api` y `/auth`; cache de estáticos con hash. El HTML dinámico no se cachea en Cloudflare (lo maneja el ISR de Vercel).

## Alternativas
| Opción | Motivo de descarte |
|---|---|
| Cloudflare solo DNS (nube gris) | Es la opción recomendada por Vercel, pero la CDN, el WAF y los bots de Cloudflare no actuarían sobre la app y no habría nada que demostrar |
| Sin Cloudflare (DNS de Vercel) | No cumple el objetivo académico |

## Consecuencias
- Se demuestra la capa de borde completa.
- Doble capa de cache (Cloudflare + Vercel): hay que mantener el bypass de rutas privadas y no cachear HTML en Cloudflare.
- La protección de bots de Vercel ve las IP de Cloudflare. Se usa la de Cloudflare como capa principal.
- En un despliegue institucional real se reevaluaría: o Cloudflare solo DNS + firewall de Vercel, o mover el hosting a una plataforma pensada para estar detrás de Cloudflare.
