-- XAVISSA AI: delegated proposal submission role.
-- REVIEW ONLY: this migration is intentionally not applied to Supabase.
-- It preserves the existing Primary Administrator and does not create accounts.

begin;

create table if not exists public.ai_admin_submitters (
  user_id uuid primary key references auth.users(id) on delete restrict,
  status text not null default 'active'
    check (status in ('active', 'suspended', 'revoked')),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);

alter table public.ai_admin_submitters enable row level security;

drop policy if exists ai_admin_submitters_select_authorized
  on public.ai_admin_submitters;
create policy ai_admin_submitters_select_authorized
  on public.ai_admin_submitters
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_primary_admin()
  );

-- Explicit least-privilege table grants. RLS further limits SELECT
-- to the submitter's own row or the Primary Administrator.
revoke all on table public.ai_admin_submitters
  from public, anon, authenticated;
grant select on table public.ai_admin_submitters
  to authenticated;

create or replace function public.grant_ai_admin_submitter(
  p_user_id uuid,
  p_reason text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_primary_admin() then
    raise exception 'Apenas o Administrador Principal pode atribuir este papel.';
  end if;

  if p_user_id is null or p_user_id = v_actor then
    raise exception 'Utilizador destinatário inválido.';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 5
     or length(p_reason) > 1000 then
    raise exception 'Justificação obrigatória (5 a 1000 caracteres).';
  end if;

  if not exists (
    select 1 from auth.users u
    join public.user_profiles p on p.id = u.id
    where u.id = p_user_id and p.account_status = 'approved'
  ) then
    raise exception 'A conta destinatária não existe ou não está aprovada.';
  end if;

  insert into public.ai_admin_submitters
    (user_id, status, granted_by, granted_at, updated_at)
  values
    (p_user_id, 'active', v_actor, clock_timestamp(), clock_timestamp())
  on conflict (user_id) do update
    set status = 'active',
        granted_by = excluded.granted_by,
        granted_at = clock_timestamp(),
        updated_at = clock_timestamp();

  insert into public.audit_logs
    (user_id, action, entity_type, entity_id, old_data, new_data, reason)
  values
    (v_actor, 'ai_admin_submitter_granted', 'user', p_user_id,
     '{}'::jsonb, jsonb_build_object('status', 'active'), btrim(p_reason));

  return jsonb_build_object('success', true, 'user_id', p_user_id, 'status', 'active');
end;
$function$;

revoke all on function public.grant_ai_admin_submitter(uuid, text)
  from public, anon;
grant execute on function public.grant_ai_admin_submitter(uuid, text)
  to authenticated;

-- Restricted model catalogue for active AI proposal submitters.
-- Exposes only public model identifiers and labels, never provider credentials.
create or replace function public.list_active_ai_models_for_submitter()
returns table (id uuid, model_code text, model_name text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if not exists (
    select 1
    from public.user_profiles p
    where p.id = v_actor and p.account_status = 'approved'
  ) then
    raise exception 'A conta não está aprovada para consultar modelos.';
  end if;

  if not (
    public.is_primary_admin()
    or exists (
      select 1
      from public.ai_admin_submitters s
      where s.user_id = v_actor and s.status = 'active'
    )
  ) then
    raise exception 'Acesso não autorizado ao catálogo de modelos.';
  end if;

  return query
    select m.id, m.model_code, m.model_name
    from public.ai_models m
    where m.status = 'active'
    order by m.model_name;
end;
$function$;

revoke all on function public.list_active_ai_models_for_submitter()
  from public, anon;
grant execute on function public.list_active_ai_models_for_submitter()
  to authenticated;

create or replace function public.submit_ai_admin_agent_proposal(
  p_name text,
  p_agent_code text,
  p_description text,
  p_instructions text,
  p_model_id uuid,
  p_risk_level text default 'moderate'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_agent_id uuid;
  v_request_id uuid;
begin
  if v_actor is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if not exists (
    select 1
    from public.user_profiles p
    where p.id = v_actor and p.account_status = 'approved'
  ) then
    raise exception 'A conta não está aprovada para submeter propostas.';
  end if;

  if not exists (
    select 1 from public.ai_admin_submitters s
    where s.user_id = v_actor and s.status = 'active'
  ) then
    raise exception 'Papel de submissor de propostas IA não atribuído ou suspenso.';
  end if;

  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_agent_code is null
     or p_agent_code !~ '^[a-z][a-z0-9_]{2,63}$'
     or p_description is null or length(btrim(p_description)) not between 10 and 2000
     or p_instructions is null or length(btrim(p_instructions)) not between 10 and 12000 then
    raise exception 'Dados da proposta inválidos.';
  end if;

  if p_risk_level is null or p_risk_level not in ('low', 'moderate', 'high', 'critical') then
    raise exception 'Nível de risco inválido.';
  end if;

  if p_model_id is not null and not exists (
    select 1 from public.ai_models m
    where m.id = p_model_id and m.status = 'active'
  ) then
    raise exception 'O modelo seleccionado não existe ou não está activo.';
  end if;

  insert into public.ai_admin_agents
    (name, agent_code, description, instructions, model_id,
     autonomy_level, status, created_by, updated_by, configuration)
  values
    (btrim(p_name), p_agent_code, btrim(p_description), btrim(p_instructions),
     p_model_id, 'approval_required', 'draft', v_actor, v_actor,
     jsonb_build_object('submission_stage', 'awaiting_primary_admin_review'))
  returning id into v_agent_id;

  insert into public.ai_admin_approval_requests
    (agent_id, requested_by, operation_code, operation_description,
     risk_level, request_payload, status)
  values
    (v_agent_id, v_actor, 'agent_registration',
     'Revisão e aprovação da proposta de registo de agente IA.',
     p_risk_level,
     jsonb_build_object(
       'agent_id', v_agent_id,
       'agent_code', p_agent_code,
       'requested_stage', 'registration_review',
       'execution_authorized', false,
       'activation_authorized', false
     ),
     'pending')
  returning id into v_request_id;

  insert into public.audit_logs
    (user_id, action, entity_type, entity_id, old_data, new_data, reason)
  values
    (v_actor, 'ai_admin_agent_proposal_submitted', 'ai_admin_agent',
     v_agent_id, '{}'::jsonb,
     jsonb_build_object('status', 'draft', 'approval_request_id', v_request_id),
     'Proposta submetida para revisão do Administrador Principal.');

  return jsonb_build_object(
    'success', true,
    'agent_id', v_agent_id,
    'approval_request_id', v_request_id,
    'agent_status', 'draft',
    'approval_status', 'pending',
    'execution_authorized', false
  );
end;
$function$;

revoke all on function public.submit_ai_admin_agent_proposal(
  text, text, text, text, uuid, text
) from public, anon;
grant execute on function public.submit_ai_admin_agent_proposal(
  text, text, text, text, uuid, text
) to authenticated;

create or replace function public.set_ai_admin_submitter_status(
  p_user_id uuid,
  p_status text,
  p_reason text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_old_status text;
begin
  if v_actor is null or not public.is_primary_admin() then
    raise exception 'Apenas o Administrador Principal pode alterar este papel.';
  end if;

  if p_status is null or p_status not in ('active', 'suspended', 'revoked') then
    raise exception 'Estado do papel inválido.';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 5
     or length(p_reason) > 1000 then
    raise exception 'Justificação obrigatória (5 a 1000 caracteres).';
  end if;

  select s.status into v_old_status
  from public.ai_admin_submitters s
  where s.user_id = p_user_id
  for update;

  if not found then
    raise exception 'Submissor não encontrado.';
  end if;

  update public.ai_admin_submitters
  set status = p_status, updated_at = clock_timestamp()
  where user_id = p_user_id;

  insert into public.audit_logs
    (user_id, action, entity_type, entity_id, old_data, new_data, reason)
  values
    (v_actor, 'ai_admin_submitter_status_changed', 'user', p_user_id,
     jsonb_build_object('status', v_old_status),
     jsonb_build_object('status', p_status), btrim(p_reason));

  return jsonb_build_object(
    'success', true, 'user_id', p_user_id,
    'previous_status', v_old_status, 'status', p_status
  );
end;
$function$;

revoke all on function public.set_ai_admin_submitter_status(uuid, text, text)
  from public, anon;
grant execute on function public.set_ai_admin_submitter_status(uuid, text, text)
  to authenticated;

commit;
