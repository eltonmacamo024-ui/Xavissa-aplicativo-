import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const backend = await readFile(new URL("../backend/source/index.ts", import.meta.url), "utf8");
const frontend = await readFile(new URL("../frontend/App_XAVISSA_Fornecedores_Multiplos.jsx", import.meta.url), "utf8");

test("admin edge function authenticates the bearer token", () => {
  assert.match(backend, /userClient\.auth\.getUser\(\)/);
  assert.match(backend, /Sessão inválida\./);
});

test("admin operations require primary-admin authorization", () => {
  assert.match(backend, /rpc\("is_primary_admin"\)/);
  assert.match(backend, /primaryAdmin !== true/);
});

test("service role key is only read by backend source", () => {
  assert.match(backend, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  assert.doesNotMatch(frontend, /SUPABASE_SERVICE_ROLE_KEY|service_role/i);
});

test("provider activation is blocked pending human approval", () => {
  assert.match(backend, /status === "active"[\s\S]{0,500}HUMAN_APPROVAL_REQUIRED/);
});

test("provider endpoints are restricted to canonical HTTPS URLs", () => {
  assert.match(backend, /url\.protocol === "https:"/);
  assert.match(backend, /allowedBaseUrls/);
});

test("credential secrets are validated and not returned in status payload", () => {
  assert.match(backend, /function validSecret/);
  assert.match(backend, /get_provider_credential_status/);
  const statusBlock = backend.slice(backend.indexOf('if (action === "get_provider_credential_status")'), backend.indexOf("// TESTAR LIGAÇÃO"));
  assert.doesNotMatch(statusBlock, /api_key|vault_secret_id/);
});

test("frontend invokes only actions implemented by the edge function", () => {
  const frontendActions = [...frontend.matchAll(/action:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const backendActions = [...backend.matchAll(/action === "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(frontendActions.length > 0, "expected frontend actions");
  for (const action of new Set(frontendActions)) {
    assert.ok(backendActions.includes(action), `backend missing action: ${action}`);
  }
});

test("frontend uses the administrative edge function", () => {
  assert.match(frontend, /functions\.invoke\(['"]ai-admin-['"]/);
});
