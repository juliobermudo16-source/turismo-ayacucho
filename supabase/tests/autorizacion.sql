-- =====================================================================
-- Pruebas de autorización en BD (RLS + triggers). Todo se revierte al final.
-- Ejecutar completo en el SQL Editor de Supabase o vía MCP execute_sql.
-- Resultado: una fila por caso con ok = true/false.
-- =====================================================================
begin;

create temp table results (caso text, ok boolean, detalle text) on commit drop;
grant all on results to authenticated, anon;

-- Usuarios de prueba (se revierten)
insert into auth.users (id, email, instance_id, aud, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'editor@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a1', 'tecnico@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b1', 'turista@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
-- (como postgres: sesión administrativa, exenta del check de users.manage)
update public.profiles set role_code = 'EDITOR' where id = '00000000-0000-0000-0000-0000000000e1';
update public.profiles set role_code = 'TECNICO' where id = '00000000-0000-0000-0000-0000000000a1';

create or replace function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- 1. Anónimo no ve borradores ni auditoría
set local role anon;
insert into results select 'anon: no ve auditoría', count(*) = 0, count(*)::text from public.audit_logs;
insert into results select 'anon: solo prestadores ACTIVO', bool_and(status = 'ACTIVO'), count(*)::text from public.providers;
reset role;

-- 2. TURISTA no puede crear atractivos
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  insert into public.attractions (category_id, name, slug, latitude, longitude)
  values ((select id from public.categories limit 1), 'Prueba turista', 'prueba-turista', -13.1, -74.2);
  insert into results values ('turista: crear atractivo DENEGADO', false, 'se permitió');
exception when others then insert into results values ('turista: crear atractivo DENEGADO', true, sqlerrm);
end $$;
reset role;

-- 3. EDITOR crea borrador pero no puede publicar
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
do $$ begin
  insert into public.attractions (category_id, name, slug, latitude, longitude, status)
  values ((select id from public.categories limit 1), 'Prueba editor', 'prueba-editor', -13.1, -74.2, 'BORRADOR');
  insert into results values ('editor: crear borrador PERMITIDO', true, 'ok');
exception when others then insert into results values ('editor: crear borrador PERMITIDO', false, sqlerrm);
end $$;
do $$ begin
  update public.attractions set status = 'PUBLICADO' where slug = 'prueba-editor';
  insert into results values ('editor: publicar DENEGADO', false, 'se permitió');
exception when others then insert into results values ('editor: publicar DENEGADO', true, sqlerrm);
end $$;
do $$ begin
  update public.profiles set role_code = 'SUPER_ADMIN' where id = '00000000-0000-0000-0000-0000000000e1';
  insert into results values ('editor: auto-escalar rol DENEGADO', not exists (select 1 from public.profiles where role_code = 'SUPER_ADMIN' and id = '00000000-0000-0000-0000-0000000000e1'), 'sin error; filas afectadas por RLS');
exception when others then insert into results values ('editor: auto-escalar rol DENEGADO', true, sqlerrm);
end $$;
reset role;

-- 4. TECNICO publica y opera la máquina de estados de prestadores
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  update public.attractions set status = 'PUBLICADO' where slug = 'prueba-editor';
  insert into results values ('tecnico: publicar PERMITIDO', (select published_at is not null from public.attractions where slug = 'prueba-editor'), 'published_at asignado');
exception when others then insert into results values ('tecnico: publicar PERMITIDO', false, sqlerrm);
end $$;
do $$ begin
  insert into public.providers (type, trade_name, slug, status) values ('HOTEL', 'Prueba', 'prueba-prov', 'ACTIVO');
  insert into results values ('prestador nuevo debe iniciar REGISTRADO', false, 'se permitió ACTIVO');
exception when others then insert into results values ('prestador nuevo debe iniciar REGISTRADO', true, sqlerrm);
end $$;
insert into public.providers (type, trade_name, slug) values ('HOTEL', 'Prueba', 'prueba-prov');
do $$ begin
  update public.providers set status = 'ACTIVO' where slug = 'prueba-prov';
  insert into results values ('transición REGISTRADO→ACTIVO DENEGADA', false, 'se permitió');
exception when others then insert into results values ('transición REGISTRADO→ACTIVO DENEGADA', true, sqlerrm);
end $$;
update public.providers set status = 'EN_EVALUACION' where slug = 'prueba-prov';
do $$ begin
  update public.providers set status = 'OBSERVADO', status_notes = null where slug = 'prueba-prov';
  insert into results values ('OBSERVADO sin motivo DENEGADO', false, 'se permitió');
exception when others then insert into results values ('OBSERVADO sin motivo DENEGADO', true, sqlerrm);
end $$;
update public.providers set status = 'APROBADO' where slug = 'prueba-prov';
update public.providers set status = 'ACTIVO' where slug = 'prueba-prov';
insert into results select 'flujo EN_EVALUACION→APROBADO→ACTIVO PERMITIDO', status = 'ACTIVO', status from public.providers where slug = 'prueba-prov';
do $$ begin
  update public.attractions set deleted_at = now() where slug = 'prueba-editor';
  insert into results values ('tecnico: eliminar atractivo DENEGADO', false, 'se permitió');
exception when others then insert into results values ('tecnico: eliminar atractivo DENEGADO', true, sqlerrm);
end $$;
reset role;

-- 5. Auditoría registró los cambios con usuario y es inmutable
insert into results
  select 'auditoría registra STATUS_CHANGE con usuario', count(*) >= 3, count(*)::text
  from public.audit_logs where module = 'providers' and action = 'STATUS_CHANGE' and user_email = 'tecnico@test.local';
do $$ begin
  update public.audit_logs set action = 'X' where id = (select max(id) from public.audit_logs);
  insert into results values ('auditoría inmutable (UPDATE)', false, 'se permitió');
exception when others then insert into results values ('auditoría inmutable (UPDATE)', true, sqlerrm);
end $$;
do $$ begin
  delete from public.audit_logs where id = (select max(id) from public.audit_logs);
  insert into results values ('auditoría inmutable (DELETE)', false, 'se permitió');
exception when others then insert into results values ('auditoría inmutable (DELETE)', true, sqlerrm);
end $$;

-- El RAISE final muestra los resultados y aborta la transacción (nada queda escrito,
-- ni siquiera en audit_logs, que es de solo inserción).
do $$ begin
  raise exception 'RESULTADOS(rollback)>> %', (select string_agg(case when ok then 'PASS ' else 'FAIL ' end || caso || ' [' || left(detalle, 70) || ']', ' || ') from results);
end $$;
-- Última ejecución (2026-10-08): 15/15 PASS.
