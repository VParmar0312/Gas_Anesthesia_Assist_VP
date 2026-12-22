/**
 * U3.1 (S-081, D-106, threat-model row T21): which ACGME host the filing screen talks to.
 *
 * - live: a release build. The ACGME tab opens apps.acgme.org and nothing else (AcgmeTab isAcgmeHost, liveSite).
 * - mock: a development build started with EXPO_PUBLIC_ACGME_MOCK_ORIGIN set to the local mock ACGME server
 *   (`npm run sim:metro`). Plain http on 127.0.0.1 or localhost only, with the mock's own entry and list paths, so a
 *   simulator files synthetic cases without ever loading apps.acgme.org.
 * - off: a development build with no valid mock origin. The filing screen offers the copy-fields list instead of the
 *   web view, so automation in a dev build never reaches the live site.
 *
 * Only acgmeHostMode() reads the environment, and only inside its `__DEV__` branch: a release bundle folds that branch
 * away, so the mock origin never ships (the close test greps a release iOS export for it).
 */
import { FillSite } from "./fillScript";

/** The mock server's paths. They repeat PATHS in tests/mock-acgme/pages.ts (a test keeps the two equal). */
export const MOCK_PATHS = {
  entry: "/mock/CaseLogs/CaseEntry",
  list: "/mock/CaseLogs/List",
} as const;

export type AcgmeHostMode =
  | { kind: "mock"; origin: string; site: FillSite }
  | { kind: "live" }
  | { kind: "off" };

const LOOPBACK = new Set(["127.0.0.1", "localhost"]);

/**
 * The normalized mock origin, or null: only in a development build, and only for plain http on 127.0.0.1 or
 * localhost with no user, password, path, query or fragment.
 */
export function mockOrigin(dev: boolean, origin: string | undefined): string | null {
  if (!dev || !origin) return null;
  let u: URL;
  try {
    u = new URL(origin);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" || u.username || u.password) return null;
  if (!LOOPBACK.has(u.hostname.toLowerCase())) return null;
  if ((u.pathname !== "/" && u.pathname !== "") || u.search || u.hash) return null;
  if (!/^http:\/\/[^/@?#]+\/?$/i.test(origin.trim())) return null;
  return u.origin;
}

/** The mock ACGME site at this origin: its one host, its own paths, plain http allowed. */
export function mockSiteFor(origin: string): FillSite {
  return {
    hosts: [new URL(origin).hostname.toLowerCase()],
    entryPaths: [MOCK_PATHS.entry],
    listPaths: [MOCK_PATHS.list],
    allowHttp: true,
  };
}

/** Pure: mock when dev and the origin is a valid loopback mock, off when dev without one, live otherwise. */
export function hostModeFor(dev: boolean, origin: string | undefined): AcgmeHostMode {
  if (!dev) return { kind: "live" };
  const o = mockOrigin(dev, origin);
  return o ? { kind: "mock", origin: o, site: mockSiteFor(o) } : { kind: "off" };
}

/** The one place that reads the environment; the branch disappears from a release bundle. */
export function acgmeHostMode(): AcgmeHostMode {
  if (__DEV__ && process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN)
    return hostModeFor(true, process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN);
  return __DEV__ ? { kind: "off" } : { kind: "live" };
}

/** Is this address on the mock's exact origin (and carries no user or password)? Always false outside mock mode. */
export function isMockUrl(url: string, mode: AcgmeHostMode): boolean {
  if (mode.kind !== "mock") return false;
  try {
    const u = new URL(url);
    return !u.username && !u.password && u.origin === mode.origin;
  } catch {
    return false;
  }
}

/**
 * The About line. S-162: off (a development build with no mock) names itself, so a dev build never claims the live
 * host it cannot open; a release build reads live.
 */
export function hostLabel(mode: AcgmeHostMode): string {
  if (mode.kind === "mock") return `ACGME host: mock ${mode.origin}`;
  return mode.kind === "off" ? "ACGME host: none (development build)" : "ACGME host: live";
}

/** Does the address name ACGME's domain at all, whatever its scheme or a trailing dot? */
function namesAcgme(url: string): boolean {
  try {
    return /(^|\.)acgme\.org\.?$/i.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * S-162: what the ACGME tab does with a navigation request. "load" keeps it in the web view, "open" hands it to
 * Safari, "block" does neither. In mock mode an ACGME address (isLive, AcgmeTab's isAcgmeHost, or any address on
 * acgme.org) is blocked: a simulator on the mock never loads the live site, in the web view or in Safari.
 */
export function requestAction(
  url: string,
  mode: AcgmeHostMode,
  isLive: (url: string) => boolean,
): "load" | "open" | "block" {
  if (mode.kind === "mock") {
    if (isMockUrl(url, mode)) return "load";
    if (isLive(url) || namesAcgme(url)) return "block";
  } else if (isLive(url)) return "load";
  return /^https:\/\//.test(url) ? "open" : "block";
}

/** S-254: the mock's case list, where the tab starts for a submitted case; null outside mock mode. */
export const mockListUrl = (mode: AcgmeHostMode): string | null =>
  mode.kind === "mock" ? `${mode.origin}${MOCK_PATHS.list}` : null;

/**
 * The tab's first address. Mock mode opens the mock's entry form, or its case list when `start` is exactly that
 * (S-254), and never an ACGME address, whatever was learned; otherwise the learned start when it is ACGME's own, else
 * ACGME's start page.
 */
export function firstAddress(
  mode: AcgmeHostMode,
  start: string | undefined,
  isLive: (url: string) => boolean,
  liveStart: string,
): string {
  if (mode.kind === "mock")
    return start && start === mockListUrl(mode) ? start : `${mode.origin}${MOCK_PATHS.entry}`;
  return start && isLive(start) ? start : liveStart;
}
