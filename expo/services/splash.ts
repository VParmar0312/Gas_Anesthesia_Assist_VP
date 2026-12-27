/**
 * U2.5 (S-079): the native splash (the dark page's #0D121B in dark mode, app.json) stays up until preferences have
 * loaded, so the first frame is drawn in the resident's own appearance, never a white frame first. The timer hides it
 * anyway if the read hangs. Store.load() never rejects and publishes loaded:true on a failed read too (services/store.ts), so a
 * damaged store still hides the splash.
 */

/** The longest the splash waits for preferences, in milliseconds. */
export const SPLASH_MAX_MS = 3000;

/**
 * Start the timer and return a hide that runs at most once: on the first call, or when the timer fires, whichever
 * comes first. A hide that throws is ignored (the splash module can be missing, as on the web).
 */
export function holdSplash(
  hide: () => void,
  ms: number = SPLASH_MAX_MS,
): () => void {
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try {
      hide();
    } catch {
      // Nothing to hide.
    }
  };
  const timer = setTimeout(once, ms);
  return once;
}
