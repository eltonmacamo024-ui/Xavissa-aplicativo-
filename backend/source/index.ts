import { createClient } from "npm:@supabase/supabase-js@2";
import { isAllowedOrigin, validProviderBaseUrl, validIntegrationType, validUuid, validSecret } from "./policy.mjs";
import { writeAudit } from "./audit.mjs";
import { deleteVaultSecretBestEffort } from "./vault-operations.mjs";
import { fetchAllModelPages } from "./model-pagination.mjs";
import { buildInferenceRequest, parseInferenceResponse } from "./inference-protocol.mjs";
import { isProviderInferenceAllowed } from "./provider-status.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;



function getCorsHeaders(origin: string | null) {
  const allowed = isAllowedOrigin(origin);

  return {
    ...(allowed && origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function response(
  data: unknown,
  status = 200,
  origin: string | null = null,
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...getCorsHeaders(origin),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

type ProviderAdapter = {
  code: string;
  canonicalBaseUrl: string;
  modelsUrl: string;
  authHeaders: (apiKey: string) => Record<string, string>;
  label: string;
};

function getProviderAdapter(providerCode: unknown): ProviderAdapter | null {
  const code = typeof providerCode === "string"
    ? providerCode.trim().toLowerCase()
    : "";

  if (code === "openai") {
    return {
      code: "openai",
      canonicalBaseUrl: "https://api.openai.com/v1",
      modelsUrl: "https://api.openai.com/v1/models",
      authHeaders: (apiKey) => ({ Authorization: `Bearer ${apiKey}` }),
      label: "OpenAI",
    };
  }

  if (code === "anthropic") {
    return {
      code: "anthropic",
      canonicalBaseUrl: "https://api.anthropic.com/v1",
      modelsUrl: "https://api.anthropic.com/v1/models?limit=1000",
      authHeaders: (apiKey) => ({
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      }),
      label: "Anthropic",
    };
  }

  if (["google", "gemini", "google_gemini"].includes(code)) {
    return {
      code: "google",
      canonicalBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
      modelsUrl: "https://generativelanguage.googleapis.com/v1beta/models",
      authHeaders: (apiKey) => ({ "x-goog-api-key": apiKey }),
      label: "Google Gemini",
    };
  }

  return null;
}

type ProviderCredentialResult =
  | { errorResponse: Response; apiKey?: never }
  | { apiKey: string; errorResponse?: never };

async function getProviderCredential(
  adminClient: ReturnType<typeof createClient<any>>,
  providerId: string,
  origin: string | null,
  purpose: "connection" | "models",
): Promise<ProviderCredentialResult> {
  const { data: credential, error: credentialError } = await adminClient
    .from("ai_provider_credentials")
    .select("id, vault_secret_id, status")
    .eq("provider_id", providerId)
    .maybeSingle();

  if (credentialError) {
    console.error("CREDENTIAL READ ERROR:", credentialError.message);
    return {
      errorResponse: response(
        { error: "Não foi possível consultar a credencial." },
        500,
        origin,
      ),
    };
  }

  if (!credential || credential.status !== "configured") {
    return {
      errorResponse: purpose === "connection"
        ? response({
            success: false,
            connection: "not_configured",
            authentication: "not_tested",
            message: "Não existe uma credencial configurada.",
          }, 200, origin)
        : response({
            error: "Não existe uma credencial válida configurada para este fornecedor.",
          }, 409, origin),
    };
  }

  if (!validUuid(credential.vault_secret_id)) {
    return {
      errorResponse: response(
        { error: "Referência de credencial inválida." },
        500,
        origin,
      ),
    };
  }

  const { data: apiKey, error: vaultError } = await adminClient.rpc(
    "ai_vault_get_secret",
    { p_secret_id: credential.vault_secret_id },
  );

  if (vaultError || typeof apiKey !== "string" || !apiKey.trim()) {
    console.error(
      "VAULT READ ERROR:",
      vaultError?.message ?? "Credencial vazia.",
    );
    return {
      errorResponse: response(
        { error: "Não foi possível recuperar a credencial." },
        500,
        origin,
      ),
    };
  }

  return { apiKey };
}

async function testModelInference(
  adminClient: ReturnType<typeof createClient<any>>,
  providerId: string,
  userId: string,
  modelId: unknown,
  prompt: unknown,
  origin: string | null,
) {
  if (typeof modelId !== "string" || !/^[a-zA-Z0-9._:/-]{1,180}$/.test(modelId)) {
    return response({ error: "Identificador de modelo inválido." }, 400, origin);
  }
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000) {
    return response({ error: "A mensagem de teste deve conter entre 1 e 4.000 caracteres." }, 400, origin);
  }

  const { data: provider, error: providerError } = await adminClient
    .from("ai_providers")
    .select("id, provider_code, api_base_url, status")
    .eq("id", providerId)
    .single();
  if (providerError || !provider) return response({ error: "Fornecedor não encontrado." }, 404, origin);
  if (!isProviderInferenceAllowed(provider.status)) {
    return response({
      success: false,
      error: "A inferência está bloqueada porque o fornecedor não está activo.",
      code: "PROVIDER_NOT_ACTIVE",
      provider_status: provider.status ?? null,
    }, 409, origin);
  }

  const adapter = getProviderAdapter(provider.provider_code);
  if (!adapter) return response({ error: "Este fornecedor ainda não possui um adaptador oficial suportado." }, 400, origin);
  if (provider.api_base_url !== adapter.canonicalBaseUrl) {
    return response({ error: "O endereço API configurado não corresponde ao endpoint autorizado." }, 400, origin);
  }
  if (adapter.code === "google" && !/^models\/[a-zA-Z0-9._-]{1,150}$/.test(modelId)) {
    return response({ error: "Identificador Gemini inválido. Seleccione um modelo do catálogo." }, 400, origin);
  }
  if (adapter.code !== "google" && !/^[a-zA-Z0-9._:-]{1,160}$/.test(modelId)) {
    return response({ error: "Identificador de modelo inválido." }, 400, origin);
  }

  const credentialResult = await getProviderCredential(adminClient, providerId, origin, "connection");
  if (credentialResult.errorResponse) return credentialResult.errorResponse;
  const apiKey = credentialResult.apiKey!;

  // Validate the selected model against the catalogue exposed by this credential.
  const catalogueController = new AbortController();
  const catalogueTimeout = setTimeout(() => catalogueController.abort(), 15000);
  try {
    const catalogue = await fetchAllModelPages({
      providerCode: adapter.code,
      modelsUrl: adapter.modelsUrl,
      maxPages: 10,
      maxItems: 10000,
      fetchPage: async (pageUrl: string) => {
        const pageResponse = await fetch(pageUrl, {
          method: "GET",
          headers: { ...adapter.authHeaders(apiKey), Accept: "application/json" },
          signal: catalogueController.signal,
          redirect: "error",
        });
        if (!pageResponse.ok) {
          const status = pageResponse.status;
          await pageResponse.body?.cancel();
          return { ok: false, status, payload: null };
        }
        return { ok: true, status: pageResponse.status, payload: await pageResponse.json() };
      },
    });
    if ("error" in catalogue) {
      return response({ error: "Não foi possível validar o modelo no catálogo do fornecedor.", http_status: catalogue.status }, 502, origin);
    }
    if (!catalogue.items.some((item: any) => (adapter.code === "google" ? item.name === modelId : item.id === modelId))) {
      return response({ error: "O modelo seleccionado não consta do catálogo disponível para esta credencial." }, 400, origin);
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return response({ error: timedOut ? "A validação do catálogo excedeu 15 segundos." : "Falha ao validar o modelo no catálogo do fornecedor." }, 502, origin);
  } finally {
    clearTimeout(catalogueTimeout);
  }

  const inferenceRequest = buildInferenceRequest(adapter.code, modelId, prompt.trim(), apiKey);
  const { endpoint, body, headers } = inferenceRequest;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  let result: Record<string, unknown>;
  try {
    const apiResponse = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: "error",
    });
    const payload = await apiResponse.json().catch(() => ({}));
    if (!apiResponse.ok) {
      const providerMessage = adapter.code === "google"
        ? payload?.error?.message
        : payload?.error?.message ?? payload?.message;
      result = {
        success: false,
        http_status: apiResponse.status,
        error: typeof providerMessage === "string" ? providerMessage.slice(0, 500) : "O fornecedor recusou o pedido.",
        model: modelId,
      };
    } else {
      const parsed = parseInferenceResponse(adapter.code, payload, modelId);
      result = {
        success: parsed.success,
        model: parsed.model,
        response: parsed.response,
        usage: parsed.usage,
        http_status: apiResponse.status,
        response_id: parsed.responseId,
        ...(parsed.error ? { error: parsed.error } : {}),
      };
    }
  } catch (error) {
    result = {
      success: false,
      model: modelId,
      error: error instanceof Error && error.name === "AbortError"
        ? "O teste excedeu o limite de 45 segundos."
        : "Não foi possível concluir a chamada ao modelo.",
    };
  } finally {
    clearTimeout(timeout);
  }

  const auditResult = await writeAudit(adminClient, {
    provider_id: providerId,
    user_id: userId,
    action: "model_inference_tested",
    entity_type: "ai_model",
    new_data: {
      model_id: modelId,
      provider_code: adapter.code,
      success: result.success === true,
      http_status: result.http_status ?? null,
      tested_at: new Date().toISOString(),
    },
  });
  return response({ ...result, audit_recorded: auditResult.recorded }, 200, origin);
}

async function testProviderConnection(
  adminClient: ReturnType<typeof createClient<any>>,
  providerId: string,
  userId: string,
  origin: string | null,
) {
  const { data: provider, error: providerError } = await adminClient
    .from("ai_providers")
    .select("id, provider_code, provider_name, api_base_url, status")
    .eq("id", providerId)
    .single();

  if (providerError || !provider) {
    return response({ error: "Fornecedor não encontrado." }, 404, origin);
  }

  const adapter = getProviderAdapter(provider.provider_code);
  if (!adapter) {
    return response({
      error: "Este fornecedor ainda não possui um adaptador oficial suportado.",
      code: "UNSUPPORTED_PROVIDER",
    }, 400, origin);
  }

  if (provider.api_base_url !== adapter.canonicalBaseUrl) {
    return response({
      error: "O endereço API configurado não corresponde ao endpoint autorizado deste fornecedor.",
      code: "UNAUTHORIZED_API_BASE_URL",
    }, 400, origin);
  }

  const credentialResult = await getProviderCredential(
    adminClient,
    providerId,
    origin,
    "connection",
  );
  if (credentialResult.errorResponse) return credentialResult.errorResponse;
  const apiKey = credentialResult.apiKey!;

  let result: {
    success: boolean;
    connection: string;
    authentication: string;
    provider: string;
    reason?: string;
    http_status?: number;
    message: string;
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const apiResponse = await fetch(adapter.modelsUrl, {
      method: "GET",
      headers: {
        ...adapter.authHeaders(apiKey),
        Accept: "application/json",
      },
      signal: controller.signal,
      redirect: "error",
    });

    const status = apiResponse.status;
    await apiResponse.body?.cancel();

    if (status >= 200 && status < 300) {
      result = {
        success: true,
        connection: "connected",
        authentication: "valid",
        provider: adapter.code,
        http_status: status,
        message: `Ligação à ${adapter.label} estabelecida com sucesso.`,
      };
    } else if (status === 401) {
      result = {
        success: false,
        connection: "connected",
        authentication: "invalid",
        provider: adapter.code,
        reason: "invalid_api_key",
        http_status: status,
        message: `${adapter.label} rejeitou a credencial. Verifique a chave API.`,
      };
    } else if (status === 403) {
      result = {
        success: false,
        connection: "connected",
        authentication: "not_confirmed",
        provider: adapter.code,
        reason: "access_forbidden",
        http_status: status,
        message: `A ligação à ${adapter.label} foi estabelecida, mas o acesso foi recusado.`,
      };
    } else if (status === 429) {
      result = {
        success: false,
        connection: "reachable",
        authentication: "not_confirmed",
        provider: adapter.code,
        reason: "rate_limited",
        http_status: status,
        message: `${adapter.label} respondeu com limite de pedidos ou quota excedida. A validade da chave não foi confirmada.`,
      };
    } else {
      result = {
        success: false,
        connection: "reachable",
        authentication: "not_confirmed",
        provider: adapter.code,
        reason: "provider_error",
        http_status: status,
        message: `${adapter.label} respondeu, mas não foi possível confirmar a autenticação.`,
      };
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    result = {
      success: false,
      connection: "failed",
      authentication: "not_confirmed",
      provider: adapter.code,
      reason: timedOut ? "timeout" : "network_error",
      message: timedOut
        ? `O teste à ${adapter.label} excedeu o tempo limite de 10 segundos.`
        : `Não foi possível estabelecer ligação à ${adapter.label}.`,
    };
  } finally {
    clearTimeout(timeout);
  }

  const auditResult = await writeAudit(adminClient, {
    provider_id: providerId,
    user_id: userId,
    action: "provider_connection_tested",
    entity_type: "ai_provider",
    new_data: {
      connection: result.connection,
      authentication: result.authentication,
      reason: result.reason ?? null,
      http_status: result.http_status ?? null,
      tested_at: new Date().toISOString(),
    },
  });

  return response(
    { ...result, audit_recorded: auditResult.recorded },
    200,
    origin,
  );
}

async function listAvailableModels(
  adminClient: ReturnType<typeof createClient<any>>,
  providerId: string,
  origin: string | null,
) {
  const { data: provider, error: providerError } = await adminClient
    .from("ai_providers")
    .select("id, provider_code, api_base_url")
    .eq("id", providerId)
    .single();

  if (providerError || !provider) {
    return response({ error: "Fornecedor não encontrado." }, 404, origin);
  }

  const adapter = getProviderAdapter(provider.provider_code);
  if (!adapter) {
    return response({
      error: "Este fornecedor ainda não possui um adaptador oficial suportado.",
      code: "UNSUPPORTED_PROVIDER",
    }, 400, origin);
  }

  if (provider.api_base_url !== adapter.canonicalBaseUrl) {
    return response({
      error: "O endereço API configurado não corresponde ao endpoint autorizado deste fornecedor.",
      code: "UNAUTHORIZED_API_BASE_URL",
    }, 400, origin);
  }

  const credentialResult = await getProviderCredential(
    adminClient,
    providerId,
    origin,
    "models",
  );
  if (credentialResult.errorResponse) return credentialResult.errorResponse;
  const apiKey = credentialResult.apiKey!;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const paginated = await fetchAllModelPages({
      providerCode: adapter.code, modelsUrl: adapter.modelsUrl, maxPages: 10, maxItems: 10000,
      fetchPage: async (pageUrl: string) => {
        const apiResponse = await fetch(pageUrl, { method: "GET", headers: { ...adapter.authHeaders(apiKey), Accept: "application/json" }, signal: controller.signal, redirect: "error" });
        if (!apiResponse.ok) { const status = apiResponse.status; await apiResponse.body?.cancel(); return { ok: false, status, payload: null }; }
        return { ok: true, status: apiResponse.status, payload: await apiResponse.json() };
      },
    });
    if ("error" in paginated) {
      const status = paginated.status;
      const message = status === 401 ? adapter.label + " rejeitou a credencial." : status === 403 ? adapter.label + " recusou o acesso a esta operação." : status === 429 ? adapter.label + " aplicou um limite de pedidos ou quota." : adapter.label + " devolveu um erro HTTP " + status + ".";
      return response({ success: false, error: message, http_status: status, pages_fetched: paginated.pagesFetched }, status === 429 ? 429 : 502, origin);
    }
    const models: Record<string, unknown>[] = [];
    for (const item of paginated.items) {
      if (adapter.code === "openai") models.push({ id: item.id, object: typeof item.object === "string" ? item.object : null, created: typeof item.created === "number" ? item.created : null, owned_by: typeof item.owned_by === "string" ? item.owned_by : null });
      else if (adapter.code === "anthropic") models.push({ id: item.id, display_name: typeof item.display_name === "string" ? item.display_name : item.id, created_at: typeof item.created_at === "string" ? item.created_at : null, type: typeof item.type === "string" ? item.type : "model" });
      else models.push({ id: item.name, display_name: typeof item.displayName === "string" ? item.displayName : item.name, description: typeof item.description === "string" ? item.description : null, supported_generation_methods: Array.isArray(item.supportedGenerationMethods) ? item.supportedGenerationMethods.filter((method: unknown) => typeof method === "string") : [], input_token_limit: typeof item.inputTokenLimit === "number" ? item.inputTokenLimit : null, output_token_limit: typeof item.outputTokenLimit === "number" ? item.outputTokenLimit : null });
    }
    models.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    return response({ success: true, provider: adapter.code, count: models.length, pages_fetched: paginated.pagesFetched, truncated: paginated.truncated, models }, 200, origin);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    console.error(`${adapter.code.toUpperCase()} MODEL LIST ERROR:`, timedOut ? "timeout" : "network error");
    return response({
      error: timedOut
        ? `A consulta à ${adapter.label} excedeu o tempo limite.`
        : `Não foi possível consultar os modelos da ${adapter.label}.`,
    }, 502, origin);
  } finally {
    clearTimeout(timeout);
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");

  // A mesma regra é usada aqui e nos cabeçalhos CORS para evitar
  // divergência entre a autorização da origem e a resposta do navegador.
  if (origin && !isAllowedOrigin(origin)) {
    return new Response(
      JSON.stringify({ error: "Origem não autorizada." }),
      {
        status: 403,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Vary": "Origin",
        },
      },
    );
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: getCorsHeaders(origin),
    });
  }

  if (req.method !== "POST") {
    return response(
      { error: "Método não permitido." },
      405,
      origin,
    );
  }

  try {
    if (
      !SUPABASE_URL ||
      !SUPABASE_ANON_KEY ||
      !SUPABASE_SERVICE_ROLE_KEY
    ) {
      return response(
        { error: "Configuração do servidor incompleta." },
        500,
        origin,
      );
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return response(
        { error: "Autenticação necessária." },
        401,
        origin,
      );
    }

    const userClient = createClient<any>(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        global: {
          headers: { Authorization: authorization },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return response(
        { error: "Sessão inválida." },
        401,
        origin,
      );
    }

    const { data: primaryAdmin, error: permissionError } =
      await userClient.rpc("is_primary_admin");

    if (permissionError || primaryAdmin !== true) {
      return response(
        { error: "Sem autorização para administrar a IA." },
        403,
        origin,
      );
    }

    const adminClient = createClient<any>(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

        const MAX_BODY_BYTES = 16 * 1024;

    const contentLength = Number(
      req.headers.get("Content-Length") ?? "0",
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_BODY_BYTES
    ) {
      return response(
        { error: "Pedido demasiado grande. Limite: 16 KB." },
        413,
        origin,
      );
    }

    const reader = req.body?.getReader();

    if (!reader) {
      return response(
        { error: "O pedido não contém dados." },
        400,
        origin,
      );
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // A leitura já foi interrompida.
        }

        return response(
          { error: "Pedido demasiado grande. Limite: 16 KB." },
          413,
          origin,
        );
      }

      chunks.push(value);
    }

    const bodyBytes = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      bodyBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    let body: Record<string, unknown>;

    try {
      const rawBody = new TextDecoder().decode(bodyBytes);
      const parsed: unknown = JSON.parse(rawBody);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        return response(
          { error: "Pedido inválido." },
          400,
          origin,
        );
      }

      body = parsed as Record<string, unknown>;
    } catch {
      return response(
        { error: "O corpo do pedido não contém JSON válido." },
        400,
        origin,
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.action !== "string"
    ) {
      return response(
        { error: "Pedido inválido." },
        400,
        origin,
      );
    }

    const action = body.action;

    // ==================================================
    // LISTAR FORNECEDORES
    // ==================================================

    if (action === "list_providers") {
      const { data, error } = await adminClient
        .from("ai_providers")
        .select(
          "id, provider_code, provider_name, description, api_base_url, integration_type, status, is_default, created_at, updated_at",
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      return response(
        { success: true, providers: data },
        200,
        origin,
      );
    }

    // ==================================================
    // CRIAR FORNECEDOR
    // ==================================================

    if (action === "create_provider") {
      const {
        provider_code,
        provider_name,
        description,
        api_base_url,
        integration_type,
      } = body;

      if (
        typeof provider_code !== "string" ||
        !/^[a-z0-9_-]{2,40}$/.test(provider_code)
      ) {
        return response(
          { error: "Código de fornecedor inválido." },
          400,
          origin,
        );
      }

      if (
        typeof provider_name !== "string" ||
        provider_name.trim().length < 2 ||
        provider_name.trim().length > 120
      ) {
        return response(
          { error: "Nome do fornecedor inválido." },
          400,
          origin,
        );
      }

      if (
        integration_type !== undefined &&
        !validIntegrationType(integration_type)
      ) {
        return response(
          { error: "Tipo de integração inválido." },
          400,
          origin,
        );
      }

      if (!validProviderBaseUrl(provider_code, api_base_url)) {
        return response(
          { error: "Endereço API inválido." },
          400,
          origin,
        );
      }

    
if (
  description !== undefined &&
  description !== null &&
  (
    typeof description !== "string" ||
    description.trim().length > 500
  )
) {
  return response(
    { error: "Descrição inválida. O limite é de 500 caracteres." },
    400,
    origin,
  );
}


      const { data, error } = await adminClient
        .from("ai_providers")
        .insert({
          provider_code: provider_code.trim(),
          provider_name: provider_name.trim(),
          description: typeof description === "string"
  ? description.trim() || null
  : null,
          api_base_url: api_base_url || null,
          integration_type: integration_type ?? "api",
          status: "inactive",
          is_default: false,
          created_by: user.id,
        })
        .select(
          "id, provider_code, provider_name, description, api_base_url, integration_type, status, is_default, created_at, updated_at",
        )
        .single();

      if (error) {
  if (error.code === "23505") {
    return response(
      {
        success: false,
        error: "Já existe um fornecedor com este código.",
        code: "PROVIDER_ALREADY_EXISTS",
      },
      409,
      origin,
    );
  }

  throw error;
}

      const auditResult = await writeAudit(adminClient, {
        provider_id: data.id,
        user_id: user.id,
        action: "provider_created",
        entity_type: "ai_provider",
        new_data: {
          provider_code: data.provider_code,
          provider_name: data.provider_name,
          status: data.status,
        },
      });

      return response(
        {
          success: true,
          message: "Fornecedor criado com sucesso.",
          provider: data,
          audit_recorded: auditResult.recorded,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // ACTUALIZAR FORNECEDOR
    // ==================================================

    if (action === "update_provider") {
      const { provider_id, changes } = body;

      if (
        !validUuid(provider_id) ||
        !changes ||
        typeof changes !== "object" ||
        Array.isArray(changes)
      ) {
        return response(
          { error: "Dados inválidos." },
          400,
          origin,
        );
      }

      const changesRecord = changes as Record<string, unknown>;

      const allowedFields = [
        "provider_name",
        "description",
        "api_base_url",
        "integration_type",
      ];
      const unknownFields = Object.keys(changesRecord).filter(
        (field) => !allowedFields.includes(field),
      );

      if (unknownFields.length > 0) {
        return response(
          {
            success: false,
            error: "O pedido contém campos não autorizados.",
            code: "INVALID_UPDATE_FIELDS",
          },
          400,
          origin,
        );
      }
      const cleanChanges: Record<string, unknown> = {};

      for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(changesRecord, field)) {
          cleanChanges[field] = changesRecord[field];
        }
      }

      if (Object.keys(cleanChanges).length === 0) {
        return response(
          { error: "Nenhuma alteração válida." },
          400,
          origin,
        );
      }

      if (
        cleanChanges.provider_name !== undefined &&
        (
          typeof cleanChanges.provider_name !== "string" ||
          (cleanChanges.provider_name as string).trim().length < 2 ||
          (cleanChanges.provider_name as string).trim().length > 120
        )
      ) {
        return response(
          { error: "Nome inválido." },
          400,
          origin,
        );
      }

      
      if (
        cleanChanges.description !== undefined &&
        cleanChanges.description !== null &&
        (
          typeof cleanChanges.description !== "string" ||
          cleanChanges.description.trim().length > 500
        )
      ) {
        return response(
          { error: "Descrição inválida. O limite é de 500 caracteres." },
          400,
          origin,
        );
      }


      if (
        cleanChanges.integration_type !== undefined &&
        !validIntegrationType(cleanChanges.integration_type)
      ) {
        return response(
          { error: "Tipo de integração inválido." },
          400,
          origin,
        );
      }

      if (typeof cleanChanges.description === "string") {
        cleanChanges.description =
          cleanChanges.description.trim() || null;
      }

      if (typeof cleanChanges.provider_name === "string") {
        cleanChanges.provider_name =
          cleanChanges.provider_name.trim();
      }

      const { data: oldProvider, error: readError } =
        await adminClient
          .from("ai_providers")
          .select(
            "id, provider_code, provider_name, description, api_base_url, integration_type, status, is_default",
          )
          .eq("id", provider_id)
          .single();

      if (readError?.code === "PGRST116" || (!readError && !oldProvider)) {
  return response(
    {
      success: false,
      error: "Fornecedor não encontrado.",
      code: "PROVIDER_NOT_FOUND",
    },
    404,
    origin,
  );
}

if (readError) throw readError;

      const effectiveBaseUrl = Object.prototype.hasOwnProperty.call(
        cleanChanges,
        "api_base_url",
      )
        ? cleanChanges.api_base_url
        : oldProvider.api_base_url;

      if (!validProviderBaseUrl(oldProvider.provider_code, effectiveBaseUrl)) {
        return response(
          {
            success: false,
            error: "O endpoint não está na lista autorizada para este fornecedor.",
            code: "UNAUTHORIZED_API_BASE_URL",
          },
          400,
          origin,
        );
      }

      const { data, error } = await adminClient
        .from("ai_providers")
        .update({
          ...cleanChanges,
          updated_at: new Date().toISOString(),
        })
        .eq("id", provider_id)
        .select(
          "id, provider_code, provider_name, description, api_base_url, integration_type, status, is_default, created_at, updated_at",
        )
        .single();

      if (error?.code === "PGRST116" || (!error && !data)) {
  return response(
    {
      success: false,
      error: "Fornecedor não encontrado ou já não disponível para atualização.",
      code: "PROVIDER_NOT_FOUND",
    },
    404,
    origin,
  );
}

if (error) throw error;

      const auditResult = await writeAudit(adminClient, {
        provider_id,
        user_id: user.id,
        action: "provider_updated",
        entity_type: "ai_provider",
        old_data: oldProvider,
        new_data: data,
      });

      return response(
        {
          success: true,
          message: "Fornecedor actualizado.",
          provider: data,
          audit_recorded: auditResult.recorded,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // ALTERAR ESTADO DO FORNECEDOR
    // ==================================================

    // ==================================================
    // FLUXO DE APROVAÇÃO DE ACTIVAÇÃO DO FORNECEDOR
    // ==================================================

    if (action === "request_provider_activation") {
      const { provider_id, reason, expires_in_hours = 24 } = body;
      if (!validUuid(provider_id) || typeof reason !== "string" ||
          reason.trim().length < 5 || reason.trim().length > 2000 ||
          typeof expires_in_hours !== "number" || !Number.isInteger(expires_in_hours) || expires_in_hours < 1 ||
          expires_in_hours > 72) {
        return response({ success: false, error: "Fornecedor, justificação ou prazo inválido.", code: "INVALID_ACTIVATION_REQUEST" }, 400, origin);
      }
      const { data, error } = await userClient.rpc("request_ai_provider_activation", {
        p_provider_id: provider_id,
        p_reason: reason.trim(),
        p_expires_in_hours: expires_in_hours,
      });
      if (error) {
        return response({ success: false, error: "Não foi possível registar o pedido de activação.", code: "PROVIDER_ACTIVATION_REQUEST_FAILED" }, error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 400, origin);
      }
      return response({ success: true, request_id: data, message: "Pedido de activação registado para revisão administrativa." }, 200, origin);
    }

    if (action === "review_provider_activation") {
      const { request_id, decision, reason } = body;
      if (!validUuid(request_id) || typeof decision !== "string" || !["approved", "rejected"].includes(decision) ||
          typeof reason !== "string" || reason.trim().length < 5 ||
          reason.trim().length > 2000) {
        return response({ success: false, error: "Pedido, decisão ou justificação inválidos.", code: "INVALID_ACTIVATION_REVIEW" }, 400, origin);
      }
      const { data, error } = await userClient.rpc("review_ai_provider_activation", {
        p_request_id: request_id,
        p_decision: decision,
        p_reason: reason.trim(),
      });
      if (error) {
        return response({ success: false, error: "Não foi possível registar a decisão do pedido.", code: "PROVIDER_ACTIVATION_REVIEW_FAILED" }, error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 400, origin);
      }
      return response({ success: true, request: Array.isArray(data) ? data[0] : data }, 200, origin);
    }

    if (action === "execute_provider_activation") {
      const { request_id, reason } = body;
      if (!validUuid(request_id) || typeof reason !== "string" ||
          reason.trim().length < 5 || reason.trim().length > 2000) {
        return response({ success: false, error: "Pedido ou justificação de execução inválidos.", code: "INVALID_ACTIVATION_EXECUTION" }, 400, origin);
      }
      const { data, error } = await userClient.rpc("execute_ai_provider_activation", {
        p_request_id: request_id,
        p_confirmation_reason: reason.trim(),
      });
      if (error) {
        return response({ success: false, error: "Não foi possível executar a activação aprovada.", code: "PROVIDER_ACTIVATION_EXECUTION_FAILED" }, error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 400, origin);
      }
      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.request_id || result.status !== "active" || !result.audit_id) {
        return response({ success: false, error: "A execução não devolveu confirmação auditável.", code: "PROVIDER_ACTIVATION_EXECUTION_UNCONFIRMED" }, 500, origin);
      }
      return response({ success: true, provider: result, audit_recorded: true }, 200, origin);
    }

    if (action === "set_provider_status") {
      const { provider_id, status } = body;

      const allowedProviderStatuses: string[] = [
        "active",
        "inactive",
        "maintenance",
      ];

      if (
        !validUuid(provider_id) ||
        typeof status !== "string" ||
        !allowedProviderStatuses.includes(status)
      ) {
        return response({ error: "Estado inválido." }, 400, origin);
      }

      // Activation remains blocked until a separate, valid human approval
      // workflow is implemented and verified end-to-end.
      if (status === "active") {
        return response(
          {
            success: false,
            error: "A activação directa está bloqueada. É necessária uma aprovação humana válida.",
            code: "HUMAN_APPROVAL_REQUIRED",
          },
          403,
          origin,
        );
      }

      const { data, error } = await userClient.rpc(
        "set_ai_provider_status_with_audit",
        {
          p_provider_id: provider_id,
          p_status: status,
          p_actor_user_id: user.id,
        },
      );

      if (error) {
        console.error("PROVIDER STATUS TRANSACTION ERROR:", error.message);
        return response(
          {
            success: false,
            error: "Não foi possível alterar o estado e confirmar a auditoria. Nenhuma alteração foi confirmada.",
            code: "PROVIDER_STATUS_TRANSACTION_FAILED",
          },
          error.code === "P0002" ? 404 : error.code === "42501" ? 403 : 500,
          origin,
        );
      }

      const provider = Array.isArray(data) ? data[0] : data;
      if (!provider?.provider_id || provider.status !== status) {
        return response(
          {
            success: false,
            error: "A operação transaccional não devolveu confirmação válida.",
            code: "PROVIDER_STATUS_TRANSACTION_UNCONFIRMED",
          },
          500,
          origin,
        );
      }

      return response(
        {
          success: true,
          message: "Estado actualizado e auditoria registada na mesma transacção.",
          provider: {
            id: provider.provider_id,
            status: provider.status,
            updated_at: provider.updated_at,
          },
          audit_recorded: true,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // REGISTAR NOVA CREDENCIAL
    // ==================================================

    if (action === "save_provider_credential") {
      const { provider_id, api_key } = body;

      if (
        !validUuid(provider_id) ||
        !validSecret(api_key)
      ) {
        return response(
          { error: "Dados da credencial inválidos." },
          400,
          origin,
        );
      }

      // Runtime validators above establish these values as strings.
      const providerId = provider_id as string;
      const secret = (api_key as string).trim();

      const { data: provider, error: providerError } =
        await adminClient
          .from("ai_providers")
          .select("id, provider_code, provider_name")
          .eq("id", providerId)
          .single();

      if (providerError || !provider) {
        return response(
          { error: "Fornecedor não encontrado." },
          404,
          origin,
        );
      }

      const { data: existing, error: existingError } =
        await adminClient
          .from("ai_provider_credentials")
          .select("id")
          .eq("provider_id", providerId)
          .maybeSingle();

      if (existingError) {
        console.error(
          "EXISTING CREDENTIAL ERROR:",
          existingError.message,
        );

        return response(
          { error: "Não foi possível verificar a credencial existente." },
          500,
          origin,
        );
      }

      if (existing) {
        return response(
          {
            error: "Este fornecedor já possui uma credencial. Utilize a operação de actualização.",
          },
          409,
          origin,
        );
      }

      const { data: secretId, error: vaultError } =
        await adminClient.rpc("ai_vault_create_secret", {
          p_secret: secret,
          p_name: `${provider.provider_code}_api_key`,
          p_description:
            `Credencial API do fornecedor ${provider.provider_name}`,
        });

      if (vaultError || !secretId) {
        console.error(
          "VAULT CREATE ERROR:",
          vaultError?.message,
        );

        return response(
          { error: "Não foi possível guardar a credencial." },
          500,
          origin,
        );
      }

      const { data: credential, error: insertError } =
        await adminClient
          .from("ai_provider_credentials")
          .insert({
            provider_id,
            vault_secret_id: secretId,
            secret_name: `${provider.provider_code}_api_key`,
            status: "configured",
          })
          .select(
            "id, provider_id, vault_secret_id, secret_name, status, created_at, updated_at",
          )
          .single();

      if (insertError || !credential) {
        const cleanupSucceeded = await deleteVaultSecretBestEffort(
          adminClient,
          secretId,
        );

        console.error(
          "CREDENTIAL INSERT ERROR:",
          insertError?.message,
        );

        if (!cleanupSucceeded) {
          return response(
            {
              success: false,
              partial: true,
              requires_admin_review: true,
              code: "VAULT_SECRET_ORPHANED",
              error:
                "A credencial não foi associada ao fornecedor e não foi possível confirmar a remoção do segredo criado no Vault. É necessária uma verificação administrativa.",
            },
            500,
            origin,
          );
        }

        return response(
          { error: "Não foi possível associar a credencial ao fornecedor. O segredo temporário foi removido do Vault." },
          500,
          origin,
        );
      }

      const auditResult = await writeAudit(adminClient, {
        provider_id,
        user_id: user.id,
        action: "provider_credential_created",
        entity_type: "ai_provider_credential",
        new_data: {
          status: "configured",
          secret_name: credential.secret_name,
        },
      });

      return response(
        {
          success: true,
          message: "Credencial guardada com segurança.",
          credential: {
            id: credential.id,
            provider_id: credential.provider_id,
            secret_name: credential.secret_name,
            status: credential.status,
            created_at: credential.created_at,
          },
          audit_recorded: auditResult.recorded,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // ACTUALIZAR CREDENCIAL
    // ==================================================

    if (action === "update_provider_credential") {
      const { provider_id, api_key } = body;

      if (
        !validUuid(provider_id) ||
        !validSecret(api_key)
      ) {
        return response(
          { error: "Dados da credencial inválidos." },
          400,
          origin,
        );
      }

      // Runtime validators above establish these values as strings.
      const providerId = provider_id as string;
      const secret = (api_key as string).trim();

      const { data: credential, error: credentialError } =
        await adminClient
          .from("ai_provider_credentials")
          .select(
            "id, provider_id, vault_secret_id, secret_name, status",
          )
          .eq("provider_id", providerId)
          .single();

      if (credentialError || !credential) {
        return response(
          { error: "Credencial não encontrada." },
          404,
          origin,
        );
      }

      const { error: vaultError } = await adminClient.rpc(
        "ai_vault_update_secret",
        {
          p_secret_id: credential.vault_secret_id,
          p_secret: secret,
        },
      );

      if (vaultError) {
        console.error(
          "VAULT UPDATE ERROR:",
          vaultError.message,
        );

        return response(
          { error: "Não foi possível actualizar a credencial." },
          500,
          origin,
        );
      }

      const { data: updated, error: updateError } =
        await adminClient
          .from("ai_provider_credentials")
          .update({
            status: "configured",
            updated_at: new Date().toISOString(),
          })
          .eq("id", credential.id)
          .select(
            "id, provider_id, secret_name, status, updated_at",
          )
          .single()

      if (updateError || !updated) {
        console.error(
          "CREDENTIAL UPDATE ERROR:",
          updateError?.message,
        );

        return response(
          {
            success: false,
            partial: true,
            requires_admin_review: true,
            error:
              "A credencial foi actualizada no Vault, mas os metadados não foram actualizados. É necessária uma verificação administrativa antes de continuar.",
            code: "CREDENTIAL_METADATA_UPDATE_INCOMPLETE",
          },
          500,
          origin,
        );
      }
      const auditResult = await writeAudit(adminClient, {
        provider_id,
        user_id: user.id,
        action: "provider_credential_updated",
        entity_type: "ai_provider_credential",
        old_data: {
          status: credential.status,
        },
        new_data: {
          status: updated.status,
        },
      });

      return response(
        {
          success: true,
          message: "Credencial actualizada com segurança.",
          credential: updated,
          audit_recorded: auditResult.recorded,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // CONSULTAR ESTADO DA CREDENCIAL
    // ==================================================

    if (action === "get_provider_credential_status") {
      const { provider_id } = body;

      if (!validUuid(provider_id)) {
        return response(
          { error: "Identificador de fornecedor inválido." },
          400,
          origin,
        );
      }

      const providerId = provider_id as string;
      const { data, error } = await adminClient
        .from("ai_provider_credentials")
        .select(
          "id, provider_id, secret_name, status, created_at, updated_at",
        )
        .eq("provider_id", providerId)
        .maybeSingle();

      if (error) throw error;

      return response(
        {
          success: true,
          configured: Boolean(data),
          credential: data
            ? {
                id: data.id,
                provider_id: data.provider_id,
                secret_name: data.secret_name,
                status: data.status,
                created_at: data.created_at,
                updated_at: data.updated_at,
              }
            : null,
        },
        200,
        origin,
      );
    }

    // ==================================================
    // CONSULTAR MODELOS DISPONÍVEIS NA OPENAI
    // OPERAÇÃO EXCLUSIVAMENTE DE LEITURA
    // ==================================================

    // ==================================================
    // CONSULTAR AUDITORIA DOS FORNECEDORES
    // Leitura paginada, ordenada e com colunas explícitas.
    // ==================================================

    if (action === "get_provider_audit_logs") {
      const { provider_id, action_filter, page = 1, page_size = 25 } = body;

      if (provider_id !== undefined && !validUuid(provider_id)) {
        return response({ error: "Identificador de fornecedor inválido." }, 400, origin);
      }
      if (action_filter !== undefined &&
        (typeof action_filter !== "string" || action_filter.trim().length < 1 || action_filter.length > 100)) {
        return response({ error: "Filtro de operação inválido." }, 400, origin);
      }
      if (!Number.isInteger(page) || (page as number) < 1 || (page as number) > 10000) {
        return response({ error: "Número de página inválido." }, 400, origin);
      }
      if (!Number.isInteger(page_size) || (page_size as number) < 1 || (page_size as number) > 100) {
        return response({ error: "O limite por página deve estar entre 1 e 100." }, 400, origin);
      }

      const safePage = page as number;
      const safePageSize = page_size as number;
      const from = (safePage - 1) * safePageSize;
      const to = from + safePageSize - 1;
      let query = adminClient
        .from("ai_provider_audit_logs")
        .select("id, provider_id, user_id, action, entity_type, old_data, new_data, reason, created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to);

      if (provider_id) query = query.eq("provider_id", provider_id);
      if (action_filter) query = query.eq("action", action_filter.trim());

      const { data, error, count } = await query;
      if (error) {
        console.error("PROVIDER AUDIT READ ERROR:", error.message);
        return response({ error: "Não foi possível consultar o histórico de auditoria." }, 500, origin);
      }

      return response({
        success: true,
        logs: data ?? [],
        page: safePage,
        page_size: safePageSize,
        total: count ?? 0,
        has_more: from + (data?.length ?? 0) < (count ?? 0),
      }, 200, origin);
    }

    if (action === "list_available_models") {
      const { provider_id } = body;

      if (!validUuid(provider_id)) {
        return response(
          { error: "Identificador de fornecedor inválido." },
          400,
          origin,
        );
      }

      const providerId = provider_id as string;
      return await listAvailableModels(
        adminClient,
        providerId,
        origin,
      );
    }

    // ==================================================
    // TESTAR LIGAÇÃO AO FORNECEDOR
    // ==================================================

    if (action === "test_model_inference") {
      const { provider_id, model_id, prompt } = body;
      if (!validUuid(provider_id)) return response({ error: "Identificador de fornecedor inválido." }, 400, origin);
      return await testModelInference(adminClient, provider_id as string, user.id, model_id, prompt, origin);
    }

    if (action === "test_provider_connection") {
      const { provider_id } = body;

      if (!validUuid(provider_id)) {
        return response(
          { error: "Identificador de fornecedor inválido." },
          400,
          origin,
        );
      }

      const providerId = provider_id as string;
      return await testProviderConnection(
        adminClient,
        providerId,
        user.id,
        origin,
      );
    }

    return response(
      { error: "Operação não reconhecida." },
      400,
      origin,
    );

  } catch (error) {
    console.error(
      "AI ADMIN ERROR:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return response(
      { error: "Não foi possível concluir a operação." },
      500,
      origin,
    );
  }
});