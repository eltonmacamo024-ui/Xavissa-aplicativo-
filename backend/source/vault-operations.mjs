/**
 * Best-effort cleanup for a Vault secret created before its metadata insert.
 * Returns false whenever deletion cannot be confirmed.
 *
 * @param {{ rpc: (name: string, args: Record<string, unknown>) => Promise<{ error?: { message?: string } | null }> }} adminClient
 * @param {string} secretId
 * @param {{ error?: (...args: unknown[]) => void }} logger
 * @returns {Promise<boolean>}
 */
export async function deleteVaultSecretBestEffort(
  adminClient,
  secretId,
  logger = console,
) {
  try {
    const { error } = await adminClient.rpc("ai_vault_delete_secret", {
      p_secret_id: secretId,
    });

    if (error) {
      logger.error?.("VAULT CLEANUP ERROR:", error.message ?? "delete failed");
      return false;
    }

    return true;
  } catch (error) {
    logger.error?.(
      "VAULT CLEANUP ERROR:",
      error instanceof Error ? error.message : "unknown error",
    );
    return false;
  }
}
