-- =====================================================================
-- Más atractivos reales de Ayacucho, con coordenadas verificadas.
-- Coordenadas: OpenStreetMap (Nominatim), contrastadas con Wikipedia o fuentes oficiales.
-- Las imágenes de Stitch son ilustraciones generadas con IA y se indican así en cover_credit.
-- =====================================================================

insert into public.attractions (category_id, name, slug, summary, description, district, latitude, longitude, difficulty, cover_image_url, cover_credit, schedule, status, published_at)
select c.id, v.name, v.slug, v.summary, v.description, v.district, v.lat, v.lng, v.difficulty, v.cover, v.credit, v.schedule, 'PUBLICADO', now()
from (values
  ('natural', 'Aguas Turquesas de Millpu', 'aguas-turquesas-de-millpu',
   'Cadena de pozas de agua turquesa en un cañón rocoso, en la comunidad de Circamarca, a más de 3 600 m s. n. m.',
   E'Conjunto de pozas naturales de color turquesa en un cañón de la comunidad de Circamarca, distrito de Huancaraylla, provincia de Víctor Fajardo. Se llega en vehículo hasta Circamarca y luego a pie.\n\nFuentes: Ordenanza Regional N.° 004-2026-GRA/CR (Gobierno Regional de Ayacucho); Agencia Andina. Coordenadas: OpenStreetMap.',
   'Huancaraylla', -13.7503, -74.13188, 'MEDIA',
   '/images/ia-stitch/millpu.webp', 'Imagen ilustrativa generada con IA (Google Stitch); no es una fotografía del lugar.', null),

  ('arqueologico', 'Cueva de Pikimachay', 'cueva-de-pikimachay',
   'Cueva del cerro Allqowilka con evidencias de ocupación humana muy temprana en los Andes; Patrimonio Cultural de la Nación.',
   E'Sitio arqueológico ubicado en el distrito de Pacaycasa, provincia de Huamanga. La cueva mide aproximadamente 24 m de ancho y 12 m de alto.\n\nFuentes: Ministerio de Cultura (vía Agencia Andina); Boletín de Arqueología PUCP. Coordenadas: OpenStreetMap, coinciden con Wikipedia.',
   'Pacaycasa', -13.03862, -74.22838, 'MEDIA', null, null, null),

  ('natural', 'Reserva Nacional Pampa Galeras Bárbara D''Achille', 'reserva-nacional-pampa-galeras',
   'Área natural protegida para la conservación de la vicuña, en las punas de la provincia de Lucanas.',
   E'Reserva nacional en la provincia de Lucanas, con pampas de altura de aproximadamente 3 850 a 4 150 m s. n. m.\n\nFuentes: Plan Maestro de la Reserva Nacional Pampa Galeras Bárbara D''Achille (SINIA - MINAM). Coordenadas: OpenStreetMap.',
   'Lucanas', -14.70219, -74.36632, 'MEDIA', null, null, null),

  ('historico', 'Museo Histórico Regional Hipólito Unanue', 'museo-hipolito-unanue',
   'Museo regional con colecciones arqueológicas e históricas de Ayacucho, en la ciudad de Huamanga.',
   E'Museo ubicado en la Av. Independencia N.° 502, Huamanga.\n\nFuente: Ministerio de Cultura (Rutas interregionales de museos). Coordenadas: OpenStreetMap.',
   'Ayacucho', -13.14745, -74.22305, 'BAJA', null, null, 'Martes a domingo, de 9:00 a 17:00 (según el Ministerio de Cultura).'),

  ('natural', 'Mirador de Acuchimay', 'mirador-de-acuchimay',
   'Mirador en el cerro Acuchimay con vista panorámica de la ciudad de Huamanga.',
   E'Mirador en el cerro Acuchimay, distrito de Carmen Alto, al sur del centro de Huamanga.\n\nCoordenadas: OpenStreetMap (punto cercano al límite con San Juan Bautista).',
   'Carmen Alto', -13.17139, -74.22159, 'BAJA', null, null, null)
) as v(cat, name, slug, summary, description, district, lat, lng, difficulty, cover, credit, schedule)
join public.categories c on c.scope = 'ATTRACTION' and c.slug = v.cat
on conflict (slug) do nothing;

-- Barrio de Santa Ana: ya existía como borrador. Se completa con coordenadas verificadas y se publica.
update public.attractions
set latitude = -13.16936,
    longitude = -74.23227,
    cover_image_url = '/images/ia-stitch/taller-santa-ana.webp',
    cover_credit = 'Imagen ilustrativa generada con IA (Google Stitch); no es una fotografía del lugar.',
    description = E'Barrio tradicional de Huamanga conocido por sus talleres de tejido y artesanía.\n\nCoordenadas: OpenStreetMap.',
    status = 'PUBLICADO',
    published_at = coalesce(published_at, now())
where slug = 'barrio-de-santa-ana';
