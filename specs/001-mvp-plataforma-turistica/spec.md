# Spec 001 — MVP Plataforma Turística

- **Estado:** Aprobada e implementada (v0.1, 2026-10-08)
- **Autor:** Julio Bermudo
- **Constitución:** [../constitution.md](../constitution.md)

## 1. Contexto y problema

Una Dirección de Turismo municipal necesita (a) gestionar internamente atractivos, prestadores y eventos con trazabilidad, y (b) ofrecer al turista un portal con información confiable, mapa e itinerarios. Además, el laboratorio exige publicar el servicio en un dominio propio con Cloudflare (DNS, CDN, SSL, seguridad, cache, bots), Vercel y Supabase.

## 2. Actores

| Rol | Descripción |
|---|---|
| Visitante / Turista | Navega el portal sin cuenta |
| SUPER_ADMIN | Administra todo, asigna roles |
| DIRECTOR | Aprueba, publica, ve auditoría y reportes |
| TECNICO | Gestiona atractivos, prestadores y eventos; evalúa prestadores |
| EDITOR | Redacta atractivos y eventos; no publica |
| INSPECTOR | Consulta atractivos y prestadores |
| PRESTADOR | Acceso al panel; ve su propia ficha |

## 3. Historias de usuario y criterios de aceptación

### HU-01 Portal: explorar atractivos
Como turista quiero buscar y filtrar atractivos para decidir qué visitar.
- **CA1** `/atractivos` lista solo atractivos `PUBLICADO` no eliminados.
- **CA2** Búsqueda por nombre, filtro por categoría, orden por nombre o recientes, vista lista/mapa.
- **CA3** Cada atractivo tiene URL amigable `/atractivos/{slug}` con metadata, Open Graph y JSON-LD `TouristAttraction`.
- **CA4** Campos sin dato muestran “Información no disponible”, nunca un valor inventado.

### HU-02 Portal: prestadores
- **CA1** `/prestadores` lista solo prestadores `ACTIVO`; filtros por grupo (dormir, comer, agencias, guías, transporte, artesanía, otros), búsqueda, orden por precio, vista lista/mapa.
- **CA2** Ficha `/prestadores/{slug}` con contacto, servicios, mapa y JSON-LD.

### HU-03 Portal: eventos
- **CA1** `/eventos` muestra eventos `PUBLICADO`/`FINALIZADO` filtrables por categoría (Festividades, Ferias, Festivales, Cultura, Deportes, Gastronomía, Artesanía, Otros).
- **CA2** Ficha con fecha/hora (hora de Lima), lugar, organizador, programa y JSON-LD `Event`.

### HU-04 Mapa turístico
- **CA1** `/mapa` muestra capas: atractivos, alojamiento, restaurantes, agencias/servicios, artesanía, eventos; cada capa se activa/desactiva.
- **CA2** “¿Qué hay cerca?”: con geolocalización (o un punto de referencia) y un radio 0,5–20 km, lista lugares ordenados por distancia calculada en PostGIS.
- **CA3** API pública `GET /api/v1/cercanos?lat&lng&radio` valida parámetros (400 si inválidos) y es cacheable.

### HU-05 Planificador de itinerarios
- **CA1** El turista elige N días (1–7) y asigna atractivos/restaurantes/alojamientos a cada día.
- **CA2** Para cada día se sugiere orden de visita (vecino más cercano), distancia por tramo, tiempo estimado y total, y se dibuja en el mapa.
- **CA3** Los tiempos se declaran como estimaciones con la fórmula usada.

### HU-06 Autenticación
- **CA1** Login con correo y contraseña (Supabase Auth); mensaje genérico ante error.
- **CA2** `/admin/*` redirige a `/admin/login` sin sesión; un usuario sin `dashboard.view` ve “Sin acceso”.
- **CA3** Cookies de sesión HttpOnly/Secure/SameSite gestionadas por `@supabase/ssr`; respuestas del panel `no-store`.

### HU-07 RBAC
- **CA1** Roles y permisos en tablas (`roles`, `permissions`, `role_permissions`); el código verifica permisos, no nombres de rol.
- **CA2** Toda tabla de negocio tiene RLS; un rol sin permiso recibe error aunque llame a la API de Supabase directamente.
- **CA3** Solo `users.manage` cambia roles; nadie cambia su propio rol.

### HU-08 Gestión de atractivos
- **CA1** CRUD con todos los campos del requerimiento (§7) y foto principal en Supabase Storage.
- **CA2** Estados `BORRADOR → EN_REVISION → PUBLICADO → SUSPENDIDO/ARCHIVADO`. Pasar a PUBLICADO/SUSPENDIDO/ARCHIVADO exige `attractions.publish` (EDITOR no publica).
- **CA3** Eliminación lógica (`deleted_at`) que exige `attractions.delete`.

### HU-09 Gestión de prestadores (RN-03)
- **CA1** Registro con validación de RUC (dígito verificador), redes sociales https, coordenadas opcionales (ambas o ninguna).
- **CA2** Todo prestador nuevo inicia en `REGISTRADO`.
- **CA3** Transiciones permitidas: REGISTRADO→EN_EVALUACION; EN_EVALUACION→OBSERVADO|APROBADO; OBSERVADO→EN_EVALUACION; APROBADO→ACTIVO; ACTIVO→SUSPENDIDO; SUSPENDIDO→EN_EVALUACION. Cualquier otra es rechazada por la BD.
- **CA4** OBSERVADO y SUSPENDIDO exigen motivo. Solo `providers.approve` cambia estados.
- **CA5** Historial de estados visible en la ficha.

### HU-10 Gestión de eventos
- **CA1** CRUD con categoría, fechas (fin ≥ inicio), lugar, organizador, ubicación, programa, afiche y estado.

### HU-11 Dashboard
- **CA1** Indicadores: turistas, atractivos, prestadores (activos y por evaluar), alojamientos, restaurantes, agencias, guías, eventos.
- **CA2** Gráfico mensual de visitantes nacionales/extranjeros, rotulado “Datos de demostración”.

### HU-12 Auditoría
- **CA1** Triggers registran INSERT/UPDATE/STATUS_CHANGE/DELETE con usuario, módulo, registro, valores anteriores y nuevos (solo campos cambiados), IP y user agent.
- **CA2** `audit_logs` no admite UPDATE/DELETE/TRUNCATE (trigger + revocación de privilegios).
- **CA3** Visor filtrable y paginado para `audit.view`.

### HU-13 Reportes
- **CA1** Exportación CSV (UTF-8 con BOM, protegido contra inyección de fórmulas) de prestadores, atractivos, eventos y visitantes, para `reports.export`.

### HU-14 Despliegue y Cloudflare (requisito académico)
- **CA1** Repositorio privado en GitHub con `main`/`develop`, PRs y Conventional Commits.
- **CA2** Vercel despliega `main` a producción y cada PR a Preview; variables separadas por entorno.
- **CA3** `https://juliosis.lat` responde por Cloudflare (proxy) con SSL Full (strict).
- **CA4** Evidencias de DNS, CDN, SSL, WAF/seguridad, cache rules y bots/IA en `evidencias/`.

## 4. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | Seguridad: RLS en todas las tablas; CSP y cabeceras de seguridad; sin service role key en la app |
| RNF-02 | Rendimiento: páginas públicas estáticas/ISR (5 min) servibles desde CDN |
| RNF-03 | SEO: metadata, Open Graph, sitemap.xml, robots.txt, JSON-LD, URLs amigables |
| RNF-04 | Responsive mobile-first; accesibilidad básica WCAG (labels, foco, contraste, skip link) |
| RNF-05 | PWA-ready: manifest e ícono; service worker en fase posterior |
| RNF-06 | Escalabilidad: PostGIS desde el inicio; capa de datos aislada para migrar a backend separado (Railway) sin rehacer el frontend |
| RNF-07 | Backups: pg_dump diario automatizado (GitHub Actions) por limitación del plan Free |

## 5. Fuera de alcance de esta spec (fases siguientes)

Inspecciones, reclamos/denuncias, encuestas, reseñas con moderación, notificaciones, gestión documental con versiones, reportes PDF, 2FA obligatorio, service worker offline, asistente IA (RAG). Cada uno tendrá su propia spec (`specs/002-…`).

## 6. Supuestos

- Coordenadas de atractivos aproximadas, a validar por la Dirección.
- La alta de usuarios internos se hace en Supabase Auth y el rol se asigna en el panel.
