-- Las comprobaciones de permisos aplican a los roles de la API (anon/authenticated).
-- Las sesiones administrativas de BD (SQL Editor, migraciones: postgres/service_role) quedan exentas
-- de los checks de permiso, pero NO de las reglas de integridad (transiciones de estado).

create or replace function public.is_api_session()
returns boolean language sql stable set search_path = '' as $$
  select current_user in ('anon', 'authenticated');
$$;

create or replace function public.enforce_profile_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  if public.is_api_session() and new.role_code is distinct from old.role_code then
    if not public.has_permission('users.manage') then
      raise exception 'No tiene permiso para cambiar roles' using errcode = '42501';
    end if;
    if new.id = auth.uid() then
      raise exception 'No puede cambiar su propio rol' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create or replace function public.enforce_attraction_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if public.is_api_session() then
    if new.status in ('PUBLICADO', 'SUSPENDIDO', 'ARCHIVADO')
       and (tg_op = 'INSERT' or new.status is distinct from old.status)
       and not public.has_permission('attractions.publish') then
      raise exception 'No tiene permiso para cambiar el estado a %', new.status using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
       and not public.has_permission('attractions.delete') then
      raise exception 'No tiene permiso para eliminar atractivos' using errcode = '42501';
    end if;
  end if;
  if new.status = 'PUBLICADO' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

create or replace function public.enforce_provider_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if tg_op = 'INSERT' and new.status <> 'REGISTRADO' and public.is_api_session() then
    raise exception 'Un prestador nuevo debe iniciar en REGISTRADO' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if public.is_api_session() and not public.has_permission('providers.approve') then
      raise exception 'No tiene permiso para cambiar el estado del prestador' using errcode = '42501';
    end if;
    if not public.provider_transition_allowed(old.status, new.status) then
      raise exception 'Transición no permitida: % → %', old.status, new.status using errcode = '23514';
    end if;
    if new.status in ('OBSERVADO', 'SUSPENDIDO') and coalesce(trim(new.status_notes), '') = '' then
      raise exception 'El motivo es obligatorio para %', new.status using errcode = '23514';
    end if;
  end if;
  if public.is_api_session() and tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
     and not public.has_permission('providers.delete') then
    raise exception 'No tiene permiso para eliminar prestadores' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.enforce_event_rules()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  if public.is_api_session() and tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null
     and not public.has_permission('events.delete') then
    raise exception 'No tiene permiso para eliminar eventos' using errcode = '42501';
  end if;
  return new;
end $$;
