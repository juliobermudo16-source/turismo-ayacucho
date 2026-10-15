-- =====================================================================
-- Agregados mensuales de establecimientos de hospedaje (formulario MINCETUR).
-- Solo se guardan totales por año, mes, provincia y tipo. Nunca identificadores
-- de establecimientos. Los grupos con menos de 5 establecimientos se guardan
-- sin cifras (publicable = false), según lib/hospedaje.ts.
-- Lectura pública solo de grupos publicables; escritura con statistics.manage.
-- =====================================================================

create table public.estadisticas_hospedaje (
  id bigint generated always as identity primary key,
  anio smallint not null check (anio between 2000 and 2100),
  mes smallint not null check (mes between 1 and 12),
  provincia text not null check (char_length(provincia) between 2 and 80),
  tipo text not null check (char_length(tipo) between 2 and 40),
  establecimientos integer not null check (establecimientos >= 1),
  publicable boolean not null default false,
  habitaciones_ofertadas integer check (habitaciones_ofertadas >= 0),
  plazas_ofertadas integer check (plazas_ofertadas >= 0),
  habitaciones_ocupadas integer check (habitaciones_ocupadas >= 0),
  arribos integer check (arribos >= 0),
  arribos_extranjeros integer check (arribos_extranjeros >= 0),
  arribos_nacionales integer check (arribos_nacionales >= 0),
  pernoctaciones integer check (pernoctaciones >= 0),
  pernoctaciones_extranjeros integer check (pernoctaciones_extranjeros >= 0),
  pernoctaciones_nacionales integer check (pernoctaciones_nacionales >= 0),
  fuente text not null default 'Formulario mensual MINCETUR (hospedaje)',
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (anio, mes, provincia, tipo),
  -- Un grupo no publicable no puede llevar cifras.
  constraint hospedaje_sin_cifras_si_no_publicable check (
    publicable or (arribos is null and pernoctaciones is null and habitaciones_ofertadas is null)
  )
);
create index estadisticas_hospedaje_anio_idx on public.estadisticas_hospedaje(anio);

create trigger estadisticas_hospedaje_updated_at before update on public.estadisticas_hospedaje
  for each row execute function public.set_updated_at();

create trigger estadisticas_hospedaje_audit after insert or update or delete on public.estadisticas_hospedaje
  for each row execute function public.audit_trigger();

alter table public.estadisticas_hospedaje enable row level security;

create policy "hospedaje: lectura de grupos publicables" on public.estadisticas_hospedaje
  for select to anon, authenticated using (publicable);
create policy "hospedaje: statistics.manage ve todo" on public.estadisticas_hospedaje
  for select to authenticated using ((select public.has_permission('statistics.manage')));
create policy "hospedaje: statistics.manage escribe" on public.estadisticas_hospedaje
  for all to authenticated
  using ((select public.has_permission('statistics.manage')))
  with check ((select public.has_permission('statistics.manage')));
