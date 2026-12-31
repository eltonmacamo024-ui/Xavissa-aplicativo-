/**
 * Provider-specific cursor helpers for model catalogue pagination.
 * URLs are derived only from the adapter's fixed canonical endpoint.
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
  } else if (code === "google" || code === "gemini" || code === "google_gemini") {
    url.searchParams.set("pageSize", "1000");
    if (cursor) url.searchParams.set("pageToken", cursor);
  } else {
    throw new TypeError("Unsupported model pagination provider.");
  }

  return url.toString();
}

export function getNextModelPageCursor(providerCode, payload) {
  const code = String(providerCode || "").trim().toLowerCase();
  if (code === "google" || code === "gemini" || code === "google_gemini") {
    return typeof payload?.nextPageToken === "string" && payload.nextPageToken
      ? payload.nextPageToken
      : null;
  }

  if (code === "openai" || code === "anthropic") {
    if (payload?.has_more !== true) return null;
    const cursor = payload.last_id;
    if (typeof cursor !== "string" || !cursor) {
      throw new Error("The provider indicated more model pages but did not return a valid cursor.");
    }
    return cursor;
  }

  throw new TypeError("Unsupported model pagination provider.");
}
