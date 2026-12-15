/**
 * C-08 (App Store guideline 5.1.1(v)): deleting a resident's account from inside the app. Hand-written and free of
 * Deno APIs, so the app's tests run it with fakes (expo/tests/delete-account-server.test.ts); the Edge Function
 * supplies the real Supabase calls.
 *
 * The account deleted is always the one the access token belongs to. The request body is never read, so no caller can
 * name another account. Deleting the auth user removes the resident's `profiles` row and `ai_usage` rows through their
 * ON DELETE CASCADE foreign keys (migrations/20261209190000_profiles_ai_usage.sql). Nothing is logged.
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
