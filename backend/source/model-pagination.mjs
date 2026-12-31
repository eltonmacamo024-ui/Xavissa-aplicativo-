/**
 * Provider-specific cursor helpers for model catalogue pagination.
 */
export function buildModelPageUrl(providerCode, modelsUrl, cursor = null) {
  const url = new URL(modelsUrl);
  const code = String(providerCode || "").trim().toLowerCase();
  if (code === "openai") {
    url.searchParams.set("limit", "1000");
    if (cursor) url.searchParams.set("after", cursor);
  } else if (code === "anthropic") {
    url.searchParams.set("limit", "1000");
    if (cursor) url.searchParams.set("after_id", cursor);
  } else if (["google", "gemini", "google_gemini"].includes(code)) {
    url.searchParams.set("pageSize", "1000");
    if (cursor) url.searchParams.set("pageToken", cursor);
  } else {
    throw new TypeError("Unsupported model pagination provider.");
  }
  return url.toString();
}

export function getNextModelPageCursor(providerCode, payload) {
  const code = String(providerCode || "").trim().toLowerCase();
  if (["google", "gemini", "google_gemini"].includes(code)) {
    return typeof payload?.nextPageToken === "string" && payload.nextPageToken ? payload.nextPageToken : null;
  }
  if (code === "openai" || code === "anthropic") {
    if (payload?.has_more !== true) return null;
    if (typeof payload.last_id !== "string" || !payload.last_id) {
      throw new Error("Provider pagination cursor is missing.");
    }
    return payload.last_id;
  }
  throw new TypeError("Unsupported model pagination provider.");
}

/**
 * Fetches pages with bounded work, cursor-loop protection and duplicate removal.
 * fetchPage must return { ok, status, payload }.
 */
export async function fetchAllModelPages({ providerCode, modelsUrl, fetchPage, maxPages = 10, maxItems = 10000 }) {
  const items = new Map();
  const seen = new Set();
  let cursor = null;
  let pagesFetched = 0;
  let truncated = false;

  while (pagesFetched < maxPages && items.size < maxItems) {
    const page = await fetchPage(buildModelPageUrl(providerCode, modelsUrl, cursor));
    if (!page.ok) return { error: true, status: page.status, pagesFetched };
    const rows = Array.isArray(page.payload?.data) ? page.payload.data
      : Array.isArray(page.payload?.models) ? page.payload.models : null;
    if (!rows) throw new Error("Provider returned an invalid model list.");
    for (const row of rows) {
      const id = typeof row?.id === "string" ? row.id
        : typeof row?.name === "string" ? row.name : null;
      if (!id || items.has(id)) continue;
      if (items.size >= maxItems) {
        truncated = true;
        break;
      }
      items.set(id, row);
    }
    pagesFetched += 1;
    if (truncated) break;
    const next = getNextModelPageCursor(providerCode, page.payload);
    if (!next) break;
    if (seen.has(next) || next === cursor) throw new Error("Provider returned a repeated model pagination cursor.");
    seen.add(next);
    cursor = next;
    if (pagesFetched === maxPages || items.size >= maxItems) {
      truncated = true;
      break;
    }
  }
  return { items: [...items.values()], pagesFetched, truncated };
}
