import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  isAllowedOrigin,
  validProviderBaseUrl,
  validIntegrationType,
  validUuid,
  validSecret,
} from "../backend/source/policy.mjs";
import { buildModelPageUrl, getNextModelPageCursor, fetchAllModelPages } from "../backend/source/model-pagination.mjs";

const backend = await readFile(new URL("../backend/source/index.ts", import.meta.url), "utf8");
const frontend = await readFile(new URL("../frontend/App_XAVISSA_Fornecedores_Multiplos.jsx", import.meta.url), "utf8");

test("CORS policy accepts only the exact configured origins", () => {
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q.vercel.app"), true);
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q.vercel.app.evil.test"), false);
  assert.equal(isAllowedOrigin("http://xavissa-aplicativo-tp8q.vercel.app"), false);
  assert.equal(isAllowedOrigin(null), false);
});

test("provider endpoint policy rejects non-canonical and credential-bearing URLs", () => {
  assert.equal(validProviderBaseUrl("openai", "https://api.openai.com/v1"), true);
  assert.equal(validProviderBaseUrl("openai", "http://api.openai.com/v1"), false);
  assert.equal(validProviderBaseUrl("openai", "https://attacker.test/v1"), false);
  assert.equal(validProviderBaseUrl("openai", "https://user:pass@api.openai.com/v1"), false);
  assert.equal(validProviderBaseUrl("openai", "https://api.openai.com/v1?redirect=evil"), false);
  assert.equal(validProviderBaseUrl("custom-provider", null), true);
  assert.equal(validProviderBaseUrl("custom-provider", "https://attacker.test"), false);
});

test("integration type policy accepts only supported values", () => {
  for (const value of ["api", "compatible_api", "custom"]) assert.equal(validIntegrationType(value), true);
  for (const value of ["", "rest", "sql", null, 4]) assert.equal(validIntegrationType(value), false);
});

test("UUID policy rejects malformed identifiers", () => {
  assert.equal(validUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  for (const value of ["", "not-a-uuid", "550e8400-e29b-41d4-a716-44665544000z", null, 42]) {
    assert.equal(validUuid(value), false);
  }
});

test("secret policy enforces minimum and maximum length without coercion", () => {
  assert.equal(validSecret("1234567890"), true);
  assert.equal(validSecret(" 123456789 "), false);
  assert.equal(validSecret("short"), false);
  assert.equal(validSecret("x".repeat(10001)), false);
  assert.equal(validSecret(1234567890), false);
});

test("backend still authenticates the bearer token and requires primary admin", () => {
  assert.match(backend, /userClient\.auth\.getUser\(\)/);
  assert.match(backend, /rpc\("is_primary_admin"\)/);
  assert.match(backend, /primaryAdmin !== true/);
});

test("service role key is not exposed to the frontend", () => {
  assert.match(backend, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  assert.doesNotMatch(frontend, /SUPABASE_SERVICE_ROLE_KEY|service_role/i);
});

test("provider activation remains blocked until a valid human approval workflow exists", () => {
  const statusStart = backend.indexOf('if (action === "set_provider_status")');
  const statusEnd = backend.indexOf("// REGISTAR NOVA CREDENCIAL", statusStart);
  assert.ok(statusStart >= 0 && statusEnd > statusStart);
  const statusBlock = backend.slice(statusStart, statusEnd);
  assert.match(statusBlock, /"active"/);
  assert.match(statusBlock, /HUMAN_APPROVAL_REQUIRED/);
  assert.match(statusBlock, /status === "active"/);
  assert.match(statusBlock, /"inactive"/);
  assert.ok(statusBlock.includes('userClient.rpc('));
  assert.ok(statusBlock.includes('"set_ai_provider_status_with_audit"'));
  assert.doesNotMatch(statusBlock, /adminClient\\.rpc/);
  assert.match(statusBlock, /p_actor_user_id:\s*user\.id/);
  assert.match(statusBlock, /audit_recorded:\s*true/);
  assert.doesNotMatch(statusBlock, /\.from\("ai_providers"\)[\s\S]*?\.update\(/);

});

test("active application exposes provider activation and deactivation controls", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /action: 'set_provider_status'/);
  assert.match(app, /Activação requer aprovação/);
  assert.ok(app.includes("provider.status !== 'active'"));
  assert.match(app, /Desactivar fornecedor/);
  assert.match(app, /changeProviderStatus/);
});

test("credential status response does not expose secret material or Vault references", () => {
  const start = backend.indexOf('if (action === "get_provider_credential_status")');
  const end = backend.indexOf("// CONSULTAR MODELOS DISPONÍVEIS", start);
  assert.ok(start >= 0 && end > start);
  const statusBlock = backend.slice(start, end);
  assert.doesNotMatch(statusBlock, /api_key|vault_secret_id/);
});

test("frontend invokes the administrative edge function and supported actions", () => {
  const frontendActions = [...frontend.matchAll(/action:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const backendActions = [...backend.matchAll(/action === "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(frontendActions.length > 0);
  for (const action of new Set(frontendActions)) assert.ok(backendActions.includes(action), `backend missing action: ${action}`);
  assert.match(frontend, /functions\.invoke\(['"]ai-admin-['"]/);
});


test("provider approval dialog blocks requester execution in the UI and supports Escape", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /O solicitante não pode executar o próprio pedido/);
  assert.match(app, /request\.requested_by === remoteAi\.diagnostics\?\.userId/);
  assert.match(app, /event\.key === 'Escape'/);
  assert.match(app, /role="dialog"/);
  assert.match(app, /aria-modal="true"/);
});

test("provider activation workflow is wired end-to-end and direct activation stays blocked", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  const migration = await readFile(new URL("../supabase/migrations/202701010001_ai_provider_activation_approval_workflow.sql", import.meta.url), "utf8");

  const requestStart = backend.indexOf('if (action === "request_provider_activation")');
  const reviewStart = backend.indexOf('if (action === "review_provider_activation")');
  const executeStart = backend.indexOf('if (action === "execute_provider_activation")');
  const directStart = backend.indexOf('if (action === "set_provider_status")');
  assert.ok(requestStart >= 0 && reviewStart > requestStart && executeStart > reviewStart && directStart > executeStart);
  assert.match(backend.slice(requestStart, reviewStart), /request_ai_provider_activation/);
  assert.match(backend.slice(reviewStart, executeStart), /review_ai_provider_activation/);
  assert.match(backend.slice(executeStart, directStart), /execute_ai_provider_activation/);
  assert.match(backend.slice(directStart, backend.indexOf("// REGISTAR NOVA CREDENCIAL", directStart)), /HUMAN_APPROVAL_REQUIRED/);

  assert.match(app, /action: 'request_provider_activation'/);
  assert.match(app, /action: 'review_provider_activation'/);
  assert.match(app, /action: 'execute_provider_activation'/);
  assert.match(app, /Enviar pedido de activação/);
  assert.match(app, /Confirmar e executar activação/);
  assert.match(app, /request\.requested_by !== remoteAi\.diagnostics\?\.userId/);

  assert.match(migration, /alter table public\.ai_provider_approval_requests enable row level security/i);
  assert.match(migration, /public\.is_primary_admin\(\) or public\.is_platform_admin\(\)/);
  assert.match(migration, /v_request\.requested_by = auth\.uid\(\)/);
  assert.match(migration, /for update/i);
  assert.match(migration, /v_request\.status <> 'approved'/);
  assert.match(migration, /execution_audit_id = v_audit_id/);
  assert.match(migration, /revoke all on function public\.request_ai_provider_activation/);
});

test("provider pagination builds the documented cursor parameters", () => {
  const openai = new URL(buildModelPageUrl("openai", "https://api.openai.com/v1/models", "m_2"));
  assert.equal(openai.searchParams.get("after"), "m_2");
  assert.equal(openai.searchParams.get("limit"), "1000");
  const anthropic = new URL(buildModelPageUrl("anthropic", "https://api.anthropic.com/v1/models?limit=1000", "claude-2"));
  assert.equal(anthropic.searchParams.get("after_id"), "claude-2");
  const google = new URL(buildModelPageUrl("google", "https://generativelanguage.googleapis.com/v1beta/models", "next-token"));
  assert.equal(google.searchParams.get("pageToken"), "next-token");
  assert.equal(google.searchParams.get("pageSize"), "1000");
});

test("provider pagination reads each provider's next cursor", () => {
  assert.equal(getNextModelPageCursor("openai", { has_more: true, last_id: "m2" }), "m2");
  assert.equal(getNextModelPageCursor("anthropic", { has_more: true, last_id: "c2" }), "c2");
  assert.equal(getNextModelPageCursor("google", { nextPageToken: "g2" }), "g2");
  assert.equal(getNextModelPageCursor("google", {}), null);
  assert.throws(() => getNextModelPageCursor("openai", { has_more: true }), /cursor/i);
});

test("model pagination fetches all pages, removes duplicates and reports limits", async () => {
  const calls = [];
  const pages = [
    { ok: true, status: 200, payload: { data: [{ id: "m1" }, { id: "m2" }], has_more: true, last_id: "m2" } },
    { ok: true, status: 200, payload: { data: [{ id: "m2" }, { id: "m3" }], has_more: false, last_id: "m3" } },
  ];
  const result = await fetchAllModelPages({
    providerCode: "openai",
    modelsUrl: "https://api.openai.com/v1/models",
    fetchPage: async url => { calls.push(url); return pages.shift(); },
  });
  assert.deepEqual(result.items.map(item => item.id), ["m1", "m2", "m3"]);
  assert.equal(result.pagesFetched, 2);
  assert.equal(result.truncated, false);
  assert.equal(calls.length, 2);
});

test("model pagination stops safely on repeated cursors and configured limits", async () => {
  let count = 0;
  await assert.rejects(() => fetchAllModelPages({
    providerCode: "openai",
    modelsUrl: "https://api.openai.com/v1/models",
    fetchPage: async () => {
      count += 1;
      return { ok: true, status: 200, payload: { data: [{ id: "m" + count }], has_more: true, last_id: "same" } };
    },
  }), /repeated/i);
  const limited = await fetchAllModelPages({
    providerCode: "openai",
    modelsUrl: "https://api.openai.com/v1/models",
    maxPages: 1,
    fetchPage: async () => ({ ok: true, status: 200, payload: { data: [{ id: "m1" }], has_more: true, last_id: "m1" } }),
  });
  assert.equal(limited.truncated, true);
  assert.equal(limited.pagesFetched, 1);
});


test("model pagination never exceeds maxItems even when a provider over-returns", async () => {
  const result = await fetchAllModelPages({
    providerCode: "openai",
    modelsUrl: "https://api.openai.com/v1/models",
    maxItems: 2,
    fetchPage: async () => ({
      ok: true,
      status: 200,
      payload: {
        data: [{ id: "m1" }, { id: "m2" }, { id: "m3" }],
        has_more: true,
        last_id: "m3",
      },
    }),
  });
  assert.equal(result.items.length, 2);
  assert.equal(result.truncated, true);
});

test("frontend warns when audit recording or credential status confirmation fails", () => {
  assert.match(frontend, /\?\.audit_recorded\s*===\s*false/);
  assert.match(frontend, /A operação foi concluída, mas o registo de auditoria falhou/);
  assert.match(frontend, /não foi possível confirmar o estado actualizado/i);
  assert.match(frontend, /return false;/);
  assert.match(frontend, /type: warnings\.length \? 'warning' : 'success'/);
});

test("active application restricts agent model selection to explicitly selected text models", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /model => classifyModel\(model\.id, model\) === 'text' && selectedModelIds\.includes\(\`\$\{agentForm\.modelProviderId\}:\$\{model\.id\}\`\)/);
  assert.match(app, /A selecção actual é temporária nesta interface/);
  assert.match(app, /persistência e aprovação oficial dos modelos será ligada ao catálogo administrativo/);
});

test("active application reads provider audit only through the protected admin function", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /functions\.invoke\('ai-admin-',\s*\{\s*body:\s*\{\s*action:\s*'get_provider_audit_logs'/);
  assert.match(app, /data\?\.success !== true \|\| !Array\.isArray\(data\.logs\)/);
  assert.doesNotMatch(app, /from\(['"]ai_provider_audit_logs['"]\)/);
});

test("active model lab only offers active providers and an exact selected inference model", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /const availableInferenceModels = \(remoteAi\.data\?\.providers \|\| \[\]\)\.filter\(provider => String\(provider\.status \|\| ''\)\.toLowerCase\(\) === 'active'\)/);
  assert.match(app, /filter\(provider => String\(provider\.status \|\| ''\)\.toLowerCase\(\) === 'active' && \(modelLookups\[provider\.id\]\?\.models \|\| \[\]\)/);
  assert.match(app, /disabled=\{modelTest\.loading \|\| !availableInferenceModels\.some\(model => model\.providerId === modelTest\.providerId && model\.id === modelTest\.modelId\)\}/);
});
