/**
 * Best-effort audit writer for non-mutating inference tests.
 * Existing administrative mutations retain the official strict audit writer.
 */
export async function writeInferenceAudit(adminClient, record, logger = console) {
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


/**
 * Required preflight audit for billable inference operations.
 * Throws on persistence failure so the caller can fail closed before outbound requests.
 */
export async function writeInferenceAuditRequired(adminClient, record, logger = console) {
  const { error } = await adminClient.from("ai_provider_audit_logs").insert(record);
  if (error) {
    logger.error?.("REQUIRED INFERENCE AUDIT ERROR:", error.message ?? "insert failed");
    throw new Error("Não foi possível registar a intenção do teste de inferência.");
  }
  return { recorded: true };
}
