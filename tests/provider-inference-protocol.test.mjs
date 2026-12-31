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
