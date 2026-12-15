# Evidencias

Capturas organizadas por carpeta, cada una con su explicación en la tabla de registro. Los paneles de Namecheap, Cloudflare, Vercel y Supabase se capturaron durante la configuración (octubre de 2026), con la barra de marcadores del navegador recortada. Las pruebas, el portal y el panel se capturaron el 8 de diciembre de 2026. Las salidas de consola son ejecuciones reales (curl, nslookup, openssl, gh, npm, Playwright, k6 y SQL) presentadas con formato de terminal.

No hay claves ni secretos en las capturas; el correo del titular está pixelado. Las capturas del panel rediseñado (`12-aplicacion-funcionando/14` a `21`) se tomaron en el entorno local de desarrollo.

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
| `13-pruebas/` | Lint y tipos, Vitest, build, Playwright (E2E) contra producción, k6 (carga) y `npm audit` |
| `14-diseno-stitch/` | Pantallas generadas en Google Stitch comparadas con la implementación |
| `15-diagramas/` | Arquitectura de despliegue y flujo de cambios |

## Registro

| Archivo | Explicación |
|---|---|
| `01-namecheap/01-dominio-juliosis-lat.png` | Panel de Namecheap: juliosis.lat registrado, privacidad WHOIS activa y vencimiento el 3 de octubre de 2027. |
| `02-cloudflare-dns/01-registros-importados.png` | Cloudflare importó los registros de estacionamiento de Namecheap (estado inicial, antes de eliminarlos). |
| `02-cloudflare-dns/02-vercel-indica-cname.png` | Vercel indica el registro CNAME exacto que debe crearse en Cloudflare. |
| `02-cloudflare-dns/03-cname-dns-only.png` | Registros CNAME hacia Vercel en modo DNS only mientras Vercel emitía su certificado. |
| `02-cloudflare-dns/04-vercel-valid-configuration.png` | Vercel: juliosis.lat y www.juliosis.lat con «Valid Configuration» (www redirige con 308). |
| `02-cloudflare-dns/05-proxy-activado.png` | Activación del proxy de Cloudflare (nube naranja) en los registros. |
| `02-cloudflare-dns/06-nslookup-nameservers.png` | nslookup: los nameservers de juliosis.lat son los de Cloudflare y el dominio resuelve a IP de Cloudflare (8/12/2026). |
| `03-cloudflare-cdn/01-miss-luego-hit.png` | CDN: un archivo estático nuevo responde MISS la primera vez y HIT la segunda; los ya cacheados responden HIT con Age creciente. |
| `03-cloudflare-cdn/02-cabeceras-portada.png` | Cabeceras de la portada: server: cloudflare, cf-ray, x-vercel-cache: HIT (ISR) y cabeceras de seguridad (CSP, HSTS, X-Frame-Options). |
| `04-cloudflare-ssl/01-modo-full-strict.png` | Modos de cifrado de Cloudflare. Se eligió Full (strict), que valida el certificado del origen. |
| `04-cloudflare-ssl/02-edge-certificates.png` | Edge Certificates: certificado universal y certificado de respaldo de Cloudflare activos. |
| `04-cloudflare-ssl/03-always-use-https.png` | Always Use HTTPS activado. |
| `04-cloudflare-ssl/04-tls-minimo-1-2.png` | Versión mínima de TLS configurada en 1.2. |
| `04-cloudflare-ssl/05-tls13-https-rewrites.png` | TLS 1.3 y Automatic HTTPS Rewrites activados. |
| `04-cloudflare-ssl/06-certificado-y-trace.png` | openssl y /cdn-cgi/trace: certificado del borde válido para juliosis.lat y *.juliosis.lat, conexión TLS 1.3 con X25519 (8/12/2026). |
| `05-cloudflare-security/01-reglas-waf-y-rate-limit.png` | Reglas de seguridad activas: regla personalizada de escaneo y rate limiting del login. |
| `05-cloudflare-security/02-redirecciones-y-waf-403.png` | HTTP→HTTPS (301), www→apex (308) y bloqueo WAF: las rutas de escaneo responden 403 y el portal 200 (8/12/2026). |
| `06-cloudflare-cache/01-cache-rule-bypass.png` | Cache Rule «Bypass panel y API» con la expresión corregida. |
| `06-cloudflare-cache/02-prueba-cache-rule.png` | Prueba de la Cache Rule: el mismo .css fuera de la regla se cachea (MISS→REVALIDATED) y dentro de /api y /admin queda DYNAMIC; el panel responde private, no-store. |
| `07-cloudflare-bots/01-bot-fight-mode.png` | Bot Fight Mode activado. |
| `07-cloudflare-bots/02-ai-crawl-control.png` | AI Crawl Control: crawlers de IA detectados y Bot Preference Sync activo. |
| `07-cloudflare-bots/03-robots-txt.png` | robots.txt de la aplicación: permite el portal, excluye /admin y /api/ y publica el sitemap. |
| `08-github/01-pr1-checks.png` | Pull Request #1 con todos los chequeos de CI aprobados. |
| `08-github/02-pr1-fusionado.png` | Pull Request #1 fusionado en main. |
| `08-github/03-pull-requests.png` | Historial de Pull Requests (#1 a #30) del repositorio privado, obtenido con gh pr list. |
| `08-github/04-github-actions.png` | Ejecuciones de GitHub Actions: CI en verde en cada PR y en main; el backup falla porque falta el secreto SUPABASE_DB_URL. |
| `09-supabase/01-usuario-admin.png` | Usuario administrador creado en Supabase Auth (correo ocultado en la captura). |
| `09-supabase/02-site-url.png` | Site URL de Supabase Auth configurado en https://juliosis.lat. |
| `09-supabase/03-estado-bd-y-advisor.png` | Estado de la base de datos en producción: RLS en 12 de 12 tablas, 13 migraciones y avisos del Security Advisor. |
| `09-supabase/04-pruebas-autorizacion.png` | Pruebas de autorización en la base de datos: 15/15 PASS, ejecutadas en una transacción que se revierte. |
| `10-vercel/01-variables-entorno.png` | Variables de entorno configuradas al importar el proyecto (valores ocultos). |
| `10-vercel/02-region-gru1.png` | Región de funciones: São Paulo (gru1). |
| `10-vercel/03-deploy-produccion.png` | Deploy de producción generado automáticamente por el merge del PR #1. |
| `11-dominio-final/01-portada-https.jpg` | Portada de https://juliosis.lat en producción (8/12/2026). |
| `12-aplicacion-funcionando/01-explora-destinos.jpg` | Explora destinos: 23 atractivos con filtros por tipo, búsqueda y distancia. |
| `12-aplicacion-funcionando/02-ficha-atractivo.jpg` | Ficha de atractivo: datos de viaje (altitud, distancia, tiempo, mejor época), mapa y créditos de la foto. |
| `12-aplicacion-funcionando/03-mapa-turistico.jpg` | Mapa turístico con capas, marcadores agrupados y «¿Qué hay cerca?» (PostGIS). |
| `12-aplicacion-funcionando/04-calendario-festividades.jpg` | Calendario anual de festividades con exportación a Google Calendar y .ics. |
| `12-aplicacion-funcionando/05-circuitos.jpg` | Planificador: circuitos y corredores turísticos con itinerario. |
| `12-aplicacion-funcionando/06-gastronomia.jpg` | Dónde comer: platos (imágenes rotuladas como IA) y restaurantes del directorio del MINCETUR. |
| `12-aplicacion-funcionando/07-directorio-hospedajes.jpg` | Directorio de prestadores: hospedajes y restaurantes registrados en el MINCETUR, sin datos personales. |
| `12-aplicacion-funcionando/08-reserva-demo.jpg` | Solicitud de reserva de demostración: no pide datos personales ni muestra tarifas inventadas. |
| `12-aplicacion-funcionando/09-acceso-panel.jpg` | Acceso administrativo en producción. |
| `12-aplicacion-funcionando/10-pagina-404.jpg` | Una ficha inexistente responde 404 con una página propia. |
| `12-aplicacion-funcionando/11-vista-movil.jpg` | Vista móvil (390 × 844): portada, mapa y ficha de atractivo. |
| `12-aplicacion-funcionando/12-login-produccion-pwa.png` | Login del panel en producción (octubre de 2026); Chrome ofrece «Instalar» porque la app es una PWA. |
| `12-aplicacion-funcionando/13-dashboard-produccion-v1.png` | Primera versión del dashboard en producción con el rol SUPER_ADMIN (octubre de 2026). |
| `12-aplicacion-funcionando/14-panel-dashboard.jpg` | Panel (diseño Stitch): dashboard con indicadores reales y visitantes por mes 2026. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/15-panel-atractivos.jpg` | Panel: catálogo de atractivos en tarjetas, con filtros, estado y visitantes registrados. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/16-panel-nuevo-atractivo.jpg` | Panel: formulario «Registrar nuevo atractivo» por secciones (información, ubicación, visita, fotografía y publicación). (entorno local de desarrollo) |
| `12-aplicacion-funcionando/17-panel-estadisticas.jpg` | Panel: estadísticas y flujo turístico (vista en cuadrícula) con datos de la DIRCETUR y del MINCETUR. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/18-panel-estadisticas-tabla.jpg` | Panel: estadísticas en vista de tabla, con la fuente de cada registro. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/19-panel-prestadores.jpg` | Panel: gestión de prestadores turísticos y su estado. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/20-panel-eventos.jpg` | Panel: gestión de eventos y festividades. (entorno local de desarrollo) |
| `12-aplicacion-funcionando/21-panel-reportes.jpg` | Panel: reportes exportables en CSV. (entorno local de desarrollo) |
| `13-pruebas/01-lint-y-tipos.png` | ESLint sin errores (1 advertencia en el script de k6) y verificación de tipos de TypeScript correcta. |
| `13-pruebas/02-pruebas-unitarias-vitest-1.png` | Pruebas unitarias con Vitest (1/2): resultados por archivo y caso. |
| `13-pruebas/03-pruebas-unitarias-vitest-2.png` | Pruebas unitarias con Vitest (2/2): 92/92 pruebas aprobadas en 15 archivos. |
| `13-pruebas/04-build-produccion-1.png` | Compilación de producción con next build (1/2): compilación, TypeScript y 181 páginas generadas. |
| `13-pruebas/05-build-produccion-2.png` | Compilación de producción con next build (2/2): rutas estáticas con revalidación (ISR) y rutas dinámicas. |
| `13-pruebas/06-pruebas-e2e-playwright-1.png` | Pruebas E2E con Playwright contra https://juliosis.lat (1/2), en Chrome de escritorio y móvil. |
| `13-pruebas/07-pruebas-e2e-playwright-2.png` | Pruebas E2E con Playwright (2/2): 60 de 60 aprobadas en 1,5 minutos. |
| `13-pruebas/08-prueba-carga-k6-1.png` | Prueba de carga con k6 (1/2): ejecución con npm run test:carga el 8/12/2026; escenario de hasta 50 usuarios virtuales y comprobaciones por grupo. |
| `13-pruebas/09-prueba-carga-k6-2.png` | Prueba de carga con k6 (2/2): 2275 peticiones, p95 = 664 ms, 0 % de errores y 100 % de comprobaciones; todos los umbrales se cumplen. |
| `13-pruebas/10-auditoria-dependencias.png` | npm audit de dependencias de producción: sin vulnerabilidades altas ni críticas; 5 moderadas en dependencias de exceljs. |
| `14-diseno-stitch/00-imagen-ia-ayacucho.jpg` | Imagen ilustrativa generada con IA en Stitch (vista de Ayacucho al atardecer); en el portal se rotula «Imagen ilustrativa (IA)». |
| `14-diseno-stitch/01-portada.jpg` | Portada: pantalla de Stitch frente a la portada implementada (vista móvil). |
| `14-diseno-stitch/02-acceso-administrativo.jpg` | Acceso administrativo: diseño de Stitch frente a la implementación. |
| `14-diseno-stitch/03-dashboard.jpg` | Dashboard administrativo: diseño de Stitch (la exportación de Stitch dejó la pantalla incompleta, sin tarjetas ni barra lateral) frente a la implementación completa. |
| `14-diseno-stitch/04-atractivos-panel.jpg` | Catálogo de atractivos del panel: diseño de Stitch frente a la implementación. |
| `14-diseno-stitch/05-nuevo-atractivo.jpg` | Formulario «Registrar nuevo atractivo»: diseño de Stitch frente a la implementación. |
| `14-diseno-stitch/06-estadisticas.jpg` | Estadísticas en cuadrícula: diseño de Stitch frente a la implementación. |
| `14-diseno-stitch/07-hospedajes.jpg` | Hospedajes: galería generada en Stitch frente al directorio implementado. |
| `14-diseno-stitch/08-sabores.jpg` | Sabores de Ayacucho: galería generada en Stitch frente a la sección de gastronomía. |
| `15-diagramas/01-arquitectura.png` | Arquitectura de despliegue: Namecheap → Cloudflare → Vercel → Supabase, con GitHub como origen de los despliegues. |
| `15-diagramas/02-flujo-de-cambios.png` | Flujo de cambios: rama → Pull Request → CI → vista previa → merge → producción. |
