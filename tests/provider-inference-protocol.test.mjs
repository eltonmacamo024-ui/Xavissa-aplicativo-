import test from "node:test";
import assert from "node:assert/strict";
import { buildInferenceRequest, parseInferenceResponse } from "../backend/source/inference-protocol.mjs";
const key = "simulated-test-key";
const prompt = "Responde apenas: OK";

test("OpenAI uses Responses API and bearer authentication", () => {
  const r = buildInferenceRequest("openai", "gpt-test", prompt, key);
  assert.equal(r.endpoint, "https://api.openai.com/v1/responses");
  assert.equal(r.headers.Authorization, `Bearer ${key}`);
  assert.deepEqual(r.body, { model: "gpt-test", input: prompt, max_output_tokens: 600 });
});
test("Anthropic uses Messages API and version header", () => {
  const r = buildInferenceRequest("anthropic", "claude-test", prompt, key);
  assert.equal(r.endpoint, "https://api.anthropic.com/v1/messages");
  assert.equal(r.headers["x-api-key"], key);
  assert.equal(r.headers["anthropic-version"], "2023-06-01");
  assert.deepEqual(r.body.messages, [{ role: "user", content: prompt }]);
});
test("Gemini uses generateContent and API-key header", () => {
  const r = buildInferenceRequest("google", "models/gemini-test", prompt, key);
  assert.equal(r.endpoint, "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
  assert.equal(r.headers["x-goog-api-key"], key);
  assert.deepEqual(r.body.contents, [{ role: "user", parts: [{ text: prompt }] }]);
});
test("all three provider response formats are parsed", () => {
  assert.equal(parseInferenceResponse("openai", { output_text: "OK" }, "gpt-test").response, "OK");
  assert.equal(parseInferenceResponse("anthropic", { content: [{ type: "text", text: "OK" }] }, "claude-test").response, "OK");
  assert.equal(parseInferenceResponse("google", { candidates: [{ content: { parts: [{ text: "OK" }] } }] }, "models/gemini-test").response, "OK");
});
test("empty and blocked responses are not marked successful", () => {
  const empty = parseInferenceResponse("openai", { output_text: "" }, "gpt-test");
  assert.equal(empty.success, false);
  const blocked = parseInferenceResponse("google", { promptFeedback: { blockReason: "SAFETY" } }, "models/gemini-test");
  assert.equal(blocked.success, false);
  assert.match(blocked.error, /blocked/i);
});
test("unknown providers and malformed Gemini identifiers are rejected", () => {
  assert.throws(() => buildInferenceRequest("unknown", "model", prompt, key), /unsupported/i);
  assert.throws(() => buildInferenceRequest("google", "gemini-test", prompt, key), /invalid/i);
});

import { isProviderInferenceAllowed } from "../backend/source/provider-status.mjs";

test("inference is allowed only when provider status is explicitly active", () => {
  assert.equal(isProviderInferenceAllowed("active"), true);
  assert.equal(isProviderInferenceAllowed("ACTIVE"), true);
  for (const status of ["inactive", "maintenance", "pending", "suspended", "", null, undefined, 1]) {
    assert.equal(isProviderInferenceAllowed(status), false, `unexpected inference permission for status: ${status}`);
  }
});

test("administrative inference handler checks provider status before credential lookup", async () => {
  const backend = await (await import("node:fs/promises")).readFile(
    new URL("../backend/source/index.ts", import.meta.url),
    "utf8",
  );
  const start = backend.indexOf("async function testModelInference");
  const end = backend.indexOf("async function testProviderConnection", start);
  assert.ok(start >= 0 && end > start);
  const handler = backend.slice(start, end);
  assert.match(handler, /select\("id, provider_code, api_base_url, status"\)/);
  assert.match(handler, /isProviderInferenceAllowed\(provider\.status\)/);
  assert.ok(handler.indexOf("isProviderInferenceAllowed(provider.status)") < handler.indexOf("getProviderCredential("));
  assert.match(handler, /PROVIDER_NOT_ACTIVE/);
});
