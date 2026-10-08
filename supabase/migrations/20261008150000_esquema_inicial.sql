-- =====================================================================
-- Plataforma Turística — Esquema inicial (MVP)
-- Spec: specs/001-mvp-plataforma-turistica/spec.md
-- =====================================================================

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- RBAC: roles, permisos, perfiles
-- ---------------------------------------------------------------------
create table public.roles (
  code text primary key,
  name text not null
);

create table public.permissions (
  code text primary key check (code ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.role_permissions (
  role_code text not null references public.roles(code) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  primary key (role_code, permission_code)
);
create index role_permissions_permission_idx on public.role_permissions(permission_code);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role_code text not null default 'TURISTA' references public.roles(code),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role_code);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ¿El usuario actual tiene el permiso? Base de toda la autorización (RLS + triggers).
create or replace function public.has_permission(p text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles pr
    join public.role_permissions rp on rp.role_code = pr.role_code
    where pr.id = (select auth.uid()) and rp.permission_code = p
  );
$$;
revoke execute on function public.has_permission(text) from public;
grant execute on function public.has_permission(text) to anon, authenticated;

-- Perfil automático al registrarse (rol TURISTA). Los roles internos los asigna un SUPER_ADMIN.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------
create table public.categories (
  id bigint generated always as identity primary key,
  scope text not null check (scope in ('ATTRACTION')),
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  unique (scope, slug)
);

-- ---------------------------------------------------------------------
-- Atractivos turísticos
-- ---------------------------------------------------------------------
create table public.attractions (
  id uuid primary key default gen_random_uuid(),
  category_id bigint not null references public.categories(id),
  name text not null check (char_length(name) between 3 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary text check (char_length(summary) <= 300),
  description text,
  history text,
  how_to_get_there text,
  address text,
  district text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  schedule text,
  prices text,
  services text,
  accessibility text,
  difficulty text check (difficulty in ('BAJA', 'MEDIA', 'ALTA')),
  contact text,
  conservation text check (conservation in ('BUENO', 'REGULAR', 'MALO', 'EN_RIESGO')),
  status text not null default 'BORRADOR'
    check (status in ('BORRADOR', 'EN_REVISION', 'PUBLICADO', 'SUSPENDIDO', 'ARCHIVADO')),
  cover_image_url text,
  video_url text,
  published_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index attractions_location_gix on public.attractions using gist (location);
create index attractions_category_idx on public.attractions(category_id);
create index attractions_published_idx on public.attractions(published_at desc)
  where status = 'PUBLICADO' and deleted_at is null;
create trigger attractions_updated_at before update on public.attractions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Prestadores turísticos
-- ---------------------------------------------------------------------
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('HOTEL', 'HOSTAL', 'ALOJAMIENTO', 'RESTAURANTE', 'AGENCIA', 'GUIA',
    'TRANSPORTE', 'ARTESANO', 'OPERADOR', 'CENTRO_RECREATIVO', 'OTRO')),
  trade_name text not null check (char_length(trade_name) between 2 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ruc text check (ruc ~ '^(10|15|17|20)[0-9]{9}$'),
  representative text,
  description text,
  address text,
  district text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  phone text,
  email text,
  website text,
  facebook text,
  instagram text,
  services text,
  price_range smallint check (price_range between 1 and 4),
  status text not null default 'REGISTRADO'
    check (status in ('REGISTRADO', 'EN_EVALUACION', 'OBSERVADO', 'APROBADO', 'ACTIVO', 'SUSPENDIDO')),
  status_notes text,
  owner_id uuid references auth.users(id) on delete set null,
  cover_image_url text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint providers_coords_both check ((latitude is null) = (longitude is null))
);
create index providers_location_gix on public.providers using gist (location);
create index providers_active_type_idx on public.providers(type) where status = 'ACTIVO' and deleted_at is null;
create index providers_owner_idx on public.providers(owner_id);
create trigger providers_updated_at before update on public.providers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Eventos
-- ---------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('FESTIVIDAD', 'FERIA', 'FESTIVAL', 'CULTURA', 'DEPORTE',
    'GASTRONOMIA', 'ARTESANIA', 'OTRO')),
  title text not null check (char_length(title) between 3 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  program text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text,
  organizer text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  status text not null default 'BORRADOR' check (status in ('BORRADOR', 'PUBLICADO', 'CANCELADO', 'FINALIZADO')),
  cover_image_url text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint events_dates check (ends_at is null or ends_at >= starts_at),
  constraint events_coords_both check ((latitude is null) = (longitude is null))
);
create index events_location_gix on public.events using gist (location);
create index events_published_idx on public.events(starts_at) where status = 'PUBLICADO' and deleted_at is null;
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Estadísticas de visitantes (agregado mensual)
-- ---------------------------------------------------------------------
create table public.visitor_stats (
  id bigint generated always as identity primary key,
  year smallint not null check (year between 2000 and 2100),
  month smallint not null check (month between 1 and 12),
  national_visitors integer not null default 0 check (national_visitors >= 0),
  foreign_visitors integer not null default 0 check (foreign_visitors >= 0),
  unique (year, month)
);

-- ---------------------------------------------------------------------
-- Auditoría (append-only)
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  user_id uuid,
  user_email text,
  action text not null,
  module text not null,
  record_id text,
  old_values jsonb,
  new_values jsonb,
  ip text,
  user_agent text
);
create index audit_logs_record_idx on public.audit_logs(module, record_id);
create index audit_logs_occurred_idx on public.audit_logs(occurred_at desc);

create or replace function public.audit_trigger()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  hdrs json := nullif(current_setting('request.headers', true), '')::json;
  old_j jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  new_j jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  changed_old jsonb;
  changed_new jsonb;
  act text := tg_op;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(key, old_j -> key), jsonb_object_agg(key, value)
      into changed_old, changed_new
      from jsonb_each(new_j)
      where key not in ('updated_at', 'updated_by') and new_j -> key is distinct from old_j -> key;
    if changed_new is null then
      return new;  -- nada relevante cambió
    end if;
    if changed_new ? 'deleted_at' and new_j ->> 'deleted_at' is not null then
      act := 'DELETE';
    elsif changed_new ? 'status' then
      act := 'STATUS_CHANGE';
    end if;
  else
    changed_old := old_j;
    changed_new := new_j;
  end if;

  insert into public.audit_logs (user_id, user_email, action, module, record_id, old_values, new_values, ip, user_agent)
  values (
    auth.uid(),
    (select email from auth.users where id = auth.uid()),
    act,
    tg_table_name,
    coalesce(new_j ->> 'id', old_j ->> 'id'),
    changed_old,
    changed_new,
    coalesce(hdrs ->> 'x-client-ip', split_part(hdrs ->> 'x-forwarded-for', ',', 1)),
    coalesce(hdrs ->> 'x-client-ua', hdrs ->> 'user-agent')
  );
  return coalesce(new, old);
end $$;

create or replace function public.audit_logs_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_logs es de solo inserción';
end $$;
create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.audit_logs_immutable();
create trigger audit_logs_no_truncate before truncate on public.audit_logs
  for each statement execute function public.audit_logs_immutable();

create trigger attractions_audit after insert or update or delete on public.attractions
  for each row execute function public.audit_trigger();
create trigger providers_audit after insert or update or delete on public.providers
  for each row execute function public.audit_trigger();
create trigger events_audit after insert or update or delete on public.events
  for each row execute function public.audit_trigger();
create trigger profiles_audit after update on public.profiles
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Reglas de negocio en BD (la autorización no depende de la interfaz)
-- ---------------------------------------------------------------------
create or replace function public.enforce_attraction_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if new.status in ('PUBLICADO', 'SUSPENDIDO', 'ARCHIVADO')
     and (tg_op = 'INSERT' or new.status is distinct from old.status)
     and not public.has_permission('attractions.publish') then
    raise exception 'No tiene permiso para cambiar el estado a %', new.status using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
     and not public.has_permission('attractions.delete') then
    raise exception 'No tiene permiso para eliminar atractivos' using errcode = '42501';
  end if;
  if new.status = 'PUBLICADO' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger attractions_rules before insert or update on public.attractions
  for each row execute function public.enforce_attraction_rules();

-- Máquina de estados de prestadores (spec §RN-03)
create or replace function public.provider_transition_allowed(from_status text, to_status text)
returns boolean language sql immutable set search_path = '' as $$
  select (from_status, to_status) in (
    ('REGISTRADO', 'EN_EVALUACION'),
    ('EN_EVALUACION', 'OBSERVADO'),
    ('EN_EVALUACION', 'APROBADO'),
    ('OBSERVADO', 'EN_EVALUACION'),
    ('APROBADO', 'ACTIVO'),
    ('ACTIVO', 'SUSPENDIDO'),
    ('SUSPENDIDO', 'EN_EVALUACION')
  );
$$;

create or replace function public.enforce_provider_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if tg_op = 'INSERT' and new.status <> 'REGISTRADO' then
    raise exception 'Un prestador nuevo debe iniciar en REGISTRADO' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if not public.has_permission('providers.approve') then
      raise exception 'No tiene permiso para cambiar el estado del prestador' using errcode = '42501';
    end if;
    if not public.provider_transition_allowed(old.status, new.status) then
      raise exception 'Transición no permitida: % → %', old.status, new.status using errcode = '23514';
    end if;
    if new.status in ('OBSERVADO', 'SUSPENDIDO') and coalesce(trim(new.status_notes), '') = '' then
      raise exception 'El motivo es obligatorio para %', new.status using errcode = '23514';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
     and not public.has_permission('providers.delete') then
    raise exception 'No tiene permiso para eliminar prestadores' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger providers_rules before insert or update on public.providers
  for each row execute function public.enforce_provider_rules();

create or replace function public.enforce_event_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
     and not public.has_permission('events.delete') then
    raise exception 'No tiene permiso para eliminar eventos' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger events_rules before insert or update on public.events
  for each row execute function public.enforce_event_rules();

-- Solo quien tiene users.manage cambia roles (evita escalamiento de privilegios)
create or replace function public.enforce_profile_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role_code is distinct from old.role_code and not public.has_permission('users.manage') then
    raise exception 'No tiene permiso para cambiar roles' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_rules before update on public.profiles
  for each row execute function public.enforce_profile_rules();

-- ---------------------------------------------------------------------
-- Consulta geográfica: lugares cercanos (respeta RLS: security invoker)
-- ---------------------------------------------------------------------
create or replace function public.nearby_places(lat double precision, lng double precision, radius_m integer default 5000)
returns table (kind text, id uuid, name text, slug text, latitude double precision, longitude double precision, meters double precision)
language sql stable security invoker set search_path = '' as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography as g
  )
  select 'ATRACTIVO', a.id, a.name, a.slug, a.latitude, a.longitude, extensions.st_distance(a.location, o.g)
    from public.attractions a, origin o
    where a.status = 'PUBLICADO' and a.deleted_at is null and extensions.st_dwithin(a.location, o.g, radius_m)
  union all
  select p.type, p.id, p.trade_name, p.slug, p.latitude, p.longitude, extensions.st_distance(p.location, o.g)
    from public.providers p, origin o
    where p.status = 'ACTIVO' and p.deleted_at is null and extensions.st_dwithin(p.location, o.g, radius_m)
  order by 7
  limit 100;
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.attractions enable row level security;
alter table public.providers enable row level security;
alter table public.events enable row level security;
alter table public.visitor_stats enable row level security;
alter table public.audit_logs enable row level security;

create policy "roles: lectura autenticada" on public.roles for select to authenticated using (true);
create policy "permissions: lectura autenticada" on public.permissions for select to authenticated using (true);
create policy "role_permissions: lectura autenticada" on public.role_permissions for select to authenticated using (true);

create policy "profiles: ver propio o users.view" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_permission('users.view')));
create policy "profiles: users.manage actualiza" on public.profiles for update to authenticated
  using ((select public.has_permission('users.manage')))
  with check ((select public.has_permission('users.manage')));

create policy "categories: lectura pública" on public.categories for select to anon, authenticated using (true);
create policy "categories: catalogs.manage escribe" on public.categories for all to authenticated
  using ((select public.has_permission('catalogs.manage')))
  with check ((select public.has_permission('catalogs.manage')));

create policy "attractions: públicos o attractions.view" on public.attractions for select to anon, authenticated
  using ((status = 'PUBLICADO' and deleted_at is null) or (select public.has_permission('attractions.view')));
create policy "attractions: crear" on public.attractions for insert to authenticated
  with check ((select public.has_permission('attractions.create')));
create policy "attractions: actualizar" on public.attractions for update to authenticated
  using ((select public.has_permission('attractions.update')))
  with check ((select public.has_permission('attractions.update')));

create policy "providers: activos, propios o providers.view" on public.providers for select to anon, authenticated
  using ((status = 'ACTIVO' and deleted_at is null)
         or owner_id = (select auth.uid())
         or (select public.has_permission('providers.view')));
create policy "providers: crear" on public.providers for insert to authenticated
  with check ((select public.has_permission('providers.create')));
create policy "providers: actualizar" on public.providers for update to authenticated
  using ((select public.has_permission('providers.update')) or (select public.has_permission('providers.approve')))
  with check ((select public.has_permission('providers.update')) or (select public.has_permission('providers.approve')));

create policy "events: publicados o events.view" on public.events for select to anon, authenticated
  using ((status in ('PUBLICADO', 'FINALIZADO') and deleted_at is null) or (select public.has_permission('events.view')));
create policy "events: crear" on public.events for insert to authenticated
  with check ((select public.has_permission('events.create')));
create policy "events: actualizar" on public.events for update to authenticated
  using ((select public.has_permission('events.update')))
  with check ((select public.has_permission('events.update')));

create policy "visitor_stats: lectura pública" on public.visitor_stats for select to anon, authenticated using (true);
create policy "visitor_stats: statistics.manage escribe" on public.visitor_stats for all to authenticated
  using ((select public.has_permission('statistics.manage')))
  with check ((select public.has_permission('statistics.manage')));

create policy "audit_logs: audit.view lee" on public.audit_logs for select to authenticated
  using ((select public.has_permission('audit.view')));
-- Sin políticas de insert/update/delete: solo el trigger (security definer) escribe.
revoke insert, update, delete, truncate on public.audit_logs from anon, authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket público de imágenes
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "media: media.manage sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.has_permission('media.manage')));
create policy "media: media.manage actualiza" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.has_permission('media.manage')));
create policy "media: media.manage elimina" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.has_permission('media.manage')));
