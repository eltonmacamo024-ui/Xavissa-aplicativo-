/**
 * Provider status gate for administrative model inference tests.
 * Only explicitly active providers may execute inference.
 */
export function isProviderInferenceAllowed(status) {
  return typeof status === "string" && status.trim().toLowerCase() === "active";
}
