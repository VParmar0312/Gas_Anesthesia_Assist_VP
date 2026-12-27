/**
 * U2.5 (S-079), C2.6: the native splash (the dark page's #0D121B in dark mode, app.json) stays up until preferences have
 * loaded and the first real screen is drawn under it, in the resident's own appearance, never a white frame first. The
 * timer hides it anyway if that never comes, and the safety net's fallback hides it at once. Store.load() never rejects
 * and publishes loaded:true on a failed read too (services/store.ts), so a damaged store still hides the splash.
 */

/** The longest the splash waits, in milliseconds. */
export const SPLASH_MAX_MS = 3000;

/** The hide that holdSplash made last. */
let held: () => void = () => {};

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
  held = once;
  return once;
}

/** C2.6: the held splash goes now, for the safety net's fallback, whose Crisis must not wait under it for the timer. */
export const hideHeldSplash = () => held();

/** C2.6: how long the splash dissolves into the first screen, in milliseconds. */
export const SPLASH_FADE_MS = 200;

/** C2.6: a cut with Reduce Motion or on a crisis path (2.0 and v1.0.0; no motion there), else the fade. */
export function splashOptions(reduced: boolean, path: string): { fade: boolean; duration: number } {
  const still = reduced || /^\/(or|appstore)\/crisis(\/|$)/.test(path);
  return { fade: !still, duration: still ? 0 : SPLASH_FADE_MS };
}

/** C2.6: "/" (app/index.tsx) draws nothing and only leads to Today or Plan; a link has its own path from the start. */
export const splashReady = (preferencesLoaded: boolean, path: string): boolean => preferencesLoaded && path !== "/";

/** C2.6: runs after this many frames, so the new screen is drawn under the splash first. Returns a cancel. */
export function afterFrames(run: () => void, frames = 2): () => void {
  let left = frames;
  const step = () => {
    if (--left > 0) id = requestAnimationFrame(step);
    else run();
  };
  let id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}
