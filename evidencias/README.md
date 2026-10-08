# Evidencias

Guarda cada captura en su carpeta como `NN-descripcion.png` y agrega una línea en la tabla con una explicación breve.

| Carpeta | Qué capturar |
|---|---|
| `01-namecheap/` | Lista de dominios con juliosis.lat; Nameservers en **Custom DNS** con los de Cloudflare; verificación de contactos |
| `02-cloudflare-dns/` | Dominio *Active*; nameservers asignados; tabla DNS con registros hacia Vercel **Proxied** |
| `03-cloudflare-cdn/` | DevTools → Network: cabeceras `server: cloudflare`, `cf-ray`, `cf-cache-status: HIT` en un archivo `/_next/static/…`; Analytics → tráfico cacheado |
| `04-cloudflare-ssl/` | SSL/TLS en **Full (strict)**; Edge Certificates (certificado universal, Always Use HTTPS, TLS mínimo, HSTS); candado del navegador con el certificado |
| `05-cloudflare-security/` | Security → WAF (reglas administradas / personalizadas), regla de rate limiting en `/admin/login`, Security Events |
| `06-cloudflare-cache/` | Caching → Cache Rules (bypass `/admin`, `/api`; estáticos); Browser Cache TTL; prueba HIT/MISS/BYPASS |
| `07-cloudflare-bots/` | Bot Fight Mode; AI Crawl Control (crawlers de IA permitidos/bloqueados, robots.txt administrado). Indicar qué se activó y qué no estaba disponible en el plan Free |
| `08-github/` | Repositorio privado; ramas main/develop; PR con checks de CI; pestaña Actions (CI y backup) |
| `09-supabase/` | Tablas con RLS activo; Advisors; Authentication → Users; Storage bucket `media`; resultado de `supabase/tests/autorizacion.sql` |
| `10-vercel/` | Import del repo; variables de entorno por entorno; build exitoso; Preview Deployment de un PR; Production; Domains verificados |
| `11-dominio-final/` | `https://juliosis.lat` con candado; `nslookup -type=NS juliosis.lat`; `curl -I` mostrando cabeceras de Cloudflare y de seguridad |
| `12-aplicacion-funcionando/` | Portal (inicio, atractivos, mapa con cercanos, planificador); login; dashboard; crear → editar → publicar un atractivo; flujo de un prestador; auditoría; reporte CSV; vista móvil |

## Registro

| Archivo | Explicación |
|---|---|
| | |
