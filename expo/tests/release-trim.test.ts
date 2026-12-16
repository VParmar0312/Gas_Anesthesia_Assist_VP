// L-07a: store builds carry neither the dev launcher's local-network keys nor the unused push entitlement.
import { test } from "node:test";
import assert from "node:assert/strict";
import { trimEntitlements, trimInfoPlist } from "../app.config";

const plist = {
  CFBundleName: "Gas",
  NSFaceIDUsageDescription: "Gas uses Face ID to unlock your case log and the ACGME tab.",
  NSLocalNetworkUsageDescription: "Expo Dev Launcher uses the local network …",
  NSBonjourServices: ["_expo._tcp"],
};

test("L-07a: TestFlight and App Store builds lose the local-network keys; development builds keep them", () => {
  for (const variant of [undefined, "", "production"]) {
    const out = trimInfoPlist(plist, variant);
    assert.equal("NSLocalNetworkUsageDescription" in out, false, String(variant));
    assert.equal("NSBonjourServices" in out, false, String(variant));
    assert.equal(out.NSFaceIDUsageDescription, plist.NSFaceIDUsageDescription, "Face ID stays");
    assert.equal(out.CFBundleName, "Gas");
  }
  assert.deepEqual(trimInfoPlist(plist, "development"), plist);
  assert.ok("NSLocalNetworkUsageDescription" in plist, "the input is not changed");
});

test("L-07a: no build carries the push entitlement (Gas schedules local notifications only)", () => {
  const ent = { "aps-environment": "development", "keychain-access-groups": ["x"] };
  assert.deepEqual(trimEntitlements(ent), { "keychain-access-groups": ["x"] });
  assert.deepEqual(trimEntitlements({}), {});
});
