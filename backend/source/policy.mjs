export const ALLOWED_ORIGINS = [
  "https://xavissa-aplicativo-tp8q-cp49xpcvr-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q-iz9cgq9pw-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q-dusoctz7z-er-admin1.vercel.app",
  "https://xavissa-aplicativo-tp8q.vercel.app",
  "https://xavissa-aplicativo.vercel.app",
  "https://xavissa-aplicativo-tp8q-onfvmcdt6-er-admin1.vercel.app",
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isAllowedOrigin(origin) {
  if (typeof origin !== "string") return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;

  // Permit only deployment URLs belonging to the two known XAVISSA Vercel
  // projects and the expected team suffix. Do not allow arbitrary Vercel hosts.
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.port || url.username || url.password) {
      return false;
    }
    return /^xavissa-aplicativo-tp8q-[a-z0-9-]+-er-admin1\\.vercel\\.app$/i.test(url.hostname) ||
      /^xavissa-aplicativo-[a-z0-9-]+-er-admin1\\.vercel\\.app$/i.test(url.hostname);
  } catch {
    return false;
  }
}

export function validProviderBaseUrl(providerCode, value) {
  if (typeof providerCode !== "string") return false;
  const code = providerCode.trim().toLowerCase();
  const allowedBaseUrls = {
    openai: "https://api.openai.com/v1",
    anthropic: "https://api.anthropic.com/v1",
    google: "https://generativelanguage.googleapis.com/v1beta",
    gemini: "https://generativelanguage.googleapis.com/v1beta",
    google_gemini: "https://generativelanguage.googleapis.com/v1beta",
  };
  const expected = allowedBaseUrls[code];

  // Only unsupported/custom providers may be registered without an endpoint.
  // Supported adapters must always use their exact canonical endpoint.
  if (value === null || value === "") return expected === undefined;
  if (typeof value !== "string" || !expected) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username && !url.password &&
      url.origin + url.pathname.replace(/\/$/, "") === expected &&
      url.search === "" && url.hash === "";
  } catch {
    return false;
  }
}

export function validIntegrationType(value) {
  return ["api", "compatible_api", "custom"].includes(value);
}

/** @param {unknown} value @returns {value is string} */
export function validUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

/** @param {unknown} value @returns {value is string} */
export function validSecret(value) {
  return typeof value === "string" &&
    value.trim().length >= 10 && value.length <= 10000;
}
