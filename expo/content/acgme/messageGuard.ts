/**
 * L-22 (P-07, severity medium): only messages from Gas's own injected scripts move a filing forward. Each injection
 * gets a fresh nonce written into its `post` helper; a message counts only if it carries a nonce Gas handed out and
 * has not used yet. A script already on the ACGME page that posts a well-formed "submitClicked" or list message
 * without the nonce is dropped, and a captured message cannot be replayed.
 *
 * S-491: the structure check's nonce stays good for what its form says later (fillScript.ts staysOn, FormMessage). Such a
 * message can only hold a case back from filing or, since S-529, make Gas read the page again without filling it.
 *
 * What this does not stop: a page script that hooks JSON.stringify before Gas injects could read one nonce and race
 * the real reply. That needs ACGME's own page to be compromised; AcgmeTab.tsx already drops messages from any other
 * host, and filed still needs the case on ACGME's own list (D-13).
 */

/** Each injected script posts its reply through this line (fillScript.ts HELPERS and LIST). */
const POST_LINE = "var s = JSON.stringify(m);";

/** Whether a script posts a reply at all (the "Show me" outline script does not, so it needs no nonce). */
export const postsReply = (script: string) => script.includes(POST_LINE);

/** At most this many injections may be waiting for their reply; older ones are forgotten. */
export const MAX_OUTSTANDING = 4;

const hex = (bytes: ArrayLike<number>) =>
  Array.from(bytes, (b) => (b & 0xff).toString(16).padStart(2, "0")).join("");

/**
 * 128 random bits as hex. Uses crypto.getRandomValues where the runtime has it; otherwise Math.random, which the web
 * page cannot observe or predict because it runs in the app's JavaScript context, not the page's.
 */
export function newNonce(
  fill: (b: Uint8Array) => void = (b) => {
    const c = (
      globalThis as {
        crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array };
      }
    ).crypto;
    if (c?.getRandomValues) c.getRandomValues(b);
    else
      for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  },
): string {
  const b = new Uint8Array(16);
  fill(b);
  return hex(b);
}

/** The script with its post helper(s) adding the nonce. Throws rather than inject a script that would go unheard. */
export function stampScript(script: string, nonce: string): string {
  if (!/^[0-9a-f]{32}$/.test(nonce)) throw new Error("bad nonce");
  if (!script.includes(POST_LINE))
    throw new Error("script has no post helper to stamp");
  return script
    .split(POST_LINE)
    .join(
      `var s = JSON.stringify(Object.assign({}, m, { gasNonce: "${nonce}" }));`,
    );
}

/** Remember a nonce just handed out, keeping only the newest MAX_OUTSTANDING. */
export function expectReply(
  outstanding: readonly string[],
  nonce: string,
): string[] {
  return [...outstanding, nonce].slice(-MAX_OUTSTANDING);
}

/**
 * The message without its nonce, if the nonce is one Gas is waiting for; that nonce is then used up. Anything else
 * (no nonce, an unknown or used nonce, not JSON) gives `data: null` and leaves the list as it was.
 */
export function acceptMessage(
  outstanding: readonly string[],
  data: string,
): { data: string | null; outstanding: string[] } {
  const keep = [...outstanding];
  try {
    const m = JSON.parse(data);
    if (!m || typeof m !== "object" || Array.isArray(m))
      return { data: null, outstanding: keep };
    const n = (m as { gasNonce?: unknown }).gasNonce;
    const at = typeof n === "string" ? keep.indexOf(n) : -1;
    if (at < 0) return { data: null, outstanding: keep };
    keep.splice(at, 1);
    const rest = { ...(m as Record<string, unknown>) };
    delete rest.gasNonce;
    return { data: JSON.stringify(rest), outstanding: keep };
  } catch {
    return { data: null, outstanding: keep };
  }
}
