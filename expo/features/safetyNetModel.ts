/**
 * U2.5 (S-079): the safety net's plain logic, kept apart from features/SafetyNet.tsx so node tests can run it (a test
 * cannot import a React Native .tsx file). A screen that throws while it draws shows the fallback instead of a blank
 * screen: the Crisis chip (features/CrisisChip.tsx, CRISIS_LIST), storage recovery and "Try again".
 *
 * Nothing here reads a flag: tests/flow-model.test.ts pins the only flag readers.
 */

/** Where storage recovery lives: the "Storage recovery" accordion and features/Recovery.tsx on Preferences. */
export const RECOVERY = "/(tabs)/today/about" as const;

/**
 * Where the fallback's Crisis goes when the Crisis chip cannot help (rootCrisisNeeded): the tab layer itself failed
 * (the root net caught an error on a tab path: every tab screen has its own net, so only the tabs' layout or navigator
 * reaches the root net from there), or the crisis list is the screen that failed. The crisis list would fail again, so
 * Crisis opens the v1.0.0 crisis protocols, which sit on the root stack outside the tabs (app/appstore/crisis). When
 * the tab layer failed, storage recovery is drawn in the fallback itself for the same reason.
 */
export const ROOT_CRISIS = "/appstore/crisis" as const;
export const ROOT_CRISIS_TITLE = "Crisis";
export const ROOT_CRISIS_LABEL = "Crisis protocols";

/** True when the root net caught an error while a tab path was showing: the tab layer is what failed. */
export function tabLayerFailed(root: boolean, firstSegment: string | undefined): boolean {
  return root && firstSegment === "(tabs)";
}

/** A path or segment list without its query, hash, trailing slash and route groups such as "(tabs)". */
function plainPath(parts: readonly string[]): string {
  return parts.filter((part) => part !== "" && !/^\(.*\)$/.test(part)).join("/");
}

/**
 * True when the screen that failed is the crisis list itself (features/CrisisChip.tsx CRISIS_LIST, reached as
 * /or/crisis, /(tabs)/or/crisis or /or/crisis/, with or without a query). The Crisis chip opens that same list, so
 * from its fallback the chip would land on the same failing screen: the path would not change, the net would not
 * clear, and Try again would throw again. A protocol page under it (/or/crisis/[protocolId]) is not the list.
 */
export function crisisListFailed(segments: readonly string[], pathname: string): boolean {
  const list = "or/crisis";
  return plainPath(pathname.split(/[?#]/)[0].split("/")) === list || plainPath(segments) === list;
}

/**
 * Whether the fallback's Crisis opens the v1.0.0 crisis protocols on the root stack (ROOT_CRISIS) instead of the
 * Crisis chip: when the tab layer failed (the list inside the tabs would fail again) and when the crisis list itself
 * is the screen that failed. Everywhere else the fallback keeps the one Crisis chip (D-74).
 */
export function rootCrisisNeeded(
  root: boolean,
  segments: readonly string[],
  pathname: string,
): boolean {
  return tabLayerFailed(root, segments[0]) || crisisListFailed(segments, pathname);
}

/**
 * S-116: true when the screen that failed is the storage recovery screen itself (RECOVERY, reached as /today/about,
 * /(tabs)/today/about or /today/about/, with or without a query). "Open storage recovery" pushes that same screen, so
 * from its fallback the button would land on the same failing screen: the path would not change, the net would not
 * clear, and the resident would have no way to recovery. Same shape as crisisListFailed.
 */
export function recoveryScreenFailed(segments: readonly string[], pathname: string): boolean {
  const screen = plainPath(RECOVERY.split("/"));
  return plainPath(pathname.split(/[?#]/)[0].split("/")) === screen || plainPath(segments) === screen;
}

/**
 * Whether the fallback draws storage recovery itself (features/Recovery.tsx) instead of the button that opens the
 * recovery screen: when the tab layer failed (the screen is inside the tabs and could not draw) and when the recovery
 * screen is the one that failed.
 */
export function recoveryInPlace(
  tabLayer: boolean,
  segments: readonly string[],
  pathname: string,
): boolean {
  return tabLayer || recoveryScreenFailed(segments, pathname);
}

/**
 * True when no tab bar is on screen under the fallback: the tab layer failed (its bar went with it), or the failing
 * screen sits on the root stack outside the tabs (a tool page, a v1.0.0 screen). A tab's own net leaves the bar up.
 */
export function tabBarGone(tabLayer: boolean, segments: readonly string[]): boolean {
  return tabLayer || segments[0] !== "(tabs)";
}

/** What the resident reads when a screen stopped drawing. Plain words; nothing saved is changed by the error. */
export const FALLBACK_TITLE = "This screen stopped working";
export const FALLBACK_TEXT =
  "Nothing you saved has changed. Crisis protocols still open from here. Try again, or open another tab. If this keeps happening, storage recovery can restore the previous copy of your data.";
/** S-116: the same words without "or open another tab", for a fallback with no tab bar to open one from. */
export const FALLBACK_TEXT_ROOT =
  "Nothing you saved has changed. Crisis protocols still open from here. Try again. If this keeps happening, storage recovery can restore the previous copy of your data.";

/** The fallback's text: it names another tab only when a tab bar is there to open one (tabBarGone). */
export function fallbackText(noTabs: boolean): string {
  return noTabs ? FALLBACK_TEXT_ROOT : FALLBACK_TEXT;
}
export const TRY_AGAIN = "Try again";
export const OPEN_RECOVERY = "Open storage recovery";

/** The boundary's state: whether a child threw while drawing, and the error's message (shown in development only). */
export type NetState = { failed: boolean; message: string };

/** The state before any error, and after a reset. */
export const CLEAR: NetState = { failed: false, message: "" };

/** getDerivedStateFromError: any thrown value (not only an Error) becomes the failed state. */
export function caughtState(error: unknown): NetState {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unknown error";
  return { failed: true, message };
}

/** componentDidUpdate: a failed boundary clears when the route (its reset key) changes. */
export function shouldReset(
  previousKey: string,
  nextKey: string,
  state: NetState,
): boolean {
  return state.failed && previousKey !== nextKey;
}

/**
 * S-874: true when a path change is the app falling back to its start, not a way out. When the tab layer failed, its
 * navigator is unmounted, its state is cleared and the path falls back to "/", which only leads into the tabs
 * (app/index.tsx): clearing there would throw again, over and over, with nothing on screen. So the net holds its
 * fallback at "/" until Crisis or "Try again". A root-stack page that failed still clears there and lands on Today.
 */
export function startAgain(tabsFailed: boolean, nextKey: string): boolean {
  return tabsFailed && plainPath(nextKey.split(/[?#]/)[0].split("/")) === "";
}

/**
 * The detail line under the fallback: the error's message in a development build only, never a stack trace, and
 * nothing at all in production (pass `__DEV__`).
 */
export function showDetail(dev: boolean, message = ""): string {
  return dev ? message : "";
}
