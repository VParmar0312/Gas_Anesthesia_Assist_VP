/**
 * L-22 (P-07): only replies from Gas's own injected scripts, each once, reach the filing flow.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acceptMessage,
  expectReply,
  MAX_OUTSTANDING,
  newNonce,
  postsReply,
  stampScript,
} from "../content/acgme/messageGuard";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildShowScript,
  buildStructureScript,
  liveSite,
} from "../content/acgme/fillScript";
import {
  onTabMessage,
  startFlow,
  FlowContext,
} from "../content/acgme/filingFlow";
import {
  cleanPrivateFields,
  draftFromTemplate,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const N1 = "0123456789abcdef0123456789abcdef";
const N2 = "fedcba9876543210fedcba9876543210";

// Synthetic case, built the same way as tests/filing-flow.test.ts; no patient data.
const t = starterTemplates.find((x) => x.id === "labor-epidural")!;
const c = cleanPrivateFields(
  draftFromTemplate(
    t,
    {
      today: "2027-03-04",
      yearInProgram: 2,
      site: "Main OR",
      attending: "Attending A",
    },
    () => 0.3,
  ),
  ["Attending A"],
).case;

test("L-22: every script that replies is stamped; the Show me script posts nothing and is left alone", () => {
  const scripts = [
    buildStructureScript(fieldMap, liveSite),
    buildFillScript(fieldMap, intendedValues(c), liveSite),
    buildListReadScript(fieldMap, liveSite),
  ];
  for (const s of scripts) {
    assert.ok(postsReply(s));
    const stamped = stampScript(s, N1);
    assert.ok(stamped.includes(`gasNonce: "${N1}"`));
    assert.ok(
      !stamped.includes("var s = JSON.stringify(m);"),
      "no unstamped post left",
    );
  }
  const show = buildShowScript("ASA", liveSite);
  assert.equal(postsReply(show), false);
  assert.throws(() => stampScript(show, N1));
  assert.throws(() => stampScript(scripts[0], "not-a-nonce"));
});

test("L-22: a reply with an outstanding nonce is accepted once, without the nonce; a replay is dropped", () => {
  const waiting = expectReply([], N1);
  const msg = JSON.stringify({
    type: "submitClicked",
    mapVersion: 1,
    gasNonce: N1,
  });
  const first = acceptMessage(waiting, msg);
  assert.equal(
    first.data,
    JSON.stringify({ type: "submitClicked", mapVersion: 1 }),
  );
  assert.deepEqual(first.outstanding, []);
  const again = acceptMessage(first.outstanding, msg);
  assert.equal(again.data, null, "replayed reply");
});

test("L-22: forged messages (no nonce, wrong nonce, not JSON, not an object) are dropped and use up nothing", () => {
  const waiting = expectReply([], N1);
  for (const forged of [
    JSON.stringify({ type: "submitClicked", mapVersion: 1 }),
    JSON.stringify({ type: "submitClicked", mapVersion: 1, gasNonce: N2 }),
    JSON.stringify({ type: "submitClicked", mapVersion: 1, gasNonce: 7 }),
    "not json",
    JSON.stringify([N1]),
    "null",
  ]) {
    const r = acceptMessage(waiting, forged);
    assert.equal(r.data, null, forged);
    assert.deepEqual(r.outstanding, [N1]);
  }
});

test("L-22: a forged submitClicked never reaches the flow, so no submitted event is recorded", () => {
  // The screen's path: acceptMessage, then onTabMessage only when data is not null.
  const forged = JSON.stringify({ type: "submitClicked", mapVersion: 1 });
  const r = acceptMessage(expectReply([], N1), forged);
  assert.equal(r.data, null);
  // D-31e also refuses a premature acknowledgement even without the nonce check.
  const ctx: FlowContext = {
    map: fieldMap,
    c,
    intended: intendedValues(c),
    learned: {},
    now: new Date("2027-03-04T21:00:00Z"),
  };
  const early = onTabMessage(ctx, startFlow(), forged);
  assert.equal(early.flow.step, "open");
  assert.deepEqual(early.effects, []);

  // Exercise the nonce guard where it matters. A ready match card would
  // accept this exact payload if the screen bypassed acceptMessage.
  const ready = onTabMessage(
    ctx,
    { step: "checking" },
    JSON.stringify({
      type: "filled",
      mapVersion: fieldMap.version,
      readBack: Object.fromEntries(ctx.intended.map((v) => [v.id, v.value])),
      notFound: [],
      notOffered: {},
    }),
  ).flow;
  assert.ok(ready.card?.ready, ready.card?.summary ?? "Missing match card");
  const guarded = r.data
    ? onTabMessage(ctx, ready, r.data)
    : { flow: ready, effects: [] };
  assert.equal(guarded.flow.step, "filled");
  assert.deepEqual(guarded.effects, []);
  const unguarded = onTabMessage(ctx, ready, forged);
  assert.equal(unguarded.flow.step, "submitted");
  assert.equal(unguarded.effects.length, 1);
});

test("L-22: only the newest four injections wait for a reply", () => {
  let w: string[] = [];
  const ns = Array.from({ length: MAX_OUTSTANDING + 1 }, (_, i) =>
    String(i).repeat(32).slice(0, 32),
  );
  for (const n of ns) w = expectReply(w, n);
  assert.equal(w.length, MAX_OUTSTANDING);
  assert.equal(
    acceptMessage(w, JSON.stringify({ gasNonce: ns[0] })).data,
    null,
    "oldest forgotten",
  );
  assert.notEqual(
    acceptMessage(w, JSON.stringify({ gasNonce: ns[ns.length - 1] })).data,
    null,
  );
});

test("L-22: nonces are 128-bit hex and differ; the Math.random fallback works without crypto", () => {
  const a = newNonce();
  const b = newNonce();
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, b);
  const g = globalThis as { crypto?: unknown };
  const saved = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", {
    value: undefined,
    configurable: true,
  });
  try {
    assert.equal(g.crypto, undefined);
    assert.match(newNonce(), /^[0-9a-f]{32}$/);
  } finally {
    if (saved) Object.defineProperty(globalThis, "crypto", saved);
  }
  assert.equal(
    newNonce((x) => x.fill(255)),
    "f".repeat(32),
  );
});
