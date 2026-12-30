/**
 * S-158 / S-132: how a page opened from outside the screens (a tapped notification, a deep link) gets past the native
 * Start a case sheet.
 *
 * On iOS with NATIVE_SHEET, /capture is a presented form sheet, and a page pushed while it is up opens under it
 * (react-native-screens; features/CaseEditorSheet.tsx leaveSheet). While that sheet is up it registers its way out
 * here: hold the draft (content/captureHold.ts), let the route go, then router.dismissTo the page. A root-level opener
 * goes through openFromRoot, which uses that way out when it is registered and a plain push otherwise. S-231: the way
 * out stays registered until the sheet closes (its cleanup), because a link to /capture itself keeps the sheet up.
 * T-C3.6b: every sheet that is a page of its own does the same, by CaseEditorSheet (Starting totals is the second).
 * On the web, on Android and with the native sheet off nothing registers, so every open stays a plain push.
 *
 * Kept import-free, like captureHold.ts: a slot in memory only.
 */
export type SheetLeave = (href: string) => void;

let leave: SheetLeave | null = null;

/**
 * The native sheet is up: links from the root leave through `fn`. The cleanup empties the slot only while it still
 * holds this `fn`, so a sheet closing after another one opened never removes the newer one's way out.
 */
export function registerSheetLeave(fn: SheetLeave): () => void {
  leave = fn;
  return () => {
    if (leave === fn) leave = null;
  };
}

/** Opens `href` from a root-level listener: past the native sheet when it is up (dismiss first), else a plain push. */
export function openFromRoot(router: { push(href: string): void }, href: string): void {
  if (!sheetTakesLink(href)) router.push(href);
}

/**
 * A deep link arriving while the native sheet is up: the sheet opens `href` itself and true is returned, so the
 * caller (app/+native-intent.tsx) gives the router nothing to navigate. False when no sheet is up.
 */
export function sheetTakesLink(href: string): boolean {
  if (!leave) return false;
  leave(href);
  return true;
}

/** S-231: which capture page an `into` names: its case, or "" for a new case (a missing and an empty one are the same). */
export const capturePage = (into: string | null | undefined): string => into ?? "";

/**
 * S-231: true when `href` is the capture page that is open (`into`: the case it adds to, if any), whatever its mode:
 * the sheet stays up and only switches. Another case's page is not the same one: its link leaves, so the draft is held.
 */
export function staysOnCapture(href: string, into: string | undefined): boolean {
  const [path, query] = href.split("?");
  return (
    path.replace(/\/$/, "") === "/capture" &&
    capturePage(new URLSearchParams(query).get("into")) === capturePage(into)
  );
}
