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

test("in this build nothing can be sent: no feature is live and the provider facts are unverified", () => {
  assert.ok(AI_FEATURES.every((f) => !f.live));
  assert.equal(providerVerified(), false);
  assert.deepEqual(askableFeatures(), []);
  const all = AI_FEATURES.map((f) => ({
    feature: f.id,
    version: f.version,
    grantedAt: "2026-12-05T00:00:00Z",
  }));
  for (const f of AI_FEATURES) assert.equal(canSend(f.id, all), false, f.id);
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
    f.id === "plan" ? { ...f, version: 2 } : f,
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

test("stored consents are validated", () => {
  assert.ok(isAiConsents([{ feature: "plan", version: 1, grantedAt: "x" }]));
  assert.ok(!isAiConsents([{ feature: "chat", version: 1, grantedAt: "x" }]));
  assert.ok(!isAiConsents({}));
});
