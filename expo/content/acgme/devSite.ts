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

/** The About line. Off (a dev build with no mock) reads as live too: the web view is not shown there at all. */
export function hostLabel(mode: AcgmeHostMode): string {
  return mode.kind === "mock" ? `ACGME host: mock ${mode.origin}` : "ACGME host: live";
}
