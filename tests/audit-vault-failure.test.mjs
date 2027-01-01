import test from "node:test";
import assert from "node:assert/strict";
import { writeAudit } from "../backend/source/audit.mjs";
import { deleteVaultSecretBestEffort } from "../backend/source/vault-operations.mjs";

function silentLogger() {
  return { error() {} };
}

test("audit writer reports recorded=true after a successful insert", async () => {
  const calls = [];
  const client = {
    from(table) {
      assert.equal(table, "ai_provider_audit_logs");
      return {
        async insert(record) {
          calls.push(record);
          return { error: null };
        },
      };
    },
  };

  const record = { action: "provider_updated" };
  const result = await writeAudit(client, record, silentLogger());

  assert.deepEqual(result, { recorded: true });
  assert.deepEqual(calls, [record]);
});

test("audit writer reports recorded=false when the database returns an error", async () => {
  const client = {
    from() {
      return {
        async insert() {
          return { error: { message: "database unavailable" } };
        },
      };
    },
  };

  const result = await writeAudit(client, {}, silentLogger());
  assert.deepEqual(result, { recorded: false });
});

test("audit writer reports recorded=false when the insert throws", async () => {
  const client = {
    from() {
      return {
        async insert() {
          throw new Error("network unavailable");
        },
      };
    },
  };

  const result = await writeAudit(client, {}, silentLogger());
  assert.deepEqual(result, { recorded: false });
});

test("Vault cleanup reports success only after confirmed deletion", async () => {
  let received;
  const client = {
    async rpc(name, args) {
      received = { name, args };
      return { error: null };
    },
  };

  const result = await deleteVaultSecretBestEffort(
    client,
    "550e8400-e29b-41d4-a716-446655440000",
    silentLogger(),
  );

  assert.equal(result, true);
  assert.deepEqual(received, {
    name: "ai_vault_delete_secret",
    args: { p_secret_id: "550e8400-e29b-41d4-a716-446655440000" },
  });
});

test("Vault cleanup reports false when deletion fails or throws", async () => {
  const failedClient = {
    async rpc() {
      return { error: { message: "delete denied" } };
    },
  };
  const throwingClient = {
    async rpc() {
      throw new Error("network unavailable");
    },
  };

  assert.equal(
    await deleteVaultSecretBestEffort(failedClient, "secret-id", silentLogger()),
    false,
  );
  assert.equal(
    await deleteVaultSecretBestEffort(throwingClient, "secret-id", silentLogger()),
    false,
  );
});
