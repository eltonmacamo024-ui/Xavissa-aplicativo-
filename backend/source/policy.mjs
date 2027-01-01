export const ALLOWED_ORIGINS = [
  "https://xavissa-aplicativo-tp8q-cp49xpcvr-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q-iz9cgq9pw-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q-dusoctz7z-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q.vercel.app",
];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isAllowedOrigin(origin) {
  if (typeof origin !== "string") return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin ||
        url.port || url.username || url.password) return false;
    return url.hostname === "xavissa-aplicativo.vercel.app" ||
      url.hostname === "xavissa-aplicativo-tp8q.vercel.app" ||
      /^xavissa-aplicativo-tp8q-[a-z0-9-]+-er-admin1\\.vercel\\.app$/i.test(url.hostname) ||
      /^xavissa-aplicativo-[a-z0-9-]+-er-admin1\\.vercel\\.app$/i.test(url.hostname);
  } catch {
    return false;
  }
}
export function validProviderBaseUrl(providerCode, value) {
  if (value === null || value === "") return true;
  if (typeof providerCode !== "string" || typeof value !== "string") return false;
  const expected = {
    openai: "https://api.openai.com/v1",
    anthropic: "https://api.anthropic.com/v1",
    google: "https://generativelanguage.googleapis.com/v1beta",
    gemini: "https://generativelanguage.googleapis.com/v1beta",
    google_gemini: "https://generativelanguage.googleapis.com/v1beta",
  }[providerCode.trim().toLowerCase()];
  if (!expected) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      url.origin + url.pathname.replace(/\/$/, "") === expected && !url.search && !url.hash;
  } catch { return false; }
}
export function validIntegrationType(value) {
  return ["api", "compatible_api", "custom"].includes(value);
}
export function validUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}
export function validSecret(value) {
  return typeof value === "string" && value.trim().length >= 10 && value.length <= 10000;
}
