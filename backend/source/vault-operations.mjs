/**
 * Best-effort cleanup for a Vault secret created before its metadata insert.
 * This helper is only called by the credential-save flow after an insert failure.
 */
export async function deleteVaultSecretBestEffort(adminClient, secretId, logger = console) {
  try {
    const { error } = await adminClient.rpc("ai_vault_delete_secret", { p_secret_id: secretId });
    if (error) {
      logger.error?.("VAULT CLEANUP ERROR:", error.message ?? "delete failed");
      return false;
    }
    return true;
  } catch (error) {
    logger.error?.("VAULT CLEANUP ERROR:", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}
