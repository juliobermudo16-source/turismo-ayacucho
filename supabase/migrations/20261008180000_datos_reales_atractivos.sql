-- =====================================================================
-- Datos reales de atractivos (reemplaza coordenadas y textos estimados).
-- Fuentes: ver docs/FUENTES.md (Wikipedia en español/inglés, Wikimedia Commons).
-- Regla: solo se PUBLICA lo que tiene coordenadas y foto verificadas.
-- Lo que no se pudo verificar queda en BORRADOR; sin horarios ni precios.
-- =====================================================================

alter table public.attractions add column if not exists cover_credit text;

-- Ya no se muestra una dificultad que no fue verificada con fuentes
update public.attractions set difficulty = null;

-- 1. Plaza Mayor de Huamanga (coordenadas: geoetiqueta de la foto en Commons)
update public.attractions set
  name = 'Plaza Mayor de Huamanga',
  summary = 'Corazón del centro histórico de Huamanga, rodeado de edificaciones coloniales con portales.',
  description = 'Plaza Mayor de la ciudad de Huamanga, en el centro histórico de Ayacucho. Sus portales se construyeron en las primeras décadas del siglo XVIII y en uno de sus costados se encuentra la Catedral.',
  history = 'La primera plaza española fue la Plaza Mayor Santa Ana, después llamada Plaza Jerusalén. El centro urbano se trasladó gradualmente a la plaza actual.',
  district = 'Ayacucho',
  latitude = -13.16086, longitude = -74.22514,
  cover_image_url = '/images/atractivos/plaza-mayor-huamanga.jpg',
  cover_credit = 'Foto: Eduardo Zambrano (EduardoZambrano), Wikimedia Commons, CC BY-SA 2.0',
  status = 'PUBLICADO', published_at = coalesce(published_at, now())
where slug = 'plaza-mayor-de-huamanga';

-- 2. Complejo Arqueológico de Vilcashuamán (coordenadas de la localidad, según Wikipedia)
--    PENDIENTE: confirmar la posición exacta de las ruinas.
update public.attractions set
  name = 'Complejo Arqueológico de Vilcashuamán',
  summary = 'Centro administrativo inca con el Templo del Sol y un ushnu, en la provincia de Vilcas Huamán.',
  description = 'Centro inca establecido tras la conquista de los chankas y pocras. Su plaza central, donde se realizaban ceremonias, está rodeada por el Templo del Sol y el ushnu. Los cronistas estiman que llegó a tener unos 40 000 habitantes.',
  history = 'El ushnu es una pirámide truncada a la que se accede por una puerta de doble jamba. En su plataforma superior se conserva una piedra tallada conocida como el "Asiento del Inca", que según se informa estuvo cubierta de láminas de oro.',
  district = 'Vilcas Huamán',
  latitude = -13.65311, longitude = -73.95396,
  cover_image_url = '/images/atractivos/vilcashuaman-plaza.jpg',
  cover_credit = 'Foto: Rodtru, Wikimedia Commons, CC BY-SA 4.0',
  status = 'PUBLICADO', published_at = coalesce(published_at, now())
where slug = 'complejo-arqueologico-de-vilcashuaman';

-- 3. Santuario Histórico Pampa de Ayacucho (centro del santuario, según Wikipedia en inglés)
update public.attractions set
  name = 'Santuario Histórico Pampa de Ayacucho',
  summary = 'Escenario de la Batalla de Ayacucho (9 de diciembre de 1824), con el obelisco conmemorativo.',
  description = 'Santuario histórico creado en 1980 (Decreto Supremo N.º 119-80-AA) para proteger el lugar de la batalla. Ocupa unas 300 hectáreas, a unos 15 km al noreste de la ciudad de Ayacucho, a 3396 m s. n. m.',
  history = 'La Batalla de Ayacucho fue decisiva en la independencia sudamericana. El obelisco del santuario mide 44 metros de altura.',
  district = 'Quinua',
  latitude = -13.04278, longitude = -74.13083,
  cover_image_url = '/images/atractivos/pampa-quinua-panoramica.jpg',
  cover_credit = 'Foto: Eder (WSWE), Wikimedia Commons, CC BY-SA 4.0',
  status = 'PUBLICADO', published_at = coalesce(published_at, now())
where slug = 'santuario-historico-pampa-de-ayacucho';

-- 4. Complejo Arqueológico Wari: tiene foto, pero NO coordenadas verificadas.
--    Queda en BORRADOR hasta confirmar la ubicación exacta.
update public.attractions set
  name = 'Complejo Arqueológico Wari',
  summary = 'Capital del Estado Wari, a unos 11 km al noreste de la ciudad de Ayacucho.',
  description = 'Vegachayoq Moqo es una de las áreas ceremoniales más importantes del Complejo Arqueológico Wari. La cultura Wari se desarrolló entre aproximadamente los siglos VI y XII d. C. (las fechas varían según la fuente).',
  district = 'Quinua',
  cover_image_url = '/images/atractivos/wari-vegachayoq-moqo.jpg',
  cover_credit = 'Foto: Rodrigo Alomía Díaz (Rodrigoalomia), Wikimedia Commons, CC BY-SA 4.0',
  status = 'BORRADOR', published_at = null
where slug = 'complejo-arqueologico-wari';

-- 5. Catedral: sin foto ni coordenadas verificadas -> BORRADOR
update public.attractions set
  summary = 'Templo colonial de la ciudad de Huamanga, construido entre 1632 y 1672.',
  description = 'Catedral de Huamanga (Ayacucho). Su construcción se inició en 1632 y la consagró el obispo Cristóbal de Castilla y Zamora en 1672.',
  status = 'BORRADOR', published_at = null
where slug = 'catedral-de-ayacucho';

-- 6. Barrio de Santa Ana: sin foto ni ubicación verificada -> BORRADOR
update public.attractions set
  summary = 'Barrio tradicional de Huamanga, conocido por sus trabajos en filigrana.',
  description = 'Barrio que fue sede de la primera plaza mayor española (Plaza Mayor Santa Ana). Es conocido por el trabajo en filigrana.',
  status = 'BORRADOR', published_at = null
where slug = 'barrio-de-santa-ana';
