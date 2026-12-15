/** E-05: consent per AI feature (App Store 5.1.2(i)); nothing can be sent without it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AI_FEATURES,
  AiFeature,
  askableFeatures,
  canSend,
  grant,
  isAiConsents,
  providerVerified,
  withdraw,
} from "../content/aiConsent";

const live = (f: AiFeature): AiFeature => ({ ...f, live: true });

test("D-57: the case builder ships live (plan, dictation) with verified provider facts, and still sends only with consent", () => {
  assert.deepEqual(
    AI_FEATURES.filter((f) => f.live).map((f) => f.id),
    ["plan", "dictation"],
    "attending updates and literature are not built yet, so they are not live",
  );
  assert.equal(providerVerified(), true);
  assert.deepEqual(
    askableFeatures().map((f) => f.id),
    ["plan", "dictation"],
  );
  for (const f of AI_FEATURES) assert.equal(canSend(f.id, []), false, f.id);
  const all = AI_FEATURES.map((f) => ({
    feature: f.id,
    version: f.version,
    grantedAt: "2026-12-09T00:00:00Z",
  }));
  assert.equal(canSend("plan", all), true);
  assert.equal(canSend("dictation", all), true);
  assert.equal(canSend("attending", all), false);
  assert.equal(canSend("literature", all), false);
  // Consent given to the first wording (before zero data retention was added) no longer counts.
  assert.equal(
    canSend("plan", [{ feature: "plan", version: 1, grantedAt: "2026-12-05T00:00:00Z" }]),
    false,
  );
});

test("a live feature sends only with explicit consent to its current disclosure version, and stops when withdrawn", () => {
  const features = AI_FEATURES.map(live);
  const plan = features.find((f) => f.id === "plan")!;
  assert.equal(canSend("plan", [], features, true), false, "off by default");
  let c = grant([], plan, new Date("2026-12-05T10:00:00Z"));
  assert.equal(canSend("plan", c, features, true), true);
  assert.equal(
    canSend("dictation", c, features, true),
    false,
    "consent is per feature",
  );
  assert.equal(
    canSend("plan", c, features, false),
    false,
    "unverified provider facts block sending",
  );
  const reworded = features.map((f) =>
    f.id === "plan" ? { ...f, version: f.version + 1 } : f,
  );
  assert.equal(
    canSend("plan", c, reworded, true),
    false,
    "a new disclosure version asks again",
  );
  c = withdraw(c, "plan");
  assert.equal(canSend("plan", c, features, true), false);
});

test("every disclosure says what is sent, where and what is kept, and names its ledger rows", () => {
  for (const f of AI_FEATURES) {
    for (const k of ["sends", "to", "kept"] as const)
      assert.ok(f[k].length > 30, `${f.id}.${k}`);
    assert.ok(f.rows.length > 0);
  }
  assert.match(
    AI_FEATURES.find((f) => f.id === "plan")!.sends,
    /review screen/,
  );
  assert.match(
    AI_FEATURES.find((f) => f.id === "literature")!.sends,
    /never the plan text/,
  );
});

test("C-28: the disclosure names the processor and says the usage record is kept under the resident's account", () => {
  for (const f of AI_FEATURES.filter((x) => x.id !== "literature")) {
    assert.match(f.to, /Anthropic/, f.id);
    assert.match(f.to, /under your account/, f.id);
    // D-70: the C-28 wording is a clarification without a re-ask, so the version stays 2.
    assert.equal(f.version, 2, `${f.id}: D-70 keeps consent version 2`);
  }
  // Consent given before the clarification still counts (D-70); consent to version 1 still does not.
  assert.equal(
    canSend("plan", [{ feature: "plan", version: 2, grantedAt: "2026-12-09T00:00:00Z" }]),
    true,
  );
  assert.equal(
    canSend("plan", [{ feature: "plan", version: 1, grantedAt: "2026-12-05T00:00:00Z" }]),
    false,
  );
});

test("stored consents are validated", () => {
  assert.ok(isAiConsents([{ feature: "plan", version: 1, grantedAt: "x" }]));
  assert.ok(!isAiConsents([{ feature: "chat", version: 1, grantedAt: "x" }]));
  assert.ok(!isAiConsents({}));
});
