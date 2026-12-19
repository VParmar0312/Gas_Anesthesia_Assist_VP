/**
 * U3.1 (S-081, D-106, threat-model row T21): the development-only mock ACGME host. A release build talks only to the
 * live site; a development build talks to a loopback mock when EXPO_PUBLIC_ACGME_MOCK_ORIGIN names one, and otherwise
 * shows no web view at all. The release export grep (no mock origin in the bundle) is run as a command by the unit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  acgmeHostMode,
  hostLabel,
  hostModeFor,
  isMockUrl,
  MOCK_PATHS,
  mockOrigin,
  mockSiteFor,
} from "../content/acgme/devSite";
import { canInjectFill, liveSite } from "../content/acgme/fillScript";
import { siteWith } from "../content/acgme/learnedSite";
import { PATHS } from "./mock-acgme/pages";
import { fileText } from "./helpers/source";

const MOCK = "http://127.0.0.1:8137";

test("the mock origin resolves only in a development build, only for plain http on loopback", () => {
  assert.equal(mockOrigin(true, MOCK), MOCK);
  assert.equal(mockOrigin(true, `${MOCK}/`), MOCK);
  assert.equal(mockOrigin(true, "http://localhost:8137"), "http://localhost:8137");
  assert.equal(mockOrigin(false, MOCK), null, "not a development build");
  assert.equal(mockOrigin(true, undefined), null, "unset");
  assert.equal(mockOrigin(true, ""), null, "empty");
  for (const bad of [
    "https://127.0.0.1:8137",
    "http://apps.acgme.org",
    "https://apps.acgme.org",
    "http://10.0.0.2:8137",
    "http://192.168.1.4:8137",
    "http://127.0.0.2:8137",
    "http://user@127.0.0.1:8137",
    "http://user:pw@127.0.0.1:8137",
    "http://127.0.0.1:8137/mock",
    "http://127.0.0.1:8137/?x=1",
    "http://127.0.0.1:8137/#x",
    "http://127.0.0.1.example.com:8137",
    "127.0.0.1:8137",
    "not a url",
  ])
    assert.equal(mockOrigin(true, bad), null, bad);
});

test("hostModeFor: live outside development, mock with a valid origin, off in development without one", () => {
  assert.deepEqual(hostModeFor(false, MOCK), { kind: "live" });
  assert.deepEqual(hostModeFor(false, undefined), { kind: "live" });
  assert.deepEqual(hostModeFor(true, undefined), { kind: "off" });
  assert.deepEqual(hostModeFor(true, "https://127.0.0.1:8137"), { kind: "off" });
  assert.deepEqual(hostModeFor(true, "http://10.0.0.2:8137"), { kind: "off" });
  assert.deepEqual(hostModeFor(true, MOCK), { kind: "mock", origin: MOCK, site: mockSiteFor(MOCK) });
});

test("acgmeHostMode reads the environment only inside its __DEV__ branch", () => {
  const g = globalThis as { __DEV__?: boolean };
  const had = Object.prototype.hasOwnProperty.call(g, "__DEV__");
  const dev = g.__DEV__;
  const env = process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN;
  try {
    delete process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN;
    g.__DEV__ = false;
    assert.deepEqual(acgmeHostMode(), { kind: "live" });
    g.__DEV__ = true;
    assert.deepEqual(acgmeHostMode(), { kind: "off" });
    process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN = MOCK;
    assert.equal(acgmeHostMode().kind, "mock");
    g.__DEV__ = false;
    assert.deepEqual(acgmeHostMode(), { kind: "live" }, "a release build ignores the origin");
  } finally {
    if (env === undefined) delete process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN;
    else process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN = env;
    if (had) g.__DEV__ = dev;
    else delete g.__DEV__;
  }
  const src = fileText("content/acgme/devSite.ts");
  assert.match(src, /if \(__DEV__ && process\.env\.EXPO_PUBLIC_ACGME_MOCK_ORIGIN\)/);
  // One guarded read and the value it passes on: no other line reads the variable.
  assert.equal(src.match(/process\.env\.EXPO_PUBLIC_ACGME_MOCK_ORIGIN/g)?.length, 2);
  assert.equal(src.match(/process\.env/g)?.length, 2);
});

test("About reads 'ACGME host: live' when the mock origin is unset, and names the mock when set", () => {
  assert.equal(hostLabel(hostModeFor(false, undefined)), "ACGME host: live");
  assert.equal(hostLabel(hostModeFor(true, undefined)), "ACGME host: live");
  assert.equal(hostLabel(hostModeFor(false, MOCK)), "ACGME host: live");
  assert.equal(hostLabel(hostModeFor(true, MOCK)), `ACGME host: mock ${MOCK}`);
  const about = fileText("app/(tabs)/today/about.tsx");
  assert.match(about, /<Txt>\{hostLabel\(acgmeHostMode\(\)\)\}<\/Txt>/);
  // Right after the build line, which keeps its own pinned call.
  assert.match(about, /buildProfile,\s*process\.env\.EXPO_PUBLIC_SUPABASE_URL \?\? "",\s*\)\}\s*<\/Txt>\s*<Txt>\{hostLabel\(acgmeHostMode\(\)\)\}<\/Txt>/);
});

test("the mock site's paths equal the mock server's PATHS", () => {
  assert.equal(MOCK_PATHS.entry, PATHS.entry);
  assert.equal(MOCK_PATHS.list, PATHS.list);
  assert.deepEqual(mockSiteFor(MOCK), {
    hosts: ["127.0.0.1"],
    entryPaths: [PATHS.entry],
    listPaths: [PATHS.list],
    allowHttp: true,
  });
  assert.ok(canInjectFill(`${MOCK}${PATHS.entry}`, mockSiteFor(MOCK), "entry"));
  assert.ok(canInjectFill(`${MOCK}${PATHS.list}`, mockSiteFor(MOCK), "list"));
  assert.ok(!canInjectFill(`${MOCK}${PATHS.signIn}`, mockSiteFor(MOCK), "entry"));
});

test("siteWith keeps the mock's paths when nothing is learned; the live site still has none", () => {
  const mock = mockSiteFor(MOCK);
  const s = siteWith({}, mock);
  assert.deepEqual(s.entryPaths, [PATHS.entry]);
  assert.deepEqual(s.listPaths, [PATHS.list]);
  assert.equal(s.allowHttp, true);
  assert.deepEqual(siteWith({}), { ...liveSite, entryPaths: [], listPaths: [] });
  // A learned path still replaces the base's.
  assert.deepEqual(siteWith({ entryPath: "/e" }, mock).entryPaths, ["/e"]);
});

test("isMockUrl allows the one exact mock origin, and nothing in live or off mode", () => {
  const mode = hostModeFor(true, MOCK);
  assert.ok(isMockUrl(`${MOCK}${PATHS.entry}`, mode));
  assert.ok(isMockUrl(`${MOCK}${PATHS.signIn}`, mode));
  for (const bad of [
    "http://127.0.0.1:8138/mock/CaseLogs/CaseEntry",
    "https://127.0.0.1:8137/mock/CaseLogs/CaseEntry",
    "http://localhost:8137/mock/CaseLogs/CaseEntry",
    "http://user@127.0.0.1:8137/mock/CaseLogs/CaseEntry",
    "https://apps.acgme.org/ads/",
    "not a url",
  ])
    assert.ok(!isMockUrl(bad, mode), bad);
  assert.ok(!isMockUrl(`${MOCK}${PATHS.entry}`, { kind: "live" }));
  assert.ok(!isMockUrl(`${MOCK}${PATHS.entry}`, { kind: "off" }));
});

test("the ACGME tab and the filing screen use the host mode: off shows no web view, mock lets its origin through", () => {
  const tab = fileText("features/filing/AcgmeTab.tsx");
  assert.match(tab, /if \(!webViewAvailable\(\) \|\| host\.kind === "off"\) return <>\{fallback\}<\/>;/);
  assert.match(
    tab,
    /const allowed = \(url: string\) =>\s*host\.kind === "mock" \? isMockUrl\(url, host\) : isAcgmeHost\(url\);/,
  );
  assert.match(tab, /originWhitelist=\{\s*host\.kind === "mock" \? \[host\.origin\] : \["https:\/\/\*"\]\s*\}/);
  assert.match(tab, /if \(allowed\(r\.url\)\) return true;/);
  assert.match(tab, /if \(allowed\(e\.nativeEvent\.url\)\) onMessage\(e\.nativeEvent\.data\);/);
  assert.doesNotMatch(tab, /http:\/\/\*/, "never every http origin");
  const screen = fileText("app/file/[id].tsx");
  assert.match(screen, /const native = webViewAvailable\(\) && hostMode\.kind !== "off";/);
  assert.match(screen, /const known = hostMode\.kind === "mock" \? emptyLearned : learned;/);
  assert.match(screen, /const site = siteWith\(known, base\);/);
  assert.match(screen, /const path = candidatePath\(url, base\);/);
  assert.match(screen, /native && flow\.step === "open" && !site\.entryPaths\.length \?/);
});

test("in eas.json no build profile but development sets EXPO_PUBLIC_ACGME_MOCK_ORIGIN", () => {
  const eas = JSON.parse(readFileSync(join(__dirname, "..", "eas.json"), "utf8")) as {
    build: Record<string, { env?: Record<string, string> }>;
  };
  assert.ok(Object.keys(eas.build).length > 0);
  for (const [name, profile] of Object.entries(eas.build)) {
    if (name === "development") continue;
    assert.ok(
      !Object.prototype.hasOwnProperty.call(profile.env ?? {}, "EXPO_PUBLIC_ACGME_MOCK_ORIGIN"),
      `${name} must not set the mock origin`,
    );
  }
});
