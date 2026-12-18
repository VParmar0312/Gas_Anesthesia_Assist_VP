/** B-14, L-20: app lock rules (content/appLock.ts). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  coverScreen,
  DEFAULT_LOCK,
  isLockSetting,
  isPrivateRoute,
  lockedOnReturn,
  needsCheck,
  type LockSetting,
} from "../content/appLock";

const MIN = 60_000;

test("on by default, five minutes (Capnolog parity)", () => {
  assert.deepEqual(DEFAULT_LOCK, { enabled: true, timeoutMinutes: 5 });
  assert.ok(isLockSetting(DEFAULT_LOCK));
  for (const bad of [
    null,
    [],
    {},
    { enabled: true },
    { enabled: "yes", timeoutMinutes: 5 },
    { enabled: true, timeoutMinutes: 60 },
  ])
    assert.ok(!isLockSetting(bad), JSON.stringify(bad));
});

test("a cold start locks; a return locks only after the timeout; a clock that went backwards locks", () => {
  const s = DEFAULT_LOCK;
  const now = 1_000_000_000;
  assert.equal(lockedOnReturn(s, true, null, now), true, "cold start");
  assert.equal(
    lockedOnReturn(s, true, now - 4 * MIN, now),
    false,
    "4 min away",
  );
  assert.equal(lockedOnReturn(s, true, now - 5 * MIN, now), true, "5 min away");
  assert.equal(
    lockedOnReturn(s, true, now + MIN, now),
    true,
    "clock went back",
  );
  assert.equal(
    lockedOnReturn({ ...s, timeoutMinutes: 1 }, true, now - 61_000, now),
    true,
  );
});

test("never locks when off, or when the phone has no Face ID, Touch ID or passcode (it could not unlock)", () => {
  const now = 1_000_000_000;
  assert.equal(
    lockedOnReturn({ ...DEFAULT_LOCK, enabled: false }, true, null, now),
    false,
  );
  assert.equal(lockedOnReturn(DEFAULT_LOCK, false, null, now), false);
});

test("weakening the lock needs Face ID or the passcode; strengthening it does not", () => {
  const on = (m: LockSetting["timeoutMinutes"]): LockSetting => ({
    enabled: true,
    timeoutMinutes: m,
  });
  const off: LockSetting = { enabled: false, timeoutMinutes: 5 };
  assert.equal(needsCheck(on(5), off), true, "turn off");
  assert.equal(needsCheck(on(5), on(15)), true, "longer");
  assert.equal(needsCheck(on(5), on(1)), false, "shorter");
  assert.equal(needsCheck(off, on(5)), false, "turn on");
  assert.equal(
    needsCheck(off, on(15)),
    false,
    "turn on with a long timeout (it was off)",
  );
});

test("the resident's own record is covered; crisis, tools, calculators and the library never are", () => {
  for (const s of [
    ["(tabs)", "log"],
    ["(tabs)", "log", "new-case"],
    ["case", "[id]"],
    ["case", "new"],
    ["file", "[id]"],
    ["weekly-review"],
    ["capture"],
    ["board"],
    ["pre-chart"],
    ["paste-plan"],
    ["case-plan"],
    ["account"],
    ["dev", "seed"],
  ])
    assert.equal(isPrivateRoute(s), true, s.join("/"));
  for (const s of [
    [],
    ["(tabs)", "or"],
    ["(tabs)", "or", "crisis", "[protocolId]"],
    ["(tabs)", "or", "tools"],
    ["appstore", "crisis", "[protocolId]"],
    ["appstore", "calculators"],
    ["appstore", "pediatric"],
    ["(tabs)", "library"],
    ["library", "[id]"],
    ["tool", "[id]"],
    ["(tabs)", "today"],
    ["(tabs)", "plan"],
  ])
    assert.equal(isPrivateRoute(s), false, s.join("/"));
});

test("every top-level route is classified on purpose (a new private screen must be added to the list)", () => {
  const app = join(__dirname, "..", "app");
  const tops = readdirSync(app)
    .map((n) => n.replace(/\.tsx$/, ""))
    .filter(
      (n) =>
        !n.startsWith("_") &&
        !n.startsWith("+") &&
        n !== "index" &&
        !/^\(.*\)$/.test(n),
    );
  const open = new Set([
    "about",
    "airway-assessment",
    "appstore",
    "catalogue", // Y-10: sample components only, no resident data
    "library",
    "my-checklists",
    "pediatric-setup",
    "preflight",
    "tool",
  ]);
  for (const t of tops)
    assert.ok(
      isPrivateRoute([t]) || open.has(t),
      `${t}: add it to PRIVATE in content/appLock.ts if it shows the resident's cases, or to the open list here`,
    );
  const tabs = readdirSync(join(app, "(tabs)"))
    .map((n) => n.replace(/\.tsx$/, ""))
    .filter((n) => !n.startsWith("_"));
  assert.deepEqual(
    tabs.filter((t) => isPrivateRoute(["(tabs)", t])),
    ["log"],
    "Today, Plan and OR hide only their personal cards",
  );
});

test("B-32a: cover every background snapshot but keep public tools open in front", () => {
  for (const top of ["library", "or", "plan", "today", "tool", "case", "log"]) {
    assert.ok(coverScreen([top], false, true));
    assert.ok(coverScreen([top], true, true));
    assert.equal(
      coverScreen([top], true, false),
      ["case", "log"].includes(top),
    );
    assert.equal(coverScreen([top], false, false), false);
  }
});

test("B-14b: only the lock-aware host can present a native modal", () => {
  const root = join(__dirname, "..");
  const hosts: string[] = [];
  function visit(folder: string) {
    for (const item of readdirSync(join(root, folder), {
      withFileTypes: true,
    })) {
      const file = join(folder, item.name);
      if (item.isDirectory()) visit(file);
      else if (
        file.endsWith(".tsx") &&
        /<Modal\b/.test(readFileSync(join(root, file), "utf8"))
      )
        hosts.push(file);
    }
  }
  for (const name of ["app", "features", "components"]) visit(name);
  assert.deepEqual(hosts, [join("features", "AppLock.tsx")]);
  const host = readFileSync(join(root, hosts[0]), "utf8");
  assert.match(
    host,
    /function GuardedModal[\s\S]*?useIsFocused\(\)[\s\S]*?useScreenCover\(\)[\s\S]*?if \(!focused \|\| covered\) return null;\s*return <Modal/,
  );
});
