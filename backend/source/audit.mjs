/**
 * Best-effort audit writer for non-mutating inference tests.
 * Existing administrative mutations retain the official strict audit writer.
 */
export async function writeInferenceAudit(adminClient: any, record: Record<string, unknown>, logger = console) {
  try {
    const { error } = await adminClient.from("ai_provider_audit_logs").insert(record);
    if (error) {
      logger.error?.("INFERENCE AUDIT ERROR:", error.message ?? "insert failed");
      return { recorded: false };
    }
    return { recorded: true };
  } catch (error) {
    logger.error?.("INFERENCE AUDIT ERROR:", error instanceof Error ? error.message : "unknown error");
    return { recorded: false };
  }
}
