-- Atomic provider status change and audit event.
-- Apply only after review and explicit approval. This migration is not deployed.
create or replace function public.set_ai_provider_status_with_audit(
  p_provider_id uuid,
  p_status text,
  p_actor_user_id uuid
)
returns table (
  provider_id uuid,
  status text,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_old_status text;
  v_updated_at timestamptz;
begin
  if p_status is null or p_status not in ('active', 'inactive', 'maintenance') then
    raise exception 'Invalid provider status' using errcode = '22023';
  end if;

  -- Activation remains blocked until the approved human-review workflow is
  -- implemented and verified end-to-end.
  if p_status = 'active' then
    raise exception 'A valid human approval is required to activate a provider'
      using errcode = '42501';
  end if;

  if auth.uid() is null or auth.uid() <> p_actor_user_id then
    raise exception 'Authenticated actor does not match request identity'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.platform_administrators pa
    where pa.user_id = auth.uid()
      and pa.status = 'active'
  ) then
    raise exception 'Primary administrator authorization required'
      using errcode = '42501';
  end if;

  select ap.status
    into v_old_status
  from public.ai_providers ap
  where ap.id = p_provider_id
  for update;

  if not found then
    raise exception 'Provider not found' using errcode = 'P0002';
  end if;

  update public.ai_providers as ap
     set status = p_status,
         updated_at = pg_catalog.now()
   where ap.id = p_provider_id
   returning ap.updated_at into v_updated_at;

  insert into public.ai_provider_audit_logs (
    provider_id, user_id, action, entity_type, old_data, new_data
  ) values (
    p_provider_id, auth.uid(), 'provider_status_changed', 'ai_provider',
    pg_catalog.jsonb_build_object('status', v_old_status),
    pg_catalog.jsonb_build_object('status', p_status)
  );

  return query select p_provider_id, p_status, v_updated_at;
end;
$function$;

revoke all on function public.set_ai_provider_status_with_audit(uuid, text, uuid)
  from public, anon, service_role;
grant execute on function public.set_ai_provider_status_with_audit(uuid, text, uuid)
  to authenticated;
