/**
 * Craft program C0a step 3: nothing stands between a cold start and a crisis page, also with the app lock on.
 *
 * The web export has no lock (features/AppLock.tsx: iOS and Android only), so the locked half is read here, from the
 * lock's own rules and from the screens' source; the offline half runs in a browser (scripts/offline-crisis-check.js,
 * which also runs this file). Together they say: a locked phone that starts cold with no network shows Today with the
 * Crisis chip outside the lock; one tap opens the crisis list, one more a protocol (the 2-tap budget of
 * ops/design/IA.md §4). This file reads text: it draws no locked screen. A real locked iPhone in airplane mode is phone
 * check 461 (ops/TESTFLIGHT-REVIEW.md), never marked done by a session.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { coverScreen, DEFAULT_LOCK, isPrivateRoute } from "../content/appLock";
import { todayCrisisSlot } from "../content/crisisOrder";
import { crisisEntries } from "../content/catalog";
import { v1OnlyCrisisEntries } from "../content/crisisList";
import { AX1 } from "../constants/theme";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

const LOCKED = true;
const IN_FRONT = false; // not hidden: Gas is the app in front

test("the lock is on unless the resident turns it off, so a cold start is a locked start", () => {
  assert.equal(DEFAULT_LOCK.enabled, true);
});

test("locked: Today, the crisis list and every crisis page are never covered", () => {
  for (const route of [
    ["(tabs)", "today"],
    ["(tabs)", "or", "crisis"],
    ["(tabs)", "or", "crisis", "[protocolId]"],
    ["appstore", "crisis"],
    ["appstore", "crisis", "[protocolId]"],
  ]) {
    assert.equal(isPrivateRoute(route), false, route.join("/"));
    assert.equal(coverScreen(route, LOCKED, IN_FRONT), false, route.join("/"));
  }
  // The resident's own record is covered, so the test above is not passing because nothing is.
  assert.equal(coverScreen(["(tabs)", "log"], LOCKED, IN_FRONT), true);
});

test("locked: Today draws its one Crisis chip in a row of its own, at every text size", () => {
  for (const scale of [1, 1.2, AX1, 3.571]) assert.equal(todayCrisisSlot(scale, LOCKED), "tools", `scale ${scale}`);
  const today = read("app/(tabs)/today/index.tsx");
  const slot = '{todayCrisisSlot(fontScale, locked) === "tools" ? <TodayTools /> : null}';
  const at = today.indexOf(slot);
  assert.ok(at > 0, "Today draws TodayTools for the tools slot");
  assert.equal(today.indexOf(slot, at + 1), -1, "once");
  // The row sits outside every <Private> block: as many closed as opened before it.
  const before = today.slice(0, at);
  const opened = (before.match(/<Private(?:\s[^>]*?)?(?<!\/)>/g) ?? []).length;
  const closed = (before.match(/<\/Private>/g) ?? []).length;
  assert.ok(opened >= 4, "the Private blocks before it were counted");
  assert.equal(opened, closed, "the Crisis chip's row is not inside a Private block");
  // Nor inside a condition on the lock: only white space lies between the Private block before it and the row.
  assert.match(before, /<\/Private>\s*$/, "the row directly follows a closed Private block");
  // The row is the chip and nothing else, and neither it nor the chip asks about the lock.
  // S-934, table procedure: was a View with `flexDirection: "row"`, which left the chip as wide as its word, at the left of the page.
  const tools = /function TodayTools\(\) \{\s*return \(\s*<View>\s*<CrisisChip \/>\s*<\/View>\s*\);\s*\}/.exec(today);
  assert.ok(tools, "TodayTools draws the chip alone");
  const chip = read("features/CrisisChip.tsx");
  for (const word of ["useLock", "lockedNow", "locked", "Private"]) {
    assert.equal(chip.includes(word), false, `CrisisChip.tsx does not mention ${word}`);
    assert.equal(tools[0].includes(word), false, `TodayTools does not mention ${word}`);
  }
  // Today reads the real lock state for the slot (a constant false would put the chip inside the private capture
  // section at the large text sizes while locked).
  assert.match(today, /const \{ fontScale \} = useWindowDimensions\(\);\s*const \{ locked \} = useLock\(\);/);
});

test("the crisis list and every protocol page draw the same whether Gas is locked or not", () => {
  for (const file of [
    "app/(tabs)/or/crisis/index.tsx",
    "app/(tabs)/or/crisis/[protocolId].tsx",
    "app/appstore/crisis/index.tsx",
    "app/appstore/crisis/[protocolId].tsx",
  ]) {
    const source = read(file);
    for (const word of ["useLock", "lockedNow", "<Private", "useScreenCover"])
      assert.equal(source.includes(word), false, `${file} does not mention ${word}`);
  }
});

test("the offline script checks the same 13 protocols, at the same addresses, as the list the app draws", () => {
  const script = readFileSync(join(root, "..", "scripts", "offline-crisis-check.js"), "utf8");
  const listed = [...script.matchAll(/^ {2}\["([^"]+)", "(\/[^"]+)"\],$/gm)].map((m) => [m[1], m[2]]);
  const drawn = [
    ...crisisEntries.map((e) => [e.title, `/or/crisis/${e.id}`]),
    ...v1OnlyCrisisEntries.map((e) => [e.title, `/appstore/crisis/${e.id}`]),
  ];
  assert.equal(drawn.length, 13);
  assert.deepEqual(listed, drawn);
});

test("tap 1: the chip opens the crisis list; the cover over a private screen offers the same list", () => {
  const chip = read("features/CrisisChip.tsx");
  assert.match(chip, /export const CRISIS_LIST = "\/\(tabs\)\/or\/crisis" as const;/);
  assert.match(chip, /onPress=\{\(\) => router\.push\(CRISIS_LIST\)\}/);
  // A cold start that lands on a private screen (a link to a case, the Log tab) asks for Face ID at once
  // (AppLockCover: "Ask at once when a locked private screen comes into view"). When that is cancelled or fails, the
  // cover stays and carries its own way to the crisis list: Cancel, then the same 2 taps.
  assert.match(
    read("features/AppLock.tsx"),
    /title="Crisis protocols"\s+onPress=\{\(\) => router\.navigate\("\/\(tabs\)\/or\/crisis"\)\}/,
  );
});

test("the launch itself never waits on the network: no update check holds it", () => {
  const app = JSON.parse(read("app.json")).expo;
  assert.equal(app.updates.fallbackToCacheTimeout, 0);
});
