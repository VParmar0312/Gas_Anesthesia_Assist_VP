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
