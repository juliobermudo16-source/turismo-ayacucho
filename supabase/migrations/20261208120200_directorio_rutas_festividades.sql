-- =====================================================================
-- Complementos del documento de especificación (pantallas de Stitch):
-- 1. Tipo de prestador MERCADO.
-- 2. Establecimientos confirmados en OpenStreetMap (sin datos personales).
-- 3. Rutas 5 y 7, marcadas como referenciales: sus lugares aún no tienen ficha verificada.
-- 4. Festividades adicionales con fecha referencial.
-- =====================================================================

alter table public.providers drop constraint if exists providers_type_check;
alter table public.providers add constraint providers_type_check check (type in (
  'HOTEL', 'HOSTAL', 'ALOJAMIENTO', 'RESTAURANTE', 'MERCADO', 'AGENCIA', 'GUIA',
  'TRANSPORTE', 'ARTESANO', 'OPERADOR', 'CENTRO_RECREATIVO', 'OTRO'));

insert into public.providers (type, trade_name, slug, description, address, district, latitude, longitude, status)
values
  ('MERCADO', 'Mercado Nery García Zárate', 'mercado-nery-garcia-zarate-ayacucho',
   'Mercado de abastos de Huamanga con productos de sierra y selva, tubérculos nativos y comedores. Ubicación: OpenStreetMap.',
   'Av. Simón Bolívar, Huamanga', 'AYACUCHO', -13.14956, -74.23007, 'ACTIVO'),
  ('RESTAURANTE', 'Sukre', 'sukre-restaurante-ayacucho',
   'Restaurante del Portal Constitución, frente a la Plaza Mayor de Huamanga. Ubicación: OpenStreetMap. Horarios y carta: consultar con el establecimiento.',
   'Portal Constitución, Plaza Mayor de Huamanga', 'AYACUCHO', -13.16045, -74.22644, 'ACTIVO')
on conflict (slug) do nothing;

alter table public.routes add column if not exists referencial boolean not null default false;

insert into public.routes (slug, name, duration, provinces, summary, itinerary, max_altitude_m, best_season, difficulty, attraction_slugs, sort, referencial) values
  ('esmeralda-de-los-andes-y-lagunas', 'Esmeralda de los Andes y lagunas', '1 día (8 a 9 horas)', 'Huamanga y Huanta',
   'Lagunas altoandinas de Razuhuillca, el valle de Luricocha y la ciudad de Huanta.',
   E'Mañana: ascenso a las lagunas de Razuhuillca.\nMediodía: valle de Luricocha, con frutales y macerados artesanales.\nTarde: Plaza de Armas de Huanta y mirador de la ciudad.',
   4300, 'Mayo a octubre (temporada seca)', 'ALTA', '{}', 7, true),
  ('selva-alta-y-ruta-del-cacao', 'Selva alta y ruta del cacao (VRAEM)', '2 días / 1 noche', 'Huanta y La Mar',
   'Descenso a la ceja de selva de La Mar: cataratas, río Apurímac, cacao y café.',
   E'Día 1: cruce de la cordillera por Tambo y descenso a San Francisco (Ayna); cataratas y mirador del río Apurímac.\nDía 2: fincas de cacao y café de especialidad, y retorno a Huamanga.',
   650, 'Todo el año (lluvioso de diciembre a marzo)', 'MEDIA', '{}', 8, true)
on conflict (slug) do nothing;

insert into public.events (category, title, slug, description, starts_at, ends_at, venue, province, latitude, longitude, status)
select v.cat, v.title, v.slug,
       v.description || E'\n\nFecha referencial según el calendario festivo del documento de especificación de la plataforma. Confirma el programa con la municipalidad o la DIRCETUR antes de viajar.',
       (v.dia || ' 00:00:00-05')::timestamptz, (coalesce(v.hasta, v.dia) || ' 23:59:00-05')::timestamptz,
       v.venue, v.province, v.lat, v.lng, 'PUBLICADO'
from (values
  ('CULTURA', 'Inti Raymi en Vilcashuamán', 'inti-raymi-vilcashuaman-2027',
   'Escenificación incaica en el complejo arqueológico de Vilcashuamán, con participación de comunidades locales.',
   '2027-06-24', null, 'Complejo Arqueológico de Vilcashuamán', 'Vilcas Huamán', -13.65311, -73.95396),
  ('FERIA', 'Feria Agropecuaria de Canaán', 'feria-agropecuaria-canaan-2027',
   'Exposición regional ganadera, artesanal y agroindustrial, con festivales musicales.',
   '2027-07-28', '2027-07-29', 'Canaán, Andrés Avelino Cáceres Dorregaray', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Virgen de las Nieves', 'virgen-de-las-nieves-2027',
   'Danzas tradicionales, bandas y ferias patronales en el sur ayacuchano.',
   '2027-08-05', null, 'Coracora y Pausa', 'Parinacochas', -14.80235, -73.78265),
  ('CULTURA', 'Danza de Tijeras (Atipanakuy)', 'danza-de-tijeras-2027',
   'Competencias rituales de danzantes de tijeras con arpa y violín.',
   '2027-08-24', '2027-08-30', 'Lucanas y Sucre', 'Lucanas', -14.68563, -73.99439)
) as v(cat, title, slug, description, dia, hasta, venue, province, lat, lng)
on conflict (slug) do nothing;
