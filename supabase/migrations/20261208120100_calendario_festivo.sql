-- =====================================================================
-- Calendario festivo de Ayacucho (documento de especificación, secciones 3.3 y 5).
-- Eventos de todo el día (00:00–23:59, hora de Lima): el programa y los horarios
-- se confirman cada año con la municipalidad o la DIRCETUR.
-- Fechas fijas por calendario litúrgico o tradición; las móviles se calcularon:
--   Pascua 2027 = 28 de marzo → Semana Santa 21–28 de marzo;
--   Miércoles de Ceniza 2027 = 10 de febrero → carnaval 6–9 de febrero.
-- No se afirma ninguna declaratoria que no esté verificada.
-- =====================================================================

insert into public.events (category, title, slug, description, starts_at, ends_at, venue, province, latitude, longitude, status)
select v.cat, v.title, v.slug,
       v.description || E'\n\nFecha según el calendario festivo tradicional de Ayacucho. Confirma el programa con la municipalidad o la DIRCETUR antes de viajar.',
       (v.dia || ' 00:00:00-05')::timestamptz, (coalesce(v.hasta, v.dia) || ' 23:59:00-05')::timestamptz,
       v.venue, v.province, v.lat, v.lng, 'PUBLICADO'
from (values
  ('FESTIVIDAD', 'Navidad ayacuchana: huaylías y pastores', 'navidad-ayacuchana-2026',
   'Danzas navideñas de zapateo (huaylías), pastoras y contrapunto de violines y arpas en las plazas.',
   '2026-12-25', null, 'Plaza Mayor de Huamanga y plazas de la región', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Bajada de Reyes y adoración del Niño', 'bajada-de-reyes-2027',
   'Comparsas de pastores, huaylías y visitas a los nacimientos tradicionales.',
   '2027-01-06', null, 'Huamanga y Huanta', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Virgen de la Candelaria', 'virgen-de-la-candelaria-2027',
   'Procesión, bandas de músicos y quema de castillos en honor a la Virgen de la Candelaria.',
   '2027-02-02', null, 'Huamanga', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVAL', 'Carnaval Ayacuchano', 'carnaval-ayacuchano-2027',
   'Comparsas con música, coplas y danzas del carnaval ayacuchano. Fecha móvil: se celebra antes del Miércoles de Ceniza.',
   '2027-02-06', '2027-02-09', 'Huamanga', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Semana Santa de Ayacucho', 'semana-santa-ayacucho-2027',
   'Principal festividad religiosa de la región, con procesiones y alfombras de flores en el centro histórico. Declarada Patrimonio Cultural de la Nación (Resolución Viceministerial N.° 000226-2022-VMPCIC/MC). Fecha móvil: del Domingo de Ramos al Domingo de Pascua.',
   '2027-03-21', '2027-03-28', 'Centro histórico de Huamanga', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Fiesta de las Cruces', 'fiesta-de-las-cruces-2027',
   'Descenso y veneración de las cruces de los cerros, con música de arpa y violín.',
   '2027-05-03', null, 'Diversas provincias de la región', 'Varias provincias', -13.16086, -74.22514),
  ('CULTURA', 'Chaccu de vicuñas en Pampa Galeras', 'chaccu-pampa-galeras-2027',
   'Captura, esquila y liberación comunitaria de vicuñas en la Reserva Nacional Pampa Galeras. Fecha referencial: confirma con la reserva.',
   '2027-06-24', null, 'Reserva Nacional Pampa Galeras', 'Lucanas', -14.70219, -74.36632),
  ('FESTIVIDAD', 'Santa Rosa de Lima', 'santa-rosa-de-lima-2027',
   'Celebraciones patronales con danzas, ferias y gastronomía en varias provincias.',
   '2027-08-30', null, 'Diversas provincias de la región', 'Varias provincias', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Virgen de Cocharcas', 'virgen-de-cocharcas-2027',
   'Peregrinaciones religiosas, ferias y presentaciones artísticas.',
   '2027-09-08', null, 'Huamanga y otras provincias', 'Huamanga', -13.16086, -74.22514),
  ('FESTIVIDAD', 'Señor de Quinuapata', 'senor-de-quinuapata-2027',
   'Festividad religiosa del barrio de Quinuapata, con alfombras florales y feria artesanal.',
   '2027-09-14', null, 'Barrio de Quinuapata, Huamanga', 'Huamanga', -13.16086, -74.22514),
  ('CULTURA', 'Día de Todos los Santos', 'todos-los-santos-2027',
   'Tantawawas, panes tradicionales y visitas familiares a los cementerios.',
   '2027-11-01', null, 'Toda la región', 'Varias provincias', -13.16086, -74.22514),
  ('CULTURA', 'Escenificación de la Batalla de Ayacucho', 'escenificacion-batalla-de-ayacucho-2027',
   'Conmemoración anual de la Batalla de Ayacucho (9 de diciembre de 1824) en el Santuario Histórico de la Pampa de Ayacucho.',
   '2027-12-09', null, 'Santuario Histórico de la Pampa de Ayacucho, Quinua', 'Huamanga', -13.04278, -74.13083)
) as v(cat, title, slug, description, dia, hasta, venue, province, lat, lng)
on conflict (slug) do nothing;

update public.events set province = 'Huamanga' where slug = 'escenificacion-batalla-de-ayacucho-2026' and province is null;
