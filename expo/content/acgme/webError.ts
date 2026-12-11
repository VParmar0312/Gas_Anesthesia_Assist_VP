/**
 * B-20c: what the ACGME tab says when ACGME's page does not load. Offline, iOS otherwise shows a blank page inside Gas.
 * Error codes: iOS NSURLError (Apple Foundation "URL Loading System Error Codes": -1009 not connected, -1001 timed out,
 * -1004 cannot connect, -1005 connection lost, -1003 host not found, -1020 data not allowed); Android WebViewClient
 * ERROR_* (-2 host lookup, -6 connect, -8 timeout).
 */
const OFFLINE = new Set([-1009, -1001, -1004, -1005, -1003, -1020, -2, -6, -8]);

export function acgmeLoadErrorText(code: number | undefined): string {
  return code !== undefined && OFFLINE.has(code)
    ? "No connection, so ACGME's site cannot open. Your cases stay on this phone; file them when you are online."
    : "ACGME's site did not load. Try again; if it keeps failing, the site may be down for maintenance.";
}
