/**
 * C-08 (App Store guideline 5.1.1(v)): deleting a resident's account from inside the app. Hand-written and free of
 * Deno APIs, so the app's tests run it with fakes (expo/tests/delete-account-server.test.ts); the Edge Function
 * supplies the real Supabase calls.
 *
 * The account deleted is always the one the access token belongs to. The request body is never read, so no caller can
 * name another account. Deleting the auth user removes the resident's `profiles` row through its ON DELETE CASCADE
 * foreign key (migrations/20261209190000_profiles_ai_usage.sql). The resident's `ai_usage` rows (time, task, model,
 * tokens, cost) are kept with user_id set to null (ON DELETE SET NULL,
 * migrations/20261215120000_ai_usage_kept_on_account_delete.sql): they are what the all-accounts daily dollar ceiling
 * sums, so deleting an account must not lower today's total (sign up, spend, delete, repeat). Once the user is gone,
 * no resident can read them (row-level security matches auth.uid() = user_id). Nothing is logged.
 */
import { type ChargeDeps, identify } from "./charge.ts";

export type DeleteAccountDeps = Pick<ChargeDeps, "verify"> & {
  /** Auth admin delete of this user id, with the server's secret key. Throws when Supabase refuses. */
  deleteUser(userId: string): Promise<void>;
};

export type DeleteAccountAnswer = {
  status: number;
  body: Record<string, unknown>;
};

/** The whole request: method, then the token's user, then the delete. Takes no body. */
export async function deleteAccount(
  deps: DeleteAccountDeps,
  method: string,
  authHeader: string | null | undefined,
): Promise<DeleteAccountAnswer> {
  if (method !== "POST") return { status: 405, body: { error: "POST only" } };
  const who = await identify(deps, authHeader);
  if (!who.ok) return { status: who.status, body: who.body };
  try {
    await deps.deleteUser(who.userId);
  } catch {
    return { status: 502, body: { error: "delete failed" } };
  }
  return { status: 200, body: { deleted: true } };
}
