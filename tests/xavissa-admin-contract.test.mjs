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

test("provider activation remains blocked pending human approval", () => {
  assert.match(backend, /status === "active"[\s\S]{0,500}HUMAN_APPROVAL_REQUIRED/);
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
