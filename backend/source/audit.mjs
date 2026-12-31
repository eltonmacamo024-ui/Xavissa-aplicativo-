/**
 * Best-effort audit writer.
 *
 * Business mutations are completed before their audit event is inserted.
 * An audit storage failure must therefore not turn a completed mutation into
 * an ambiguous HTTP 500 response. Callers expose recorded=false so an
 * administrator can distinguish a completed operation from a fully audited one.
 *
 * @param {{ from: (table: string) => { insert: (record: Record<string, unknown>) => Promise<{ error?: { message?: string } | null }> } }} adminClient
 * @param {Record<string, unknown>} record
 * @param {{ error?: (...args: unknown[]) => void }} logger
 * @returns {Promise<{ recorded: boolean }>}
 */
export async function writeAudit(adminClient, record, logger = console) {
  try {
    const { error } = await adminClient
      .from("ai_provider_audit_logs")
      .insert(record);

    if (error) {
      logger.error?.("AUDIT ERROR:", error.message ?? "insert failed");
      return { recorded: false };
    }

    return { recorded: true };
  } catch (error) {
    logger.error?.(
      "AUDIT ERROR:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { recorded: false };
  }
}
