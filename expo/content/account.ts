/**
 * C-06: the Gas account, signed in with a one-time code sent by email (Supabase Auth, D-15). Pure rules, no network:
 * what counts as an address and a code, and the words the screen shows for each failure. The account is optional:
 * everything on the phone works without it (D-03); it unlocks the server features that must know whose budget to
 * charge (C-22, D-21) and, later, sync (C-10). Only the address leaves the phone at sign-in; never a case.
 */

/** Trimmed and lower-cased, so "Name@Mail.com " and "name@mail.com" are one account. */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * A plain shape check (one @, a dot in the domain, no spaces, at most 254 characters, RFC 5321). The server sends the
 * code; this only stops obvious typos before a request is spent (sends are rate limited).
 */
export function isEmail(raw: string): boolean {
  const e = normalizeEmail(raw);
  return (
    e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !e.includes("..")
  );
}

/** Digits only: pasted codes often carry spaces or a dash ("123 456"). */
export function cleanCode(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** Supabase email codes are 6 digits by default and 6 to 10 when the project sets a longer length. */
export function isCode(raw: string): boolean {
  return /^\d{6,10}$/.test(cleanCode(raw));
}

/**
 * Hospital addresses end with training, and some hospital mail filters hold automated mail, so the screen suggests a
 * personal address. A hint only; any address works.
 */
export function looksInstitutional(raw: string): boolean {
  const domain = normalizeEmail(raw).split("@")[1] ?? "";
  return /(\.edu|\.org|hospital|health|medical|med\.|clinic|\.nhs\.)/.test(
    domain,
  );
}

export interface AuthFailure {
  /** Supabase Auth error code (`AuthError.code`), when the server sent one. */
  code?: string;
  status?: number;
  message?: string;
}

/**
 * What to tell the resident, in plain words, for each failure Supabase Auth reports
 * (https://supabase.com/docs/guides/auth/debugging/error-codes). Unknown failures get one generic line; the raw
 * message is never shown (it can name internals).
 */
export function authFailureText(f: AuthFailure): string {
  const code = f.code ?? "";
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    f.status === 429
  )
    return "Too many codes asked for. Wait a minute, then ask again.";
  if (code === "otp_expired")
    return "That code has expired or was already used. Ask for a new one.";
  if (code === "email_address_invalid" || code === "validation_failed")
    return "That address was not accepted. Check it and try again.";
  if (code === "email_address_not_authorized")
    return "Sign-in email is not switched on for this address yet.";
  if (code === "otp_disabled" || code === "signup_disabled")
    return "Sign-in by email code is switched off on the server.";
  if (f.status === 0 || /network|fetch/i.test(f.message ?? ""))
    return "No connection. Everything on this phone still works; try again when online.";
  return "Sign-in did not work. Try again in a moment.";
}

/** Where the sign-in stands; the screen shows one step at a time. */
export type SignInStep =
  | { step: "email" }
  | { step: "code"; email: string; sentAt: number }
  | { step: "signedIn"; email: string };

/** Supabase lets an address ask for a new code once every 60 seconds by default. */
export const RESEND_AFTER_S = 60;

export function secondsUntilResend(sentAt: number, now: number): number {
  // A clock read before the send (the screen's last tick) must not show more than the full wait.
  const waited = Math.max(0, Math.floor((now - sentAt) / 1000));
  return Math.max(0, RESEND_AFTER_S - waited);
}

/**
 * C-08 (App Store guideline 5.1.1(v)): the words for deleting the account in the app. The server deletes the sign-in
 * account and its profile (by cascade). The AI usage records (time, model, size, cost) are kept with no link to the
 * account (ai_usage.user_id set to null, supabase/migrations/20261215120000_ai_usage_kept_on_account_delete.sql),
 * because they are what the service's daily spending limit across all accounts adds up. Cases live on the phone, not
 * on the server, so they stay unless the resident also asks for this phone's data to be erased (a separate choice,
 * off by default).
 */
export const DELETE_ACCOUNT = {
  open: "Delete account",
  title: "Delete your Gas account?",
  deletes:
    "This deletes your sign-in account and your profile on the server. It cannot be undone. The server keeps the records of your AI suggestion use (time, model, size and cost) with no link to any account, for that day's spending limit, and deletes them after midnight UTC.",
  stays:
    "Your cases, case log, checklists and settings are kept on this phone, not on the server, so they stay here unless you also choose to erase them below.",
  eraseChoice:
    "Also erase what Gas keeps on this phone: cases, case log, checklists, notes and settings",
  /** S-501: the cookies of ACGME's page are the web view's. react-native-webview has no call that removes them. */
  eraseLeaves:
    "Not erased: your sign-in on ACGME's page, if you filed cases from Gas. To end it, sign out on that page first, or delete the Gas app from this phone.",
  confirm: "Delete account now",
  confirmErase: "Delete account and erase this phone's data",
  cancel: "Keep my account",
  /** C-08a: the confirm button while the deletion runs (the shared button would otherwise say "Saving…"). */
  busy: "Deleting…",
  done: "Your account is deleted and this phone is signed out. Your cases stay on this phone.",
  doneErased:
    "Your account is deleted, this phone is signed out of it, and your cases, case log, checklists, notes and settings are erased. If you filed cases from Gas, ACGME's page may still be signed in: delete the Gas app from this phone to end that.",
} as const;

/**
 * What to tell the resident when the server did not confirm the deletion. The phone guarantees only its own side:
 * nothing on it changed and the resident is still signed in, so they can try again. A 401 most likely follows an
 * earlier try that deleted the account but whose answer was lost: the token's user is gone. Signing in again would make
 * a new account, so the text says to sign out on this phone instead.
 */
export function deleteFailureText(status: number): string {
  const kept = "Nothing on this phone was changed.";
  if (status === 0)
    return `No connection, so the account was not deleted. ${kept} Try again when online.`;
  if (status === 401)
    return `The server did not accept this phone's sign-in. Your account may already be deleted: an earlier try can finish even when its answer does not arrive. ${kept} Tap Sign out on this phone.`;
  if (status === 404)
    return `Account deletion is not available on the server yet. ${kept}`;
  if (status === 200)
    return `The server did not confirm the deletion. ${kept} Try again in a moment.`;
  return `The account could not be deleted (server answered ${status}). ${kept} Try again later.`;
}

/** Keys Gas keeps on the phone: its own `gas:` keys (with their previous and recovery copies) and the v1 app's keys. */
export const LEGACY_KEYS = [
  "anesthesia_case_logs",
  "anesthesia_acgme_requirements",
  "anesthesia_checklist_state",
] as const;
export function isGasKey(key: string): boolean {
  return key.startsWith("gas:") || (LEGACY_KEYS as readonly string[]).includes(key);
}
