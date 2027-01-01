import test from "node:test";
import assert from "node:assert/strict";
import { buildInferenceRequest, parseInferenceResponse } from "../backend/source/inference-protocol.mjs";
import { buildModelPageUrl, getNextModelPageCursor, fetchAllModelPages } from "../backend/source/model-pagination.mjs";
import { isAllowedOrigin, validProviderBaseUrl, validIntegrationType, validUuid, validSecret } from "../backend/source/policy.mjs";
import { writeInferenceAudit, writeInferenceAuditRequired } from "../backend/source/audit.mjs";
import { deleteVaultSecretBestEffort } from "../backend/source/vault-operations.mjs";

test("inference request uses fixed provider endpoints and provider-specific authentication", () => {
  const openai = buildInferenceRequest("openai", "gpt-4.1-mini", "hello", "secret");
  assert.equal(openai.endpoint, "https://api.openai.com/v1/responses");
  assert.equal(openai.headers.Authorization, "Bearer secret");
  const anthropic = buildInferenceRequest("anthropic", "claude-3-5-haiku-latest", "hello", "secret");
  assert.equal(anthropic.endpoint, "https://api.anthropic.com/v1/messages");
  assert.equal(anthropic.headers["x-api-key"], "secret");
  const gemini = buildInferenceRequest("google", "models/gemini-2.0-flash", "hello", "secret");
  assert.match(gemini.endpoint, /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.0-flash:generateContent$/);
  assert.equal(gemini.headers["x-goog-api-key"], "secret");
  assert.throws(() => buildInferenceRequest("unknown", "model", "hello", "secret"), TypeError);
});

test("inference responses are parsed without exposing provider credentials", () => {
  assert.equal(parseInferenceResponse("openai", { output_text: "ok" }, "fallback").response, "ok");
  assert.equal(parseInferenceResponse("anthropic", { content: [{ type: "text", text: "ok" }] }, "fallback").success, true);
  assert.equal(parseInferenceResponse("google", { candidates: [{ content: { parts: [{ text: "ok" }] } }] }, "fallback").response, "ok");
  assert.equal(parseInferenceResponse("google", { promptFeedback: { blockReason: "SAFETY" } }, "fallback").success, false);
});

test("model pagination builds provider-specific cursor URLs and removes duplicates", async () => {
  assert.match(buildModelPageUrl("openai", "https://api.openai.com/v1/models", "m1"), /after=m1/);
  assert.match(buildModelPageUrl("anthropic", "https://api.anthropic.com/v1/models", "m2"), /after_id=m2/);
  assert.match(buildModelPageUrl("google", "https://generativelanguage.googleapis.com/v1beta/models", "p1"), /pageToken=p1/);
  assert.equal(getNextModelPageCursor("openai", { has_more: true, last_id: "m1" }), "m1");
  let calls = 0;
  const result = await fetchAllModelPages({
    providerCode: "openai", modelsUrl: "https://api.openai.com/v1/models",
    fetchPage: async () => {
      calls += 1;
      return calls === 1
        ? { ok: true, status: 200, payload: { data: [{ id: "a" }, { id: "b" }], has_more: true, last_id: "b" } }
        : { ok: true, status: 200, payload: { data: [{ id: "b" }, { id: "c" }], has_more: false } };
    },
  });
  assert.equal(result.items.length, 3);
  assert.equal(result.pagesFetched, 2);
  assert.equal(result.truncated, false);
});

test("policy helpers retain exact production CORS allowlist and strict validation", () => {
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q.vercel.app"), true);
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q-eg5ge0huy-er-admin1.vercel.app"), true);
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-git-integration-ai-provider-5edf7c-er-admin1.vercel.app"), true);
  assert.equal(isAllowedOrigin("https://random-preview.vercel.app"), false);
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q-evil.vercel.app.attacker.test"), false);
  assert.equal(isAllowedOrigin("http://xavissa-aplicativo-tp8q-eg5ge0huy-er-admin1.vercel.app"), false);
  assert.equal(isAllowedOrigin("https://xavissa-aplicativo-tp8q-eg5ge0huy-er-admin1.vercel.app:444"), false);
  assert.equal(validProviderBaseUrl("openai", "https://api.openai.com/v1"), true);
  assert.equal(validProviderBaseUrl("openai", "https://api.openai.com.evil.example/v1"), false);
  assert.equal(validIntegrationType("api"), true);
  assert.equal(validIntegrationType("unknown"), false);
  assert.equal(validUuid("00000000-0000-4000-8000-000000000000"), true);
  assert.equal(validUuid("not-a-uuid"), false);
  assert.equal(validSecret("1234567890"), true);
  assert.equal(validSecret("short"), false);
});

test("audit and Vault cleanup report failures without throwing", async () => {
  const failedAudit = await writeInferenceAudit({ from: () => ({ insert: async () => ({ error: { message: "offline" } }) }) }, {}, { error() {} });
  assert.deepEqual(failedAudit, { recorded: false });
  const failedCleanup = await deleteVaultSecretBestEffort({ rpc: async () => ({ error: { message: "offline" } }) }, "secret-id", { error() {} });
  assert.equal(failedCleanup, false);
  const successfulCleanup = await deleteVaultSecretBestEffort({ rpc: async () => ({ error: null }) }, "secret-id", { error() {} });
  assert.equal(successfulCleanup, true);
});


test("required inference audit fails closed when persistence fails", async () => {
  const failingClient = {
    from: () => ({ insert: async () => ({ error: { message: "offline" } }) }),
  };
  await assert.rejects(
    writeInferenceAuditRequired(failingClient, {}, { error() {} }),
    /Não foi possível registar a intenção/,
  );
  const successfulClient = {
    from: () => ({ insert: async () => ({ error: null }) }),
  };
  assert.deepEqual(
    await writeInferenceAuditRequired(successfulClient, {}, { error() {} }),
    { recorded: true },
  );
});
