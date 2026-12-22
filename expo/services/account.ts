/**
 * C-06: sign in with a code sent by email, and sign out. Each function takes the client, so tests drive them against
 * a fake server and the screen passes the app's client. Only the address and the code are sent; nothing from a case.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  authFailureText,
  cleanCode,
  DELETE_ACCOUNT,
  deleteFailureText,
  isCode,
  isEmail,
  isGasKey,
  normalizeEmail,
} from "../content/account";
import { clearShared } from "../content/sharedValues";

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
    return {
      ok: false,
      text: "Type the whole code from the email: 6 to 10 digits.",
    };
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

/** C-08: what account deletion needs; the screen passes the app's client, stores and storage, tests pass fakes. */
export type DeleteAccountDeps = {
  /** The delete-account Edge Function (functionInvoker in services/supabaseCore.ts). Sends no user id. */
  invoke(body: Record<string, unknown>): Promise<{ status: number; body: unknown }>;
  /** Signs this phone out and removes the stored session (signOut above). */
  signOut(): Promise<Result>;
  /** Erases what Gas keeps on this phone (erasePhoneData); called only when the resident chose it. */
  erasePhone(): Promise<void>;
};

/**
 * C-08: delete the signed-in account. Nothing happens without `confirmed`. The server goes first; if it does not
 * answer `{ deleted: true }`, nothing on the phone changes. After it does, this phone signs out (the session is
 * removed from the Keychain) and, only when chosen, the phone's Gas data is erased.
 */
export async function deleteMyAccount(
  deps: DeleteAccountDeps,
  choice: { confirmed: boolean; erasePhone: boolean },
): Promise<{ ok: true; text: string } | { ok: false; text: string }> {
  if (!choice.confirmed)
    return { ok: false, text: "Confirm first. Nothing on this phone was changed." };
  let r: { status: number; body: unknown };
  try {
    r = await deps.invoke({});
  } catch {
    r = { status: 0, body: null };
  }
  const deleted =
    r.status === 200 && (r.body as { deleted?: unknown } | null)?.deleted === true;
  if (!deleted) return { ok: false, text: deleteFailureText(r.status) };
  const out = await deps.signOut().catch(() => ({ ok: false }) as Result);
  const signedOut = out.ok
    ? ""
    : " This phone did not finish signing out; tap Sign out on this phone.";
  if (!choice.erasePhone) return { ok: true, text: DELETE_ACCOUNT.done + signedOut };
  try {
    await deps.erasePhone();
  } catch {
    return {
      ok: true,
      text:
        "Your account is deleted. Erasing this phone's data did not finish; your cases may still be here." +
        signedOut,
    };
  }
  return { ok: true, text: DELETE_ACCOUNT.doneErased + signedOut };
}

/**
 * C-08: erase everything Gas keeps on this phone. The values offered across calculators go first (memory only, S-226),
 * so a store that fails cannot leave them. Each store is emptied in memory first (startFresh), then every Gas
 * key is removed from storage, with the previous and recovery copies the stores keep, and the calendar links kept in
 * the Keychain. Last, Gas's scheduled local notifications (the weekly filing reminder and the end-of-shift reminder,
 * features/FilingReminder.tsx) are cancelled, so no reminder about the erased cases arrives later. The screen passes
 * null where there are none (web). The sign-in session is not touched here (signOut removes it).
 */
export async function erasePhoneData(d: {
  stores: { startFresh(): Promise<void> }[];
  keys: {
    getAllKeys(): Promise<readonly string[]>;
    multiRemove(keys: string[]): Promise<void>;
  };
  links?: { removeItem(key: string): Promise<void> } | null;
  linkKeys?: string[];
  /** Cancels every scheduled local notification Gas set (expo-notifications cancelAllScheduledNotificationsAsync). */
  notifications: { cancelAll(): Promise<void> } | null;
}): Promise<number> {
  clearShared();
  for (const s of d.stores) await s.startFresh();
  if (d.links) for (const k of d.linkKeys ?? []) await d.links.removeItem(k);
  const gone = (await d.keys.getAllKeys()).filter(isGasKey);
  if (gone.length) await d.keys.multiRemove(gone);
  if (d.notifications) await d.notifications.cancelAll();
  return gone.length;
}
