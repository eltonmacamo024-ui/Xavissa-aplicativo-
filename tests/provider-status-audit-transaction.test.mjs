import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const backend = await readFile(new URL("../backend/source/index.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/202612310001_set_ai_provider_status_with_audit.sql", import.meta.url), "utf8");

test("provider status handler calls the atomic RPC with the authenticated user client", () => {
  const start = backend.indexOf('if (action === "set_provider_status")');
  const end = backend.indexOf("// REGISTAR NOVA CREDENCIAL", start);
  assert.ok(start >= 0 && end > start);
  const block = backend.slice(start, end);
  assert.match(block, /userClient\.rpc\(\s*"set_ai_provider_status_with_audit"/);
  assert.match(block, /p_actor_user_id:\s*user\.id/);
  assert.match(block, /audit_recorded:\s*true/);
  assert.doesNotMatch(block, /adminClient\.rpc\(\s*"set_ai_provider_status_with_audit"/);
  assert.doesNotMatch(block, /\.from\("ai_providers"\)[\s\S]*?\.update\(/);
  assert.match(block, /PROVIDER_STATUS_TRANSACTION_FAILED/);
});

test("atomic migration binds actor to auth.uid and grants execution only to authenticated", () => {
  assert.match(migration, /create or replace function public\.set_ai_provider_status_with_audit/);
  assert.match(migration, /security definer/);
  assert.match(migration, /set search_path = ''/);
  assert.match(migration, /p_status is null or p_status not in/);
  assert.match(migration, /auth\.uid\(\) is null or auth\.uid\(\) <> p_actor_user_id/);
  assert.match(migration, /where pa\.user_id = auth\.uid\(\)/);
  assert.match(migration, /for update/);
  assert.match(migration, /update public\.ai_providers as ap[\s\S]*returning ap\.updated_at into v_updated_at/);
  assert.match(migration, /insert into public\.ai_provider_audit_logs/);
  assert.match(migration, /revoke all on function/);
  assert.match(migration, /to authenticated/);
  assert.doesNotMatch(migration, /to service_role/);
});
