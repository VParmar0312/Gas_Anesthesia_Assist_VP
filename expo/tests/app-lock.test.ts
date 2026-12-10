/**
 * B-14, L-20 (THREAT-MODEL T6): the app lock rule in content/appLock.ts. Times are in ms from an arbitrary origin.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_LOCK,
  filingNeedsAuth,
  lockSetting,
  shouldLock,
  weakens,
} from "../content/appLock";

const MIN = 60_000;
const T = 1_000_000_000;

test("on by default with a 5-minute wait; unknown saved values fall back to the default", () => {
  assert.deepEqual(lockSetting({}), { on: true, after: "5 min" });
  assert.deepEqual(DEFAULT_LOCK, { on: true, after: "5 min" });
  assert.deepEqual(lockSetting({ appLock: "off", lockAfter: "1 min" }), { on: false, after: "1 min" });
  assert.deepEqual(lockSetting({ lockAfter: "3 hours" }), { on: true, after: "5 min" });
});

test("Gas opens locked, and locks again only after the chosen time in the background", () => {
  const s = DEFAULT_LOCK;
  assert.equal(shouldLock({ setting: s, deviceCanLock: true, coldStart: true, now: T }), true);
  assert.equal(shouldLock({ setting: s, deviceCanLock: true, coldStart: false, now: T }), false);
  assert.equal(shouldLock({ setting: s, deviceCanLock: true, coldStart: false, hiddenAt: T, now: T + 5 * MIN - 1 }), false);
  assert.equal(shouldLock({ setting: s, deviceCanLock: true, coldStart: false, hiddenAt: T, now: T + 5 * MIN }), true);
  const now = { ...s, after: "immediately" as const };
  assert.equal(shouldLock({ setting: now, deviceCanLock: true, coldStart: false, hiddenAt: T, now: T }), true);
});

test("no lock when it is off or the phone has no passcode to ask for", () => {
  const off = { on: false, after: "5 min" as const };
  assert.equal(shouldLock({ setting: off, deviceCanLock: true, coldStart: true, now: T }), false);
  assert.equal(shouldLock({ setting: DEFAULT_LOCK, deviceCanLock: false, coldStart: true, now: T }), false);
});

test("turning the lock off or waiting longer weakens it; tightening does not", () => {
  const five = DEFAULT_LOCK;
  assert.equal(weakens(five, { on: false, after: "5 min" }), true);
  assert.equal(weakens(five, { on: true, after: "15 min" }), true);
  assert.equal(weakens(five, { on: true, after: "1 min" }), false);
  assert.equal(weakens(five, { on: true, after: "immediately" }), false);
  assert.equal(weakens({ on: false, after: "5 min" }, five), false);
  assert.equal(weakens({ on: false, after: "1 min" }, { on: true, after: "15 min" }), false);
});

test("L-20: with the lock off, filing asks unless the resident authenticated in the last 5 minutes", () => {
  const off = { on: false, after: "5 min" as const };
  assert.equal(filingNeedsAuth({ setting: off, deviceCanLock: true, now: T }), true);
  assert.equal(filingNeedsAuth({ setting: off, deviceCanLock: true, lastAuthAt: T, now: T + 5 * MIN - 1 }), false);
  assert.equal(filingNeedsAuth({ setting: off, deviceCanLock: true, lastAuthAt: T, now: T + 5 * MIN }), true);
  // With the lock on, the lock covers filing; with no passcode there is nothing to ask.
  assert.equal(filingNeedsAuth({ setting: DEFAULT_LOCK, deviceCanLock: true, now: T }), false);
  assert.equal(filingNeedsAuth({ setting: off, deviceCanLock: false, now: T }), false);
});

test("the iOS build carries the Face ID usage text (iOS ends an app that asks for Face ID without it)", () => {
  const app = JSON.parse(readFileSync(join(__dirname, "..", "app.json"), "utf8")).expo;
  const plugin = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-local-authentication");
  assert.ok(plugin, "expo-local-authentication plugin");
  assert.match(plugin[1].faceIDPermission, /Face ID/);
});
