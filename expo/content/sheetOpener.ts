/**
 * S-158 / S-132: how a page opened from outside the screens (a tapped notification, a deep link) gets past the native
 * Start a case sheet.
 *
 * On iOS with NATIVE_SHEET, /capture is a presented form sheet, and a page pushed while it is up opens under it
 * (react-native-screens; features/CaseEditorSheet.tsx leaveSheet). While that sheet is up it registers its way out
 * here: hold the draft (content/captureHold.ts), let the route go, then router.dismissTo the page. A root-level opener
 * goes through openFromRoot, which uses that way out when it is registered and a plain push otherwise. On the web, on
 * Android and with the native sheet off nothing registers, so every open stays a plain push.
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

/** Takes the registered way out from the slot (each one is used once: the sheet is leaving). */
function takeLeave(): SheetLeave | null {
  const fn = leave;
  leave = null;
  return fn;
}

/** Opens `href` from a root-level listener: past the native sheet when it is up (dismiss first), else a plain push. */
export function openFromRoot(router: { push(href: string): void }, href: string): void {
  const fn = takeLeave();
  if (fn) fn(href);
  else router.push(href);
}

/**
 * A deep link arriving while the native sheet is up: the sheet leaves to `href` itself and true is returned, so the
 * caller (app/+native-intent.tsx) gives the router nothing to navigate. False when no sheet is up.
 */
export function sheetTakesLink(href: string): boolean {
  const fn = takeLeave();
  if (!fn) return false;
  fn(href);
  return true;
}
