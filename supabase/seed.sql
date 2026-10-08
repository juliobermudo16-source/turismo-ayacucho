-- =====================================================================
-- Datos semilla: RBAC + catálogos + datos de DEMOSTRACIÓN
-- Los atractivos son lugares reales de Ayacucho con coordenadas aproximadas;
-- horarios y precios se dejan vacíos a propósito (no se inventan).
-- Prestadores y estadísticas son FICTICIOS y están marcados como "(demo)".
-- =====================================================================

insert into public.roles (code, name) values
  ('SUPER_ADMIN', 'Super administrador'),
  ('DIRECTOR', 'Director'),
  ('TECNICO', 'Técnico'),
  ('INSPECTOR', 'Inspector'),
  ('EDITOR', 'Editor de contenidos'),
  ('PRESTADOR', 'Prestador turístico'),
  ('TURISTA', 'Turista')
on conflict do nothing;

insert into public.permissions (code, description) values
  ('dashboard.view', 'Ver panel administrativo'),
  ('users.view', 'Ver usuarios'),
  ('users.manage', 'Gestionar usuarios y roles'),
  ('attractions.view', 'Ver atractivos (incluye borradores)'),
  ('attractions.create', 'Crear atractivos'),
  ('attractions.update', 'Editar atractivos'),
  ('attractions.publish', 'Publicar, suspender o archivar atractivos'),
  ('attractions.delete', 'Eliminar atractivos'),
  ('providers.view', 'Ver prestadores'),
  ('providers.create', 'Registrar prestadores'),
  ('providers.update', 'Editar prestadores'),
  ('providers.approve', 'Evaluar, observar, aprobar, activar o suspender prestadores'),
  ('providers.delete', 'Eliminar prestadores'),
  ('events.view', 'Ver eventos (incluye borradores)'),
  ('events.create', 'Crear eventos'),
  ('events.update', 'Editar y publicar eventos'),
  ('events.delete', 'Eliminar eventos'),
  ('media.manage', 'Subir y gestionar imágenes'),
  ('catalogs.manage', 'Gestionar catálogos'),
  ('statistics.manage', 'Registrar estadísticas turísticas'),
  ('audit.view', 'Ver auditoría'),
  ('reports.view', 'Ver reportes'),
  ('reports.export', 'Exportar reportes')
on conflict do nothing;

insert into public.role_permissions (role_code, permission_code)
select 'SUPER_ADMIN', code from public.permissions
on conflict do nothing;

insert into public.role_permissions (role_code, permission_code)
select r, p from (values
  ('DIRECTOR', 'dashboard.view'), ('DIRECTOR', 'users.view'),
  ('DIRECTOR', 'attractions.view'), ('DIRECTOR', 'attractions.update'), ('DIRECTOR', 'attractions.publish'), ('DIRECTOR', 'attractions.delete'),
  ('DIRECTOR', 'providers.view'), ('DIRECTOR', 'providers.approve'), ('DIRECTOR', 'providers.delete'),
  ('DIRECTOR', 'events.view'), ('DIRECTOR', 'events.update'), ('DIRECTOR', 'events.delete'),
  ('DIRECTOR', 'statistics.manage'), ('DIRECTOR', 'audit.view'), ('DIRECTOR', 'reports.view'), ('DIRECTOR', 'reports.export'),

  ('TECNICO', 'dashboard.view'),
  ('TECNICO', 'attractions.view'), ('TECNICO', 'attractions.create'), ('TECNICO', 'attractions.update'), ('TECNICO', 'attractions.publish'),
  ('TECNICO', 'providers.view'), ('TECNICO', 'providers.create'), ('TECNICO', 'providers.update'), ('TECNICO', 'providers.approve'),
  ('TECNICO', 'events.view'), ('TECNICO', 'events.create'), ('TECNICO', 'events.update'),
  ('TECNICO', 'media.manage'), ('TECNICO', 'catalogs.manage'), ('TECNICO', 'statistics.manage'),
  ('TECNICO', 'reports.view'), ('TECNICO', 'reports.export'),

  ('INSPECTOR', 'dashboard.view'), ('INSPECTOR', 'attractions.view'), ('INSPECTOR', 'providers.view'),

  ('EDITOR', 'dashboard.view'),
  ('EDITOR', 'attractions.view'), ('EDITOR', 'attractions.create'), ('EDITOR', 'attractions.update'),
  ('EDITOR', 'events.view'), ('EDITOR', 'events.create'), ('EDITOR', 'events.update'),
  ('EDITOR', 'media.manage'),

  ('PRESTADOR', 'dashboard.view')
) as t(r, p)
on conflict do nothing;

insert into public.categories (scope, name, slug) values
  ('ATTRACTION', 'Histórico', 'historico'),
  ('ATTRACTION', 'Arqueológico', 'arqueologico'),
  ('ATTRACTION', 'Religioso', 'religioso'),
  ('ATTRACTION', 'Natural', 'natural'),
  ('ATTRACTION', 'Artesanal', 'artesanal')
on conflict do nothing;

-- Atractivos (estado PUBLICADO). El seed corre como postgres (sin auth.uid()), por eso
-- los triggers de permisos se desactivan temporalmente solo para esta carga.
alter table public.attractions disable trigger attractions_rules;
insert into public.attractions (category_id, name, slug, summary, description, district, latitude, longitude, difficulty, status, published_at)
select c.id, v.name, v.slug, v.summary, v.description, v.district, v.lat, v.lng, v.difficulty, 'PUBLICADO', now()
from (values
  ('historico', 'Plaza Mayor de Huamanga', 'plaza-mayor-de-huamanga',
   'Centro histórico de la ciudad de Ayacucho, rodeado de casonas coloniales y portales.',
   'Plaza principal de la ciudad de Ayacucho (Huamanga). Punto de partida recomendado para recorrer el centro histórico.',
   'Ayacucho', -13.1631, -74.2236, 'BAJA'),
  ('religioso', 'Catedral de Ayacucho', 'catedral-de-ayacucho',
   'Templo colonial ubicado frente a la Plaza Mayor de Huamanga.',
   'Catedral de la ciudad de Ayacucho, uno de los templos más representativos del centro histórico.',
   'Ayacucho', -13.1637, -74.2242, 'BAJA'),
  ('arqueologico', 'Complejo Arqueológico Wari', 'complejo-arqueologico-wari',
   'Restos de la antigua capital de la cultura Wari, al noreste de la ciudad de Ayacucho.',
   'Sitio arqueológico asociado a la cultura Wari. Se recomienda llevar protección solar y agua.',
   'Quinua', -13.0602, -74.1977, 'MEDIA'),
  ('historico', 'Santuario Histórico Pampa de Ayacucho', 'santuario-historico-pampa-de-ayacucho',
   'Escenario de la Batalla de Ayacucho (1824), con el obelisco conmemorativo.',
   'Área natural protegida y lugar histórico de la Batalla de Ayacucho, cercano al pueblo de Quinua.',
   'Quinua', -13.0483, -74.1342, 'BAJA'),
  ('artesanal', 'Barrio de Santa Ana', 'barrio-de-santa-ana',
   'Barrio tradicional de artesanos textiles en la ciudad de Ayacucho.',
   'Barrio conocido por sus talleres de tejido y artesanía tradicional.',
   'Ayacucho', -13.1690, -74.2205, 'BAJA'),
  ('arqueologico', 'Complejo Arqueológico de Vilcashuamán', 'complejo-arqueologico-de-vilcashuaman',
   'Centro administrativo inca con templo del Sol y ushnu.',
   'Sitio arqueológico inca en la provincia de Vilcas Huamán. Viaje recomendado de día completo.',
   'Vilcas Huamán', -13.6530, -73.9531, 'MEDIA')
) as v(cat, name, slug, summary, description, district, lat, lng, difficulty)
join public.categories c on c.scope = 'ATTRACTION' and c.slug = v.cat
on conflict (slug) do nothing;
alter table public.attractions enable trigger attractions_rules;

-- Prestadores FICTICIOS de demostración (estado ACTIVO para el portal)
alter table public.providers disable trigger providers_rules;
insert into public.providers (type, trade_name, slug, description, address, district, latitude, longitude, price_range, status) values
  ('HOTEL', 'Hotel Demo Huamanga (demo)', 'hotel-demo-huamanga', 'Registro ficticio para demostración.', 'Centro histórico', 'Ayacucho', -13.1625, -74.2228, 3, 'ACTIVO'),
  ('HOSTAL', 'Hostal Demo Portales (demo)', 'hostal-demo-portales', 'Registro ficticio para demostración.', 'Centro histórico', 'Ayacucho', -13.1645, -74.2250, 2, 'ACTIVO'),
  ('RESTAURANTE', 'Restaurante Demo Puca Picante (demo)', 'restaurante-demo-puca-picante', 'Registro ficticio para demostración.', 'Centro histórico', 'Ayacucho', -13.1618, -74.2245, 2, 'ACTIVO'),
  ('AGENCIA', 'Agencia Demo Wari Tours (demo)', 'agencia-demo-wari-tours', 'Registro ficticio para demostración.', 'Centro histórico', 'Ayacucho', -13.1635, -74.2230, null, 'ACTIVO'),
  ('ARTESANO', 'Taller Demo Santa Ana (demo)', 'taller-demo-santa-ana', 'Registro ficticio para demostración.', 'Barrio de Santa Ana', 'Ayacucho', -13.1692, -74.2208, 1, 'ACTIVO'),
  ('GUIA', 'Guía Demo Independiente (demo)', 'guia-demo-independiente', 'Registro ficticio en evaluación.', null, 'Ayacucho', null, null, null, 'EN_EVALUACION')
on conflict (slug) do nothing;
alter table public.providers enable trigger providers_rules;

insert into public.events (category, title, slug, description, starts_at, ends_at, venue, organizer, latitude, longitude, status) values
  ('FERIA', 'Feria Artesanal Demo (demo)', 'feria-artesanal-demo',
   'Evento ficticio para demostración del módulo de eventos.',
   '2026-11-14 10:00-05', '2026-11-16 18:00-05', 'Plaza Mayor de Huamanga', 'Dirección de Turismo (demo)', -13.1631, -74.2236, 'PUBLICADO'),
  ('GASTRONOMIA', 'Festival Gastronómico Demo (demo)', 'festival-gastronomico-demo',
   'Evento ficticio para demostración del módulo de eventos.',
   '2026-12-05 11:00-05', '2026-12-05 20:00-05', 'Centro histórico', 'Dirección de Turismo (demo)', -13.1640, -74.2235, 'PUBLICADO')
on conflict (slug) do nothing;

-- Estadísticas FICTICIAS (demo) para graficar el dashboard
insert into public.visitor_stats (year, month, national_visitors, foreign_visitors) values
  (2026, 1, 8200, 1100), (2026, 2, 7600, 980), (2026, 3, 9100, 1250), (2026, 4, 12400, 1600),
  (2026, 5, 8800, 1300), (2026, 6, 9300, 1450), (2026, 7, 11800, 2100), (2026, 8, 10900, 1900),
  (2026, 9, 9000, 1400)
on conflict (year, month) do nothing;
