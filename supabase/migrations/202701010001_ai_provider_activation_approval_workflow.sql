-- Separate, auditable approval workflow for AI provider activation.
-- Review and apply only after isolated tests. This migration is NOT deployed.
create table if not exists public.ai_provider_approval_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.ai_providers(id) on delete restrict,
  requested_by uuid not null,
  request_reason text not null check (char_length(btrim(request_reason)) between 5 and 2000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'expired', 'executed')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_reason text,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  executed_at timestamptz,
  execution_audit_id uuid references public.ai_provider_audit_logs(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_provider_approval_review_fields check (
    (status in ('pending', 'expired') and reviewed_by is null and reviewed_at is null and review_reason is null)
    or
    (status in ('approved', 'rejected', 'executed') and reviewed_by is not null and reviewed_at is not null and review_reason is not null)
  ),
  constraint ai_provider_approval_execution_fields check (
    (status = 'executed' and executed_at is not null and execution_audit_id is not null)
    or
    (status <> 'executed' and executed_at is null and execution_audit_id is null)
  )
);

create index if not exists ai_provider_approval_requests_provider_created_idx
  on public.ai_provider_approval_requests(provider_id, created_at desc);
create index if not exists ai_provider_approval_requests_status_expiry_idx
  on public.ai_provider_approval_requests(status, expires_at);

alter table public.ai_provider_approval_requests enable row level security;
revoke all on public.ai_provider_approval_requests from public, anon, authenticated, service_role;
grant select on public.ai_provider_approval_requests to authenticated;

drop policy if exists ai_provider_approval_requests_admin_read on public.ai_provider_approval_requests;
create policy ai_provider_approval_requests_admin_read
  on public.ai_provider_approval_requests for select to authenticated
  using (public.is_primary_admin() or public.is_platform_admin());

create or replace function public.request_ai_provider_activation(
  p_provider_id uuid,
  p_reason text,
  p_expires_in_hours integer default 24
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not (public.is_primary_admin() or public.is_platform_admin()) then
    raise exception 'Platform administrator authorization required' using errcode = '42501';
  end if;
  if p_reason is null or pg_catalog.char_length(pg_catalog.btrim(p_reason)) not between 5 and 2000 then
    raise exception 'A reason between 5 and 2000 characters is required' using errcode = '22023';
  end if;
  if p_expires_in_hours is null or p_expires_in_hours < 1 or p_expires_in_hours > 72 then
    raise exception 'Expiry must be between 1 and 72 hours' using errcode = '22023';
  end if;

  select ap.status into v_status
    from public.ai_providers ap
   where ap.id = p_provider_id
   for update;
  if not found then
    raise exception 'Provider not found' using errcode = 'P0002';
  end if;
  if v_status not in ('inactive', 'maintenance') then
    raise exception 'Provider is not eligible for an activation request' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.ai_provider_approval_requests r
     where r.provider_id = p_provider_id
       and r.status in ('pending', 'approved')
       and r.expires_at > pg_catalog.now()
  ) then
    raise exception 'An unexpired activation request already exists' using errcode = '23505';
  end if;

  insert into public.ai_provider_approval_requests (
    provider_id, requested_by, request_reason, expires_at
  ) values (
    p_provider_id, auth.uid(), pg_catalog.btrim(p_reason),
    pg_catalog.now() + pg_catalog.make_interval(hours => p_expires_in_hours)
  ) returning id into v_id;

  insert into public.ai_provider_audit_logs (
    provider_id, user_id, action, entity_type, new_data, reason
  ) values (
    p_provider_id, auth.uid(), 'provider_activation_requested', 'ai_provider_approval_request',
    pg_catalog.jsonb_build_object('request_id', v_id, 'expires_in_hours', p_expires_in_hours),
    pg_catalog.btrim(p_reason)
  );
  return v_id;
end;
$function$;

create or replace function public.review_ai_provider_activation(
  p_request_id uuid,
  p_decision text,
  p_reason text
)
returns table (request_id uuid, status text, reviewed_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_request public.ai_provider_approval_requests%rowtype;
  v_now timestamptz := pg_catalog.now();
begin
  if auth.uid() is null or not public.is_primary_admin() then
    raise exception 'Primary administrator authorization required' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected' using errcode = '22023';
  end if;
  if p_reason is null or pg_catalog.char_length(pg_catalog.btrim(p_reason)) not between 5 and 2000 then
    raise exception 'A review reason between 5 and 2000 characters is required' using errcode = '22023';
  end if;

  select * into v_request
    from public.ai_provider_approval_requests
   where id = p_request_id
   for update;
  if not found then
    raise exception 'Approval request not found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Only pending requests can be reviewed' using errcode = '55000';
  end if;
  if v_request.expires_at <= v_now then
    update public.ai_provider_approval_requests
       set status = 'expired', updated_at = v_now
     where id = p_request_id;

    insert into public.ai_provider_audit_logs (
      provider_id, user_id, action, entity_type, old_data, new_data, reason
    ) values (
      v_request.provider_id, auth.uid(), 'provider_activation_expired',
      'ai_provider_approval_request',
      pg_catalog.jsonb_build_object('status', 'pending'),
      pg_catalog.jsonb_build_object('request_id', p_request_id, 'status', 'expired'),
      'Pedido expirado antes da revisão.'
    );

    return query select p_request_id, 'expired'::text, v_now;
    return;
  end if;
  if v_request.requested_by = auth.uid() then
    raise exception 'The requester cannot approve or reject their own request' using errcode = '42501';
  end if;

  update public.ai_provider_approval_requests
     set status = p_decision, reviewed_by = auth.uid(), reviewed_at = v_now,
         review_reason = pg_catalog.btrim(p_reason), updated_at = v_now
   where id = p_request_id;

  insert into public.ai_provider_audit_logs (
    provider_id, user_id, action, entity_type, old_data, new_data, reason
  ) values (
    v_request.provider_id, auth.uid(), 'provider_activation_' || p_decision,
    'ai_provider_approval_request',
    pg_catalog.jsonb_build_object('status', 'pending'),
    pg_catalog.jsonb_build_object('request_id', p_request_id, 'status', p_decision),
    pg_catalog.btrim(p_reason)
  );

  return query select p_request_id, p_decision, v_now;
end;
$function$;

create or replace function public.execute_ai_provider_activation(
  p_request_id uuid,
  p_confirmation_reason text
)
returns table (request_id uuid, provider_id uuid, status text, executed_at timestamptz, audit_id uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_request public.ai_provider_approval_requests%rowtype;
  v_old_status text;
  v_now timestamptz := pg_catalog.now();
  v_audit_id uuid;
begin
  if auth.uid() is null or not public.is_primary_admin() then
    raise exception 'Primary administrator authorization required' using errcode = '42501';
  end if;
  if p_confirmation_reason is null or pg_catalog.char_length(pg_catalog.btrim(p_confirmation_reason)) not between 5 and 2000 then
    raise exception 'An execution confirmation reason between 5 and 2000 characters is required' using errcode = '22023';
  end if;

  select * into v_request
    from public.ai_provider_approval_requests
   where id = p_request_id
   for update;
  if not found then
    raise exception 'Approval request not found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'approved' then
    raise exception 'Only approved, unused requests can be executed' using errcode = '55000';
  end if;
  if v_request.requested_by = auth.uid() then
    raise exception 'The requester cannot execute their own activation request' using errcode = '42501';
  end if;
  if v_request.expires_at <= v_now then
    raise exception 'Approval request has expired' using errcode = '55000';
  end if;

  select ap.status into v_old_status
    from public.ai_providers ap
   where ap.id = v_request.provider_id
   for update;
  if not found then
    raise exception 'Provider not found' using errcode = 'P0002';
  end if;
  if v_old_status not in ('inactive', 'maintenance') then
    raise exception 'Provider is no longer eligible for activation' using errcode = '55000';
  end if;

  update public.ai_providers
     set status = 'active', updated_at = v_now
   where id = v_request.provider_id;

  insert into public.ai_provider_audit_logs (
    provider_id, user_id, action, entity_type, old_data, new_data, reason
  ) values (
    v_request.provider_id, auth.uid(), 'provider_activated', 'ai_provider',
    pg_catalog.jsonb_build_object('status', v_old_status),
    pg_catalog.jsonb_build_object('status', 'active', 'request_id', p_request_id),
    pg_catalog.btrim(p_confirmation_reason)
  ) returning id into v_audit_id;

  update public.ai_provider_approval_requests
     set status = 'executed', executed_at = v_now, execution_audit_id = v_audit_id,
         updated_at = v_now
   where id = p_request_id;

  return query select p_request_id, v_request.provider_id, 'active'::text, v_now, v_audit_id;
end;
$function$;

revoke all on function public.request_ai_provider_activation(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function public.review_ai_provider_activation(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.execute_ai_provider_activation(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.request_ai_provider_activation(uuid, text, integer) to authenticated;
grant execute on function public.review_ai_provider_activation(uuid, text, text) to authenticated;
grant execute on function public.execute_ai_provider_activation(uuid, text) to authenticated;
