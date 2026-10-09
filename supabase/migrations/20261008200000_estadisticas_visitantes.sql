-- =====================================================================
-- Estadísticas de visitantes por recurso y mes (reemplaza la tabla de demostración).
-- Lectura pública; escritura solo con statistics.manage; todo queda en auditoría.
-- =====================================================================

drop table if exists public.visitor_stats;

create table public.estadisticas_visitantes (
  id bigint generated always as identity primary key,
  recurso text not null check (char_length(recurso) between 3 and 120),
  anio smallint not null check (anio between 2000 and 2100),
  mes smallint not null check (mes between 1 and 12),
  local_count integer not null default 0 check (local_count >= 0),
  exonerados integer not null default 0 check (exonerados >= 0),
  nacionales integer not null default 0 check (nacionales >= 0),
  extranjeros integer not null default 0 check (extranjeros >= 0),
  total integer generated always as (local_count + exonerados + nacionales + extranjeros) stored,
  fuente text not null check (char_length(fuente) between 3 and 300),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recurso, anio, mes)
);
create index estadisticas_anio_idx on public.estadisticas_visitantes(anio);

create trigger estadisticas_updated_at before update on public.estadisticas_visitantes
  for each row execute function public.set_updated_at();

create trigger estadisticas_audit after insert or update or delete on public.estadisticas_visitantes
  for each row execute function public.audit_trigger();

alter table public.estadisticas_visitantes enable row level security;

create policy "estadisticas: lectura pública" on public.estadisticas_visitantes
  for select to anon, authenticated using (true);
create policy "estadisticas: statistics.manage escribe" on public.estadisticas_visitantes
  for all to authenticated
  using ((select public.has_permission('statistics.manage')))
  with check ((select public.has_permission('statistics.manage')));

-- Datos reales 2026 (enero a julio) de la DIRCETUR Ayacucho y MINCETUR. Ver docs/FUENTES.md.
insert into public.estadisticas_visitantes (recurso, anio, mes, local_count, exonerados, nacionales, extranjeros, fuente) values
  ('Santuario Pampa de Ayacucho', 2026, 1, 0, 0, 16977, 155, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 2, 1986, 669, 25664, 484, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 3, 0, 0, 10152, 248, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 4, 0, 0, 23763, 139, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 5, 0, 0, 13617, 124, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 6, 0, 0, 11432, 236, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Santuario Pampa de Ayacucho', 2026, 7, 0, 0, 21051, 140, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja PAMPA DE AYACUCHO'),
  ('Occochaca (Huanta)', 2026, 1, 124, 0, 649, 2, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 2, 197, 0, 716, 6, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 3, 60, 0, 119, 0, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 4, 371, 0, 729, 21, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 5, 162, 0, 745, 7, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 6, 135, 0, 667, 4, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Occochaca (Huanta)', 2026, 7, 231, 0, 942, 15, 'DIRCETUR-DT, Excel ESTADISTICA DE RECURSOS TURISTICOS 2024, hoja OCCOCHACA'),
  ('Galeras Pampa', 2026, 1, 0, 0, 140, 18, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 2, 0, 0, 129, 4, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 3, 0, 0, 112, 1, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 4, 0, 0, 180, 7, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 5, 0, 0, 167, 10, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 6, 0, 0, 331, 21, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024'),
  ('Galeras Pampa', 2026, 7, 0, 0, 252, 3, 'MINCETUR, hoja galeras pampa del Excel ESTADISTICA DE RECURSOS TURISTICOS 2024');
