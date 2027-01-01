\set ON_ERROR_STOP on

-- Isolated PostgreSQL integration fixture. Never points at Supabase.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

drop table if exists public.ai_provider_audit_logs cascade;
drop table if exists public.ai_providers cascade;
drop table if exists public.platform_administrators cascade;

create table public.platform_administrators (
  id smallint primary key,
  user_id uuid not null unique,
  appointed_by uuid,
  appointed_at timestamptz not null default now(),
  status text not null default 'active'
);

create table public.ai_providers (
  id uuid primary key,
  provider_code text not null,
  provider_name text not null,
  description text,
  api_base_url text,
  integration_type text not null default 'api',
  status text not null default 'inactive',
  is_default boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_provider_audit_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid,
  user_id uuid,
  action text not null,
  entity_type text not null default 'ai_provider',
  old_data jsonb,
  new_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.platform_administrators enable row level security;
alter table public.ai_providers enable row level security;
alter table public.ai_provider_audit_logs enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.ai_providers, public.ai_provider_audit_logs to service_role;
grant select on public.platform_administrators to postgres;

create schema if not exists auth;
create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated, postgres;

-- Fixed fixture identities, used only in this disposable CI database.
insert into public.platform_administrators (id, user_id, status)
values
 (1, '11111111-1111-4111-8111-111111111111', 'active'),
 (2, '22222222-2222-4222-8222-222222222222', 'inactive'),
 (3, '44444444-4444-4444-8444-444444444444', 'active');

insert into public.ai_providers (id, provider_code, provider_name, status)
values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'fixture-ok', 'Fixture Provider', 'inactive'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'fixture-rollback', 'Rollback Provider', 'inactive'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'fixture-separation', 'Separation Provider', 'inactive'),
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'fixture-requester', 'Requester Test Provider', 'inactive');

\ir ../supabase/migrations/202612310001_set_ai_provider_status_with_audit.sql

-- Privilege boundary: only authenticated receives EXECUTE.
do $$
declare fn text := 'public.set_ai_provider_status_with_audit(uuid,text,uuid)';
begin
  if has_function_privilege('anon', fn, 'EXECUTE') then
    raise exception 'anon unexpectedly has EXECUTE';
  end if;
  if has_function_privilege('service_role', fn, 'EXECUTE') then
    raise exception 'service_role unexpectedly has EXECUTE';
  end if;
  if not has_function_privilege('authenticated', fn, 'EXECUTE') then
    raise exception 'authenticated is missing EXECUTE';
  end if;
end
$$;

-- Direct activation must be denied until an approved request is validated.
set role authenticated;
do $$
declare r record;
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'active',
      '11111111-1111-4111-8111-111111111111'
    );
    raise exception 'activation without approval was accepted';
  exception when sqlstate '42501' then null;
  end;
  select * into r from public.set_ai_provider_status_with_audit(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'maintenance',
    '11111111-1111-4111-8111-111111111111'
  );
  if r.provider_id <> 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid or r.status <> 'maintenance' or r.updated_at is null then
    raise exception 'valid non-activation call returned unexpected result';
  end if;
end
$$;
reset role;

do $$
begin
  if (select status from public.ai_providers where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') <> 'maintenance' then
    raise exception 'provider status was not updated';
  end if;
  if (select count(*) from public.ai_provider_audit_logs where provider_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      and action='provider_status_changed'
      and old_data = '{"status":"inactive"}'::jsonb
      and new_data = '{"status":"maintenance"}'::jsonb) <> 1 then
    raise exception 'expected audit record missing or incorrect';
  end if;
end
$$;

-- Invalid and NULL statuses must be rejected with SQLSTATE 22023.
set role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'invalid',
      '11111111-1111-4111-8111-111111111111');
    raise exception 'invalid status was accepted';
  exception when sqlstate '22023' then null;
  end;

  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', null,
      '11111111-1111-4111-8111-111111111111');
    raise exception 'NULL status was accepted';
  exception when sqlstate '22023' then null;
  end;

  -- A primary admin cannot claim a different actor identity.
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'maintenance',
      '22222222-2222-4222-8222-222222222222');
    raise exception 'mismatched actor identity was accepted';
  exception when sqlstate '42501' then null;
  end;

  -- An inactive administrator must be rejected when auth.uid is that user.
  perform set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'maintenance',
      '22222222-2222-4222-8222-222222222222');
    raise exception 'inactive admin actor was accepted';
  exception when sqlstate '42501' then null;
  end;

  -- An unknown user must be rejected when auth.uid is that user.
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'maintenance',
      '33333333-3333-4333-8333-333333333333');
    raise exception 'unknown actor was accepted';
  exception when sqlstate '42501' then null;
  end;

  -- Restore the active administrator identity before testing the missing provider.
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'maintenance',
      '11111111-1111-4111-8111-111111111111');
    raise exception 'missing provider was accepted';
  exception when sqlstate 'P0002' then null;
  end;
end
$$;
reset role;

-- Simulate an audit INSERT failure and prove the provider UPDATE rolls back.
create function public.reject_fixture_audit_insert()
returns trigger language plpgsql as $$
begin
  if new.provider_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
     and new.action in ('provider_status_changed', 'provider_activated') then
    raise exception 'intentional audit failure' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger reject_fixture_audit_insert
before insert on public.ai_provider_audit_logs
for each row execute function public.reject_fixture_audit_insert();

set role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  begin
    perform * from public.set_ai_provider_status_with_audit(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'maintenance',
      '11111111-1111-4111-8111-111111111111');
    raise exception 'audit failure was not propagated';
  exception when sqlstate '23514' then null;
  end;
end
$$;
reset role;

do $$
begin
  if (select status from public.ai_providers where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') <> 'inactive' then
    raise exception 'provider UPDATE was not rolled back after audit failure';
  end if;
  if exists (select 1 from public.ai_provider_audit_logs where provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') then
    raise exception 'audit row unexpectedly exists after failed insert';
  end if;
end
$$;

-- Ensure the function remains SECURITY DEFINER with a pinned empty search_path.
do $$
declare secdef boolean; cfg text[];
begin
  select p.prosecdef, p.proconfig into secdef, cfg
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='set_ai_provider_status_with_audit';
  if secdef is distinct from true then raise exception 'function is not SECURITY DEFINER'; end if;
  if cfg is null
     or not exists (
       select 1
       from unnest(cfg) as setting
       where split_part(setting, '=', 1) = 'search_path'
         and replace(split_part(setting, '=', 2), '"', '') = ''
     ) then
    raise exception 'function search_path is not pinned empty: %', cfg;
  end if;
end
$$;

select 'provider status audit integration tests: PASS' as result;


-- Separate approval workflow fixture and authorization helpers.
create table public.user_profiles (
  id uuid primary key,
  platform_role text not null,
  account_status text not null
);
insert into public.user_profiles values
 ('33333333-3333-4333-8333-333333333333', 'platform_admin', 'approved');

create or replace function public.is_primary_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.platform_administrators pa
     where pa.user_id = auth.uid() and pa.status = 'active'
  );
$$;
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_profiles up
     where up.id = auth.uid()
       and up.platform_role = 'platform_admin'
       and up.account_status = 'approved'
  );
$$;
grant execute on function public.is_primary_admin() to authenticated;
grant execute on function public.is_platform_admin() to authenticated;

\ir ../supabase/migrations/202701010001_ai_provider_activation_approval_workflow.sql

-- Only authenticated can call the workflow functions.
do $$
declare fn text;
begin
  foreach fn in array array[
    'public.request_ai_provider_activation(uuid,text,integer)',
    'public.review_ai_provider_activation(uuid,text,text)',
    'public.execute_ai_provider_activation(uuid,text)'
  ] loop
    if has_function_privilege('anon', fn, 'EXECUTE')
       or has_function_privilege('service_role', fn, 'EXECUTE') then
      raise exception 'Unexpected public execution grant on %', fn;
    end if;
    if not has_function_privilege('authenticated', fn, 'EXECUTE') then
      raise exception 'authenticated missing execution grant on %', fn;
    end if;
  end loop;
end
$$;

-- Primary admin requests; a different primary admin must review and execute.
set role authenticated;
do $$
declare req uuid; result record;
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  req := public.request_ai_provider_activation(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Fornecedor validado e credencial confirmada.',
    24
  );
  if req is null then raise exception 'request id missing'; end if;

  begin
    perform * from public.review_ai_provider_activation(req, 'approved', 'Aprovação indevida do próprio pedido.');
    raise exception 'requester self-review should have been denied';
  exception when sqlstate '42501' then null;
  end;

  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
  select * into result from public.review_ai_provider_activation(
    req, 'approved', 'Fornecedor e credencial verificados. Aprovação autorizada.'
  );
  if result.status <> 'approved' then raise exception 'approval state incorrect'; end if;

  select * into result from public.execute_ai_provider_activation(
    req, 'Confirmação final da activação após aprovação.'
  );
  if result.status <> 'active' or result.audit_id is null then
    raise exception 'activation result incorrect';
  end if;

  begin
    perform * from public.execute_ai_provider_activation(
      req, 'Tentativa de reutilizar o pedido.'
    );
    raise exception 'used approval request was executed twice';
  exception when sqlstate '55000' then null;
  end;
end
$$;
reset role;

do $$
begin
  if (select status from public.ai_providers where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') <> 'active' then
    raise exception 'approved provider was not activated';
  end if;
  if (select status from public.ai_provider_approval_requests
       where requested_by='11111111-1111-4111-8111-111111111111'
       order by created_at desc limit 1) <> 'executed' then
    raise exception 'request was not marked executed';
  end if;
  if (select count(*) from public.ai_provider_audit_logs
       where action='provider_activated'
         and provider_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') <> 1 then
    raise exception 'activation audit row missing or duplicated';
  end if;
end
$$;

-- Rejected requests cannot be executed.
set role authenticated;
do $$
declare req uuid;
begin
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  req := public.request_ai_provider_activation(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Solicitação de activação para teste de rejeição.',
    24
  );
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform * from public.review_ai_provider_activation(
    req, 'rejected', 'A validação de segurança não foi concluída.'
  );
  begin
    perform * from public.execute_ai_provider_activation(req, 'Não deve executar.');
    raise exception 'rejected request was executed';
  exception when sqlstate '55000' then null;
  end;
end
$$;
reset role;

-- Expired requests are marked expired and cannot be approved.
do $$
declare req uuid;
begin
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  req := public.request_ai_provider_activation(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Solicitação para validar a expiração.',
    1
  );
  update public.ai_provider_approval_requests
     set expires_at = now() - interval '1 minute'
   where id = req;
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform * from public.review_ai_provider_activation(
    req, 'approved', 'Tentativa após expiração.'
  );
  if (select status from public.ai_provider_approval_requests where id=req) <> 'expired' then
    raise exception 'expired request was not marked expired';
  end if;
end
$$;

-- The requester must not execute their own request, even after another primary admin approves it.
set role authenticated;
do $$
declare req uuid;
begin
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  req := public.request_ai_provider_activation(
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'Solicitação para validar separação de execução.',
    24
  );
  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', true);
  perform * from public.review_ai_provider_activation(
    req, 'approved', 'Aprovação por administrador diferente do solicitante.'
  );
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  begin
    perform * from public.execute_ai_provider_activation(
      req, 'O solicitante não pode executar o próprio pedido.'
    );
    raise exception 'requester execution should have been denied';
  exception when sqlstate '42501' then null;
  end;
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform * from public.execute_ai_provider_activation(
    req, 'Execução por administrador diferente do solicitante.'
  );
end
$$;
reset role;

-- Expiry transition must create an audit record as well as mark the request expired.
do $$
declare req uuid; before_count integer; after_count integer;
begin
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  req := public.request_ai_provider_activation(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Pedido adicional para testar auditoria de expiração.',
    1
  );
  update public.ai_provider_approval_requests
     set expires_at = now() - interval '1 minute'
   where id = req;
  select count(*) into before_count from public.ai_provider_audit_logs
   where action = 'provider_activation_expired'
     and new_data->>'request_id' = req::text;
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform * from public.review_ai_provider_activation(
    req, 'approved', 'Tentativa de revisão após expiração.'
  );
  select count(*) into after_count from public.ai_provider_audit_logs
   where action = 'provider_activation_expired'
     and new_data->>'request_id' = req::text;
  if after_count <> before_count + 1 then
    raise exception 'expiry transition audit record missing or duplicated';
  end if;
end
$$;

-- Failed activation audit must roll back both provider status and request execution state.
create trigger reject_provider_activation_audit
before insert on public.ai_provider_audit_logs
for each row
when (new.action = 'provider_activated')
execute function public.reject_fixture_audit_insert();

set role authenticated;
do $$
declare req uuid;
begin
  perform set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
  req := public.request_ai_provider_activation(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Solicitação para testar rollback da auditoria.',
    24
  );
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  perform * from public.review_ai_provider_activation(
    req, 'approved', 'Aprovado para o teste transaccional.'
  );
  begin
    perform * from public.execute_ai_provider_activation(
      req, 'Executar e forçar falha de auditoria.'
    );
    raise exception 'audit failure was not propagated';
  exception when sqlstate '23514' then null;
  end;
end
$$;
reset role;

do $$
begin
  if (select status from public.ai_providers where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') <> 'inactive' then
    raise exception 'provider activation did not roll back after audit failure';
  end if;
  if exists (
    select 1 from public.ai_provider_approval_requests
     where provider_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
       and status='executed'
  ) then
    raise exception 'request execution state did not roll back';
  end if;
end
$$;
