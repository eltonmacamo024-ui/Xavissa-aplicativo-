export function buildInferenceRequest(providerCode, modelId, prompt, apiKey) {
  const code = String(providerCode || "").trim().toLowerCase();
  let endpoint, body, authHeaders;
  if (code === "openai") {
    endpoint = "https://api.openai.com/v1/responses";
    body = { model: modelId, input: prompt, max_output_tokens: 600 };
    authHeaders = { Authorization: `Bearer ${apiKey}` };
  } else if (code === "anthropic") {
    endpoint = "https://api.anthropic.com/v1/messages";
    body = { model: modelId, max_tokens: 600, messages: [{ role: "user", content: prompt }] };
    authHeaders = { "x-api-key": apiKey, "anthropic-version": "2023-06-01" };
  } else if (["google", "gemini", "google_gemini"].includes(code)) {
    if (typeof modelId !== "string" || !modelId.startsWith("models/")) throw new TypeError("Invalid Gemini model identifier.");
    endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelId.slice("models/".length)) + ":generateContent";
    body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 600 } };
    authHeaders = { "x-goog-api-key": apiKey };
  } else throw new TypeError("Unsupported inference provider.");
  return { endpoint, body, headers: { ...authHeaders, "Content-Type": "application/json", Accept: "application/json" } };
}

export function parseInferenceResponse(providerCode, payload, fallbackModel) {
  const code = String(providerCode || "").trim().toLowerCase();
  let response = "";
  if (code === "openai") {
    response = typeof payload?.output_text === "string" ? payload.output_text :
      (Array.isArray(payload?.output) ? payload.output.flatMap(item => Array.isArray(item?.content) ? item.content : [])
        .filter(item => item?.type === "output_text").map(item => typeof item.text === "string" ? item.text : "").join("\n") : "");
  } else if (code === "anthropic") {
    response = Array.isArray(payload?.content) ? payload.content.filter(item => item?.type === "text")
      .map(item => typeof item.text === "string" ? item.text : "").join("\n") : "";
  } else if (["google", "gemini", "google_gemini"].includes(code)) {
    response = Array.isArray(payload?.candidates) ? payload.candidates.flatMap(candidate =>
      Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []).map(part => typeof part.text === "string" ? part.text : "").join("\n") : "";
  } else throw new TypeError("Unsupported inference provider.");
  const blocked = ["google", "gemini", "google_gemini"].includes(code) ? payload?.promptFeedback?.blockReason : null;
  if (!response.trim()) return { success: false, model: payload?.model ?? payload?.modelVersion ?? fallbackModel, response: "",
    usage: payload?.usage ?? payload?.usageMetadata ?? null, responseId: payload?.id ?? null,
    error: blocked ? `Gemini blocked the prompt: ${String(blocked).slice(0, 120)}` : "O fornecedor não devolveu texto de resposta." };
  return { success: true, model: payload?.model ?? payload?.modelVersion ?? fallbackModel, response,
    usage: payload?.usage ?? payload?.usageMetadata ?? null, responseId: payload?.id ?? null, error: null };
}
