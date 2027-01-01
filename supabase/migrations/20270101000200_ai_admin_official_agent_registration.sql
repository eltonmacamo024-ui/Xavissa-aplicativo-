begin;

create table if not exists public.ai_admin_agent_registration_details (
  agent_id uuid primary key references public.ai_admin_agents(id) on delete cascade,
  model_provider_id uuid not null references public.ai_providers(id) on delete restrict,
  requested_product_ids uuid[] not null default '{}'::uuid[],
  department_codes text[] not null default '{}'::text[],
  function_codes text[] not null default '{}'::text[],
  task_codes text[] not null default '{}'::text[],
  generated_prompt text not null,
  contract_template_version text not null default '1.0',
  registration_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint ai_admin_agent_registration_prompt_length
    check (length(btrim(generated_prompt)) between 20 and 20000),
  constraint ai_admin_agent_registration_payload_object
    check (jsonb_typeof(registration_payload) = 'object')
);

alter table public.ai_admin_agent_registration_details enable row level security;
revoke all on table public.ai_admin_agent_registration_details from public, anon, authenticated;

create or replace function public.submit_ai_admin_agent_registration(p_registration jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_agent_id uuid;
  v_request_id uuid;
  v_name text;
  v_code text;
  v_specialty text;
  v_description text;
  v_instructions text;
  v_prompt text;
  v_risk text;
  v_model_id uuid;
  v_provider_id uuid;
  v_products uuid[];
  v_departments text[];
  v_functions text[];
  v_tasks text[];
  v_payload jsonb;
begin
  if v_actor is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if not exists (
    select 1 from public.user_profiles p
    where p.id = v_actor and p.account_status = 'approved'
  ) then
    raise exception 'A conta não está aprovada.';
  end if;

  if not (public.is_primary_admin() or exists (
    select 1 from public.ai_admin_submitters s
    where s.user_id = v_actor and s.status = 'active'
  )) then
    raise exception 'Sem autorização para submeter cadastros de agentes.';
  end if;

  if p_registration is null or jsonb_typeof(p_registration) <> 'object' then
    raise exception 'O cadastro deve ser um objecto JSON válido.';
  end if;

  v_name := nullif(btrim(p_registration->>'name'), '');
  v_code := lower(nullif(btrim(p_registration->>'agent_code'), ''));
  v_specialty := nullif(btrim(p_registration->>'specialty'), '');
  v_description := nullif(btrim(p_registration->>'description'), '');
  v_instructions := nullif(btrim(p_registration->>'instructions'), '');
  v_prompt := nullif(btrim(p_registration->>'generated_prompt'), '');
  v_risk := coalesce(nullif(p_registration->>'risk_level',''), 'moderate');
  v_model_id := nullif(p_registration->>'model_id','')::uuid;

  if v_name is null or length(v_name) not between 2 and 120 then
    raise exception 'Nome inválido.';
  end if;
  if v_code is null or v_code !~ '^[a-z][a-z0-9_]{2,63}$' then
    raise exception 'Código inválido.';
  end if;
  if v_specialty is null or length(v_specialty) not between 2 and 160 then
    raise exception 'Especialidade inválida.';
  end if;
  if v_description is null or length(v_description) not between 10 and 3000 then
    raise exception 'Descrição funcional inválida.';
  end if;
  if v_instructions is null or length(v_instructions) not between 10 and 12000 then
    raise exception 'Instruções inválidas.';
  end if;
  if v_prompt is null or length(v_prompt) not between 20 and 20000 then
    raise exception 'Prompt profissional inválido.';
  end if;
  if v_risk not in ('low','moderate','high','critical') then
    raise exception 'Nível de risco inválido.';
  end if;
  if v_model_id is null then
    raise exception 'É obrigatório seleccionar um modelo activo.';
  end if;

  select m.provider_id into v_provider_id
  from public.ai_models m
  join public.ai_providers p on p.id = m.provider_id
  where m.id = v_model_id and m.status = 'active' and p.status = 'active';

  if v_provider_id is null then
    raise exception 'O modelo ou fornecedor não existe ou não está activo.';
  end if;

  select coalesce(array_agg(distinct x::uuid), '{}'::uuid[])
  into v_products
  from jsonb_array_elements_text(coalesce(p_registration->'product_ids','[]'::jsonb)) as t(x);

  if cardinality(v_products) > 0 and (
    select count(*) from public.products p where p.id = any(v_products)
  ) <> cardinality(v_products) then
    raise exception 'Um ou mais produtos seleccionados não existem no catálogo.';
  end if;

  select coalesce(array_agg(distinct btrim(x)), '{}'::text[])
  into v_departments
  from jsonb_array_elements_text(coalesce(p_registration->'department_codes','[]'::jsonb)) as t(x)
  where length(btrim(x)) between 2 and 100;

  select coalesce(array_agg(distinct btrim(x)), '{}'::text[])
  into v_functions
  from jsonb_array_elements_text(coalesce(p_registration->'function_codes','[]'::jsonb)) as t(x)
  where length(btrim(x)) between 2 and 100;

  select coalesce(array_agg(distinct btrim(x)), '{}'::text[])
  into v_tasks
  from jsonb_array_elements_text(coalesce(p_registration->'task_codes','[]'::jsonb)) as t(x)
  where length(btrim(x)) between 2 and 120;

  if cardinality(v_departments) = 0 or cardinality(v_functions) = 0 or cardinality(v_tasks) = 0 then
    raise exception 'Indique pelo menos um departamento, uma função e uma tarefa proposta.';
  end if;

  if exists (select 1 from public.ai_admin_agents a where a.agent_code = v_code) then
    raise exception 'Já existe um agente com este código.';
  end if;

  v_payload := jsonb_build_object(
    'specialty', v_specialty,
    'department_codes', to_jsonb(v_departments),
    'function_codes', to_jsonb(v_functions),
    'task_codes', to_jsonb(v_tasks),
    'product_ids', to_jsonb(v_products),
    'model_provider_id', v_provider_id,
    'contract_stage', 'pending_admin_review',
    'identity_stage', 'pending_approval',
    'execution_authorized', false,
    'activation_authorized', false
  );

  insert into public.ai_admin_agents
    (name, agent_code, description, instructions, model_id,
     autonomy_level, status, created_by, updated_by, configuration)
  values
    (v_name, v_code, v_description, v_instructions, v_model_id,
     'approval_required', 'draft', v_actor, v_actor,
     v_payload || jsonb_build_object('generated_prompt', v_prompt))
  returning id into v_agent_id;

  insert into public.ai_admin_agent_registration_details
    (agent_id, model_provider_id, requested_product_ids, department_codes,
     function_codes, task_codes, generated_prompt, registration_payload)
  values
    (v_agent_id, v_provider_id, v_products, v_departments,
     v_functions, v_tasks, v_prompt, p_registration);

  insert into public.ai_admin_approval_requests
    (agent_id, requested_by, operation_code, operation_description,
     risk_level, request_payload, status)
  values
    (v_agent_id, v_actor, 'agent_registration',
     'Cadastro oficial de agente IA para validação administrativa, contrato e identidade.',
     v_risk,
     jsonb_build_object(
       'agent_id', v_agent_id,
       'agent_code', v_code,
       'requested_stage', 'registration_review',
       'execution_authorized', false,
       'activation_authorized', false,
       'contract_required', true,
       'product_association_requires_contract_review', true
     ),
     'pending')
  returning id into v_request_id;

  insert into public.audit_logs
    (user_id, action, entity_type, entity_id, old_data, new_data, reason)
  values
    (v_actor, 'ai_admin_agent_registration_submitted', 'ai_admin_agent',
     v_agent_id, '{}'::jsonb,
     jsonb_build_object('approval_request_id', v_request_id,
       'status', 'draft', 'execution_authorized', false,
       'activation_authorized', false),
     'Cadastro oficial submetido para validação administrativa.');

  return jsonb_build_object(
    'success', true,
    'agent_id', v_agent_id,
    'approval_request_id', v_request_id,
    'agent_status', 'draft',
    'approval_status', 'pending',
    'execution_authorized', false,
    'activation_authorized', false
  );
end;
$function$;

revoke all on function public.submit_ai_admin_agent_registration(jsonb) from public, anon;
grant execute on function public.submit_ai_admin_agent_registration(jsonb) to authenticated;

commit;