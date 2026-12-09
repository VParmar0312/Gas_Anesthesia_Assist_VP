/**
 * C-06: sign in with a code sent by email, and sign out. Each function takes the client, so tests drive them against
 * a fake server and the screen passes the app's client. Only the address and the code are sent; nothing from a case.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  authFailureText,
  cleanCode,
  isCode,
  isEmail,
  normalizeEmail,
} from "../content/account";

export type Result = { ok: true } | { ok: false; text: string };

const failure = (e: unknown): Result => {
  const x = (e ?? {}) as { code?: string; status?: number; message?: string };
  return {
    ok: false,
    text: authFailureText({
      code: x.code,
      status: x.status,
      message: x.message,
    }),
  };
};

/** Step 1: email a code. A new address gets an account (residents sign up and sign in the same way). */
export async function sendCode(
  client: SupabaseClient,
  rawEmail: string,
): Promise<Result> {
  if (!isEmail(rawEmail))
    return { ok: false, text: "Type a full email address." };
  try {
    const { error } = await client.auth.signInWithOtp({
      email: normalizeEmail(rawEmail),
      options: { shouldCreateUser: true },
    });
    return error ? failure(error) : { ok: true };
  } catch (e) {
    return failure(e);
  }
}

/**
 * Step 2: check the code; on success the session is stored (Keychain on iOS) and the resident's profile row exists
 * (C-03a: one row per resident, created by the resident's own insert, which row-level security limits to their id).
 */
export async function verifyCode(
  client: SupabaseClient,
  rawEmail: string,
  rawCode: string,
): Promise<Result> {
  if (!isCode(rawCode))
    return { ok: false, text: "The code is the 6 digits in the email." };
  try {
    const { data, error } = await client.auth.verifyOtp({
      email: normalizeEmail(rawEmail),
      token: cleanCode(rawCode),
      type: "email",
    });
    if (error) return failure(error);
    const id = data.user?.id;
    if (id) {
      // Already there after the first sign-in: duplicates are ignored, and a failure here does not undo the sign-in.
      await client
        .from("profiles")
        .upsert({ id }, { onConflict: "id", ignoreDuplicates: true });
    }
    return { ok: true };
  } catch (e) {
    return failure(e);
  }
}

/** Signs this phone out (other devices keep their sessions) and removes the stored tokens. */
export async function signOut(client: SupabaseClient): Promise<Result> {
  try {
    const { error } = await client.auth.signOut({ scope: "local" });
    return error ? failure(error) : { ok: true };
  } catch (e) {
    return failure(e);
  }
}

/** The signed-in address, or null; read from the stored session, no network. */
export async function currentEmail(
  client: SupabaseClient,
): Promise<string | null> {
  const { data } = await client.auth.getSession();
  return data.session?.user.email ?? null;
}
