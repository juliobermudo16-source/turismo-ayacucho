-- =====================================================================
-- Catálogo completo (documento de especificación de la plataforma):
-- 1. Atractivos con provincia, altitud, distancia/tiempo desde Huamanga,
--    mejor época, duración sugerida, destacado y galería.
-- 2. Rutas turísticas (módulo planificador).
-- 3. Eventos con provincia.
-- 4. Datos: 12 atractivos nuevos con coordenadas de OpenStreetMap y fotos
--    libres de Wikimedia Commons; datos de viaje para todos.
--
-- Fuentes de las cifras:
--   * Distancia y tiempo por carretera desde la Plaza Mayor: OSRM sobre OpenStreetMap
--     (estimación; en carreteras andinas el tiempo real suele ser mayor).
--   * Altitud: modelo de terreno SRTM 90 m (OpenTopoData), aproximada al punto.
-- =====================================================================

alter table public.attractions
  add column if not exists province text,
  add column if not exists altitude_m integer check (altitude_m between 0 and 7000),
  add column if not exists road_km numeric(6, 1) check (road_km >= 0),
  add column if not exists road_minutes integer check (road_minutes >= 0),
  add column if not exists best_season text,
  add column if not exists visit_duration text,
  add column if not exists featured boolean not null default false,
  add column if not exists gallery jsonb not null default '[]'::jsonb;

alter table public.events add column if not exists province text;

-- ---------------------------------------------------------------------
-- Rutas turísticas
-- ---------------------------------------------------------------------
create table public.routes (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 3 and 150),
  duration text not null,
  provinces text not null,
  summary text not null,
  itinerary text not null,
  max_altitude_m integer,
  best_season text,
  difficulty text check (difficulty in ('BAJA', 'MEDIA', 'ALTA')),
  attraction_slugs text[] not null default '{}',
  sort smallint not null default 0,
  status text not null default 'PUBLICADO' check (status in ('BORRADOR', 'PUBLICADO')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger routes_updated_at before update on public.routes
  for each row execute function public.set_updated_at();
create trigger routes_audit after insert or update or delete on public.routes
  for each row execute function public.audit_trigger();

alter table public.routes enable row level security;
create policy "routes: lectura pública de publicadas" on public.routes
  for select to anon, authenticated using (status = 'PUBLICADO');
create policy "routes: catalogs.manage ve todo" on public.routes
  for select to authenticated using ((select public.has_permission('catalogs.manage')));
create policy "routes: catalogs.manage escribe" on public.routes
  for all to authenticated
  using ((select public.has_permission('catalogs.manage')))
  with check ((select public.has_permission('catalogs.manage')));

-- ---------------------------------------------------------------------
-- Atractivos nuevos (coordenadas: OpenStreetMap; fotos: Wikimedia Commons)
-- ---------------------------------------------------------------------
insert into public.attractions (category_id, name, slug, summary, description, district, latitude, longitude, difficulty, cover_image_url, cover_credit, status, published_at)
select c.id, v.name, v.slug, v.summary, v.description, v.district, v.lat, v.lng, v.difficulty, v.cover, v.credit, 'PUBLICADO', now()
from (values
  ('religioso', 'Templo de Santo Domingo', 'templo-de-santo-domingo',
   'Templo colonial del centro histórico de Huamanga, a una cuadra de la Plaza Mayor.',
   E'Iglesia virreinal de piedra en el Jr. Bellido, centro histórico de Ayacucho. Forma parte del recorrido de templos coloniales de la ciudad.\n\nUbicación: OpenStreetMap.',
   'Ayacucho', -13.15847, -74.22544, 'BAJA',
   '/images/atractivos/templo-de-santo-domingo.webp', 'Foto: Santiagostucchi, CC BY-SA 4.0 (Wikimedia Commons)'),
  ('historico', 'Arco del Triunfo', 'arco-del-triunfo',
   'Arco monumental del centro histórico de Huamanga, uno de los íconos de la ciudad.',
   E'Arco ubicado junto al Portal Constitución, en el centro histórico de Ayacucho.\n\nUbicación: OpenStreetMap.',
   'Ayacucho', -13.16316, -74.22700, 'BAJA',
   '/images/atractivos/arco-del-triunfo.webp', 'Foto: Johnattan Rupire, CC BY-SA 4.0 (Wikimedia Commons)'),
  ('historico', 'Museo de la Memoria "Para que no se repita"', 'museo-de-la-memoria-anfasep',
   'Museo de la Asociación Nacional de Familiares de Secuestrados, Detenidos y Desaparecidos del Perú (ANFASEP).',
   E'Espacio de memoria sobre el periodo de violencia de 1980 a 2000 en Ayacucho, gestionado por ANFASEP. Se recomienda una visita respetuosa.\n\nUbicación: OpenStreetMap.',
   'Ayacucho', -13.14982, -74.22800, 'BAJA',
   '/images/atractivos/museo-de-la-memoria-anfasep.webp', 'Foto: Shapiroh, CC BY-SA 3.0 (Wikimedia Commons)'),
  ('artesanal', 'Pueblo artesanal de Quinua', 'pueblo-artesanal-de-quinua',
   'Pueblo de ceramistas junto al Santuario de la Pampa de Ayacucho, famoso por sus iglesias y toritos de barro.',
   E'Pueblo del distrito de Quinua, a pocos minutos de la Pampa de Ayacucho, con talleres de cerámica tradicional.\n\nUbicación: OpenStreetMap.',
   'Quinua', -13.04899, -74.13932, 'BAJA',
   '/images/atractivos/pueblo-artesanal-de-quinua.webp', 'Foto: Randal Sheppard, CC BY-SA 2.0 (Wikimedia Commons)'),
  ('natural', 'Cañones de Qorihuillca', 'canones-de-qorihuillca',
   'Cañones estrechos de roca cerca de la ciudad de Huamanga, para caminatas cortas.',
   E'Formaciones rocosas con pasajes estrechos al oeste de la ciudad de Ayacucho. Se recomienda ir con guía y calzado de caminata.\n\nUbicación: OpenStreetMap.',
   'Ayacucho', -13.14089, -74.24826, 'MEDIA',
   '/images/atractivos/canones-de-qorihuillca.webp', 'Foto: Morales Cynthia, CC BY-SA 4.0 (Wikimedia Commons)'),
  ('natural', 'Catarata de Pumapaqcha', 'catarata-de-pumapaqcha',
   'Caída de agua en el distrito de Los Morochucos, provincia de Cangallo.',
   E'Catarata en la comunidad de Condorccocha, distrito de Los Morochucos (Cangallo).\n\nUbicación: OpenStreetMap.',
   'Los Morochucos', -13.45111, -74.21145, 'MEDIA', null, null),
  ('natural', 'Bosque de Puyas de Raimondi de Titankayocc', 'bosque-de-puyas-de-titankayocc',
   'Área de Conservación Regional con uno de los bosques de Puya raimondii más importantes del Perú.',
   E'Área de Conservación Regional creada por Decreto Supremo N.° 023-2010-MINAM, en el distrito de Vischongo, entre unos 3 250 y 4 250 m s. n. m.\n\nFuentes: Decreto Supremo N.° 023-2010-MINAM; Wikipedia (Titankayuq). Ubicación: OpenStreetMap.',
   'Vischongo', -13.55026, -73.98948, 'MEDIA',
   '/images/atractivos/bosque-de-puyas-de-titankayocc.webp', 'Foto: Pepe Roque, CC BY-SA 3.0 (Wikimedia Commons). Puya raimondii en Ayacucho.'),
  ('arqueologico', 'Intihuatana y Laguna de Pomacocha', 'intihuatana-y-laguna-pomacocha',
   'Complejo inca junto a la laguna de Pomacocha, en Vischongo; Patrimonio Cultural de la Nación.',
   E'Sitio inca con recintos, baños y muros de piedra labrada a orillas de la laguna de Pomacocha, distrito de Vischongo. Declarado Patrimonio Cultural de la Nación en 2001.\n\nFuentes: Wikipedia (Inti Watana, Ayacucho). Ubicación: OpenStreetMap.',
   'Vischongo', -13.59673, -74.01448, 'MEDIA',
   '/images/atractivos/intihuatana-y-laguna-pomacocha.webp', 'Foto: AgainErick, CC BY-SA 3.0 (Wikimedia Commons)'),
  ('artesanal', 'Sarhua y sus tablas pintadas', 'sarhua-tablas-pintadas',
   'Comunidad de Víctor Fajardo cuyas tablas pintadas son Patrimonio Cultural de la Nación.',
   E'Las Tablas de Sarhua fueron declaradas Patrimonio Cultural de la Nación por la Resolución Viceministerial N.° 197-2018-VMPCIC/MC. Tradicionalmente se regala una tabla pintada con la historia de la familia al terminar una casa nueva.\n\nFuentes: Agencia Andina; El Peruano. Ubicación: OpenStreetMap.',
   'Sarhua', -13.67291, -74.31987, 'MEDIA',
   '/images/atractivos/sarhua-tablas-pintadas.webp', 'Foto: Odelon, CC BY-SA 3.0 (Wikimedia Commons)'),
  ('natural', 'Andamarca y el Valle del Sondondo', 'valle-del-sondondo-andamarca',
   'Paisaje de andenes en uso y mirador de cóndores en la provincia de Lucanas.',
   E'El Valle del Sondondo es una de las áreas con mayor superficie de andenes en uso del país. Desde Andamarca se accede a miradores de cóndores.\n\nFuentes: Ministerio de Cultura; Actualidad Ambiental; estudios de la PUCP. Ubicación: OpenStreetMap.',
   'Carmen Salcedo', -14.38757, -73.96200, 'MEDIA', null, null),
  ('natural', 'Lago Parinacochas', 'lago-parinacochas',
   'Lago altoandino de la provincia de Parinacochas, refugio de flamencos (parihuanas).',
   E'Lago a unos 3 200 m s. n. m. conocido como refugio de flamencos andinos, con vista al volcán Sara Sara.\n\nFuentes: estudio de flora de la laguna de Parinacochas (UNMSM); Agencia Andina. Ubicación: OpenStreetMap.',
   'Puyusca', -15.29302, -73.69047, 'MEDIA',
   '/images/atractivos/lago-parinacochas.webp', 'Foto: Pierre-Olivier Combelles, CC BY 3.0 (Wikimedia Commons)'),
  ('natural', 'Volcán Sara Sara', 'volcan-sara-sara',
   'Volcán nevado de más de 5 000 m, en el sur de la región.',
   E'Volcán de la provincia de Parinacochas, visible desde el Lago Parinacochas. Ascenso solo para montañistas con equipo y guía.\n\nUbicación: OpenStreetMap.',
   'Puyusca', -15.32358, -73.45030, 'ALTA',
   '/images/atractivos/volcan-sara-sara.webp', 'Foto: Edubucher, CC BY-SA 4.0 (Wikimedia Commons)')
) as v(cat, name, slug, summary, description, district, lat, lng, difficulty, cover, credit)
join public.categories c on c.scope = 'ATTRACTION' and c.slug = v.cat
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Datos de viaje para todos los atractivos (OSRM + SRTM, ver encabezado)
-- ---------------------------------------------------------------------
update public.attractions a
set province = v.province, altitude_m = v.alt, road_km = v.km, road_minutes = v.mins,
    best_season = v.season, visit_duration = v.duration
from (values
  ('plaza-mayor-de-huamanga', 'Huamanga', 2748, 0.0, 0, 'Todo el año', '1 a 2 horas'),
  ('catedral-de-ayacucho', 'Huamanga', 2748, 0.0, 0, 'Todo el año', '1 hora'),
  ('barrio-de-santa-ana', 'Huamanga', 2804, 1.8, 5, 'Todo el año', '2 horas'),
  ('mirador-de-acuchimay', 'Huamanga', 2863, 2.9, 7, 'Todo el año', '1 hora'),
  ('museo-hipolito-unanue', 'Huamanga', 2784, 1.8, 4, 'Todo el año', '1 a 2 horas'),
  ('templo-de-santo-domingo', 'Huamanga', 2753, 0.4, 1, 'Todo el año', '30 minutos'),
  ('arco-del-triunfo', 'Huamanga', 2744, 1.7, 5, 'Todo el año', '30 minutos'),
  ('museo-de-la-memoria-anfasep', 'Huamanga', 2782, 1.6, 4, 'Todo el año', '1 a 2 horas'),
  ('canones-de-qorihuillca', 'Huamanga', 3002, 4.8, 13, 'Mayo a octubre (temporada seca)', 'Medio día'),
  ('cueva-de-pikimachay', 'Huamanga', 2931, 23.9, 34, 'Mayo a octubre (temporada seca)', '2 horas'),
  ('complejo-arqueologico-wari', 'Huamanga', 2786, 25.1, 35, 'Mayo a octubre (temporada seca)', 'Medio día'),
  ('santuario-historico-pampa-de-ayacucho', 'Huamanga', 3383, 26.8, 39, 'Mayo a octubre (temporada seca)', 'Medio día'),
  ('pueblo-artesanal-de-quinua', 'Huamanga', 3283, 25.4, 36, 'Todo el año', '2 horas'),
  ('catarata-de-pumapaqcha', 'Cangallo', 3590, 56.0, 71, 'Mayo a octubre (temporada seca)', 'Día completo'),
  ('complejo-arqueologico-de-vilcashuaman', 'Vilcas Huamán', 3477, 106.4, 113, 'Mayo a octubre (temporada seca)', 'Día completo'),
  ('bosque-de-puyas-de-titankayocc', 'Vilcas Huamán', 3982, 97.9, 189, 'Mayo a octubre (temporada seca)', 'Día completo'),
  ('intihuatana-y-laguna-pomacocha', 'Vilcas Huamán', 3337, 86.8, 95, 'Mayo a octubre (temporada seca)', 'Día completo'),
  ('aguas-turquesas-de-millpu', 'Víctor Fajardo', 3766, 125.5, 139, 'Abril a noviembre (evitar lluvias de enero a marzo)', 'Día completo'),
  ('sarhua-tablas-pintadas', 'Víctor Fajardo', 3166, 106.5, 151, 'Mayo a octubre (temporada seca)', 'Día completo'),
  ('valle-del-sondondo-andamarca', 'Lucanas', 3452, 309.2, 290, 'Mayo a octubre (temporada seca)', '2 a 3 días'),
  ('reserva-nacional-pampa-galeras', 'Lucanas', 3982, 373.2, 347, 'Mayo a octubre (temporada seca)', '2 a 3 días'),
  ('lago-parinacochas', 'Parinacochas', 3274, 460.3, 417, 'Mayo a octubre (temporada seca)', '2 a 3 días'),
  ('volcan-sara-sara', 'Parinacochas', 5346, 492.9, 470, 'Mayo a octubre (temporada seca)', '3 días o más')
) as v(slug, province, alt, km, mins, season, duration)
where a.slug = v.slug;

-- Destacado del mes y galerías (las imágenes de Stitch van rotuladas como IA)
update public.attractions set featured = (slug = 'complejo-arqueologico-de-vilcashuaman');

update public.attractions set gallery = '[{"src":"/images/ia-stitch/wari.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"},{"src":"/images/ia-stitch/wari-complejo.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"}]'::jsonb
where slug = 'complejo-arqueologico-wari';
update public.attractions set gallery = '[{"src":"/images/ia-stitch/pampa-obelisco.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"}]'::jsonb
where slug = 'santuario-historico-pampa-de-ayacucho';
update public.attractions set gallery = '[{"src":"/images/ia-stitch/millpu-terrazas.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"}]'::jsonb
where slug = 'aguas-turquesas-de-millpu';
update public.attractions set gallery = '[{"src":"/images/ia-stitch/plaza-mayor.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"}]'::jsonb
where slug = 'plaza-mayor-de-huamanga';
update public.attractions set gallery = '[{"src":"/images/ia-stitch/iglesia-interior.webp","credit":"Imagen ilustrativa generada con IA (Google Stitch)"}]'::jsonb
where slug = 'catedral-de-ayacucho';
update public.attractions set gallery = '[{"src":"/images/atractivos/volcan-sara-sara.webp","credit":"Foto: Edubucher, CC BY-SA 4.0 (Wikimedia Commons)"}]'::jsonb
where slug = 'lago-parinacochas';

-- ---------------------------------------------------------------------
-- Rutas sugeridas (documento de especificación, sección 6). Solo se incluyen
-- las rutas cuyos lugares están verificados en el catálogo.
-- ---------------------------------------------------------------------
insert into public.routes (slug, name, duration, provinces, summary, itinerary, max_altitude_m, best_season, difficulty, attraction_slugs, sort) values
  ('huamanga-monumental-y-artesanal', 'Huamanga monumental y artesanal', '1 día (recorrido urbano)', 'Huamanga',
   'Centro histórico, museos y talleres artesanales sin salir de la ciudad.',
   E'Mañana: Plaza Mayor, Catedral, Templo de Santo Domingo y Arco del Triunfo.\nMediodía: almuerzo de comida ayacuchana en el centro.\nTarde: Museo Hipólito Unanue, talleres del Barrio de Santa Ana y Museo de la Memoria.\nAtardecer: Mirador de Acuchimay.',
   2863, 'Todo el año', 'BAJA',
   '{plaza-mayor-de-huamanga,catedral-de-ayacucho,templo-de-santo-domingo,arco-del-triunfo,museo-hipolito-unanue,barrio-de-santa-ana,museo-de-la-memoria-anfasep,mirador-de-acuchimay}', 1),
  ('imperio-wari-y-santuario-de-quinua', 'Imperio Wari y Santuario de Quinua', '1 día (6 a 7 horas)', 'Huamanga (Pacaycasa y Quinua)',
   'De la cueva de Pikimachay a la capital Wari y la pampa de la Batalla de Ayacucho.',
   E'Mañana: Cueva de Pikimachay y Complejo Arqueológico Wari.\nMediodía: pueblo artesanal de Quinua y sus talleres de cerámica.\nTarde: Santuario Histórico de la Pampa de Ayacucho y su obelisco.',
   3383, 'Mayo a octubre (temporada seca)', 'BAJA',
   '{cueva-de-pikimachay,complejo-arqueologico-wari,pueblo-artesanal-de-quinua,santuario-historico-pampa-de-ayacucho}', 2),
  ('joya-turquesa-de-millpu', 'Joya turquesa de Millpu', '1 día (10 a 12 horas)', 'Huamanga y Víctor Fajardo',
   'Excursión de día completo a las pozas turquesas de Circamarca.',
   E'Salida temprano desde Huamanga hacia Circamarca (unas 2 a 3 horas por carretera).\nCaminata corta hasta las pozas de Millpu.\nAlmuerzo en la comunidad y retorno a Huamanga por la tarde.\nEvitar la temporada de lluvias (enero a marzo).',
   3766, 'Abril a noviembre (evitar lluvias de enero a marzo)', 'MEDIA',
   '{aguas-turquesas-de-millpu}', 3),
  ('imperio-inca-en-vilcashuaman-y-puyas', 'Imperio Inca en Vilcashuamán y puyas', '1 día (11 a 12 horas)', 'Huamanga y Vilcas Huamán',
   'Bosque de puyas de Titankayocc, Intihuatana de Pomacocha y la plaza inca de Vilcashuamán.',
   E'Mañana: Bosque de Puyas de Raimondi de Titankayocc.\nMediodía: Intihuatana y Laguna de Pomacocha en Vischongo.\nTarde: Complejo Arqueológico de Vilcashuamán (ushnu y Templo del Sol).\nRetorno a Huamanga.',
   4250, 'Mayo a octubre (temporada seca)', 'MEDIA',
   '{bosque-de-puyas-de-titankayocc,intihuatana-y-laguna-pomacocha,complejo-arqueologico-de-vilcashuaman}', 4),
  ('cataratas-y-morochucos', 'Catarata de Pumapaqcha y tierra Morochuca', '1 día (9 a 10 horas)', 'Huamanga y Cangallo',
   'Caminata a la catarata de Pumapaqcha en el distrito de Los Morochucos.',
   E'Viaje a Los Morochucos (Cangallo).\nCaminata a la Catarata de Pumapaqcha.\nRetorno a Huamanga por la tarde.',
   3590, 'Mayo a octubre (temporada seca)', 'MEDIA',
   '{catarata-de-pumapaqcha}', 5),
  ('corredor-sur-vicunas-andenes-y-volcan', 'Corredor Sur: vicuñas, andenes y volcán', '3 días / 2 noches', 'Lucanas, Parinacochas',
   'Pampa Galeras, el Valle del Sondondo y el Lago Parinacochas con vista al Sara Sara.',
   E'Día 1: Reserva Nacional Pampa Galeras (avistamiento de vicuñas) y noche en Puquio.\nDía 2: Valle del Sondondo y los andenes de Andamarca.\nDía 3: Lago Parinacochas y vista del volcán Sara Sara.',
   4150, 'Mayo a octubre (temporada seca)', 'ALTA',
   '{reserva-nacional-pampa-galeras,valle-del-sondondo-andamarca,lago-parinacochas,volcan-sara-sara}', 6)
on conflict (slug) do nothing;
