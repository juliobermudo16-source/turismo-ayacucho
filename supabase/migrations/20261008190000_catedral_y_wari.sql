-- =====================================================================
-- Catedral y Complejo Wari con coordenadas y foto verificadas.
-- Catedral: coordenadas de la categoría Ayacucho Cathedral (Wikimedia Commons).
-- Wari: coordenadas indicadas por el titular del proyecto (coincide con
--       "a unos 11 km al noreste de Ayacucho" de Wikipedia).
-- Ver docs/FUENTES.md.
-- =====================================================================

update public.attractions set
  name = 'Catedral Basílica de Santa María (Catedral de Ayacucho)',
  summary = 'Catedral barroca de Huamanga, en la Plaza de Armas, construida entre 1632 y 1672.',
  description = 'Catedral Basílica de Santa María, en la Plaza de Armas de la ciudad de Huamanga. Su construcción se inició en 1632 por iniciativa del obispo Francisco Verdugo y fue consagrada en 1672 por el obispo Cristóbal de Castilla y Zamora.',
  history = 'Declarada Patrimonio Histórico Cultural de la Nación en 1972.',
  district = 'Ayacucho',
  latitude = -13.16060, longitude = -74.22470,
  cover_image_url = '/images/atractivos/catedral-ayacucho.jpg',
  cover_credit = 'Foto: Johnattan Rupire (Txolo), Wikimedia Commons, CC BY-SA 4.0',
  status = 'PUBLICADO', published_at = coalesce(published_at, now())
where slug = 'catedral-de-ayacucho';

update public.attractions set
  latitude = -13.061367, longitude = -74.194028,
  status = 'PUBLICADO', published_at = coalesce(published_at, now())
where slug = 'complejo-arqueologico-wari';

select slug, status, latitude, longitude from public.attractions where status = 'PUBLICADO' order by slug;
