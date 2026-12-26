/**
 * E-33e: the app's call to the case builder, from the reviewed plan to suggestions on the case, and every way it falls
 * back to the rules (synthetic plans, fake servers; nothing reaches a network).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { parsePlanText } from "../content/acgme/parsePlan";
import { planFromLines, parseBoard } from "../content/acgme/board";
import {
  type Invoke,
  outcomeNote,
  runCaseBuild,
  mentionedStaff,
} from "../content/ai/caseBuildCall";
import type { MergedBuild } from "../content/ai/caseBuild";
import { checklistFor } from "../content/caseChecklists";
import {
  answerAsk,
  fromPlanned,
  isGasCases,
  withBuild,
} from "../content/caseWorkspace";
import {
  chunkedStore,
  functionInvoker,
  KeyValue,
  makeClient,
} from "../services/supabaseCore";

const now = new Date("2026-12-09T18:00:00Z");
const staff = ["Patel"];
const text =
  "62 yo M, 90 kg, lap chole, ASA 3, GETA, BIS. Dr. Patel likes dexamethasone after induction";
const parsed = parsePlanText(text, staff);
const plan = { clean: parsed.clean, staff, parsed };

const modelText = JSON.stringify({
  fields: [
    { field: "monitoring", value: "BIS", evidence: "BIS" },
    // Not in the plan's words: dropped by validation.
    { field: "vascularAccess", value: "arterial line", evidence: "a-line" },
  ],
  setups: [],
  prepare: [
    {
      item: "Dexamethasone after induction",
      phase: "Induction",
      evidence: "dexamethasone after induction",
    },
  ],
  calculators: [{ toolId: "body", why: "Weight given", inputs: [] }],
  attendingPrefs: [],
  questions: [],
});

const answering =
  (status: number, body: unknown, seen: unknown[] = []): Invoke =>
  async (b) => {
    seen.push(b);
    return { status, body };
  };

test("E-33e: a good answer is validated and merged with the rules; only the reviewed text is sent", async () => {
  const seen: Record<string, unknown>[] = [];
  const o = await runCaseBuild(
    answering(
      200,
      {
        stop_reason: "end_turn",
        text: modelText,
        meter: { level: "normal", remainingUsd: 14.99 },
      },
      seen,
    ),
    plan,
  );
  assert.equal(o.kind, "built");
  if (o.kind !== "built") return;
  assert.deepEqual(o.merged.fields.monitoring?.value, ["BIS"]);
  assert.equal(o.merged.fields.vascularAccess, undefined);
  assert.ok(o.dropped.some((d) => d.reason === "evidence not in the plan"));
  // The rules' own readings stand (ASA 3 from the plan's words).
  assert.equal(o.merged.fields.asa?.value, "3");
  assert.equal(o.merged.fields.asa?.from, "rules");
  assert.deepEqual(o.meter, { level: "normal", remainingUsd: 14.99 });
  assert.equal(seen.length, 1);
  assert.deepEqual(Object.keys(seen[0]).sort(), [
    "candidates",
    "clean",
    "staff",
  ]);
  assert.equal(seen[0].clean, parsed.clean);
});

test("E-33e: every failure ends on the rules, with a reason", async () => {
  const cases: [Invoke, string, string | undefined][] = [
    [
      async () => {
        throw new Error("offline");
      },
      "offline",
      undefined,
    ],
    [answering(0, null), "offline", undefined],
    [answering(401, { error: "sign in required" }), "signed-out", undefined],
    [
      answering(429, {
        error: "monthly AI budget reached",
        resumes: "2027-01-01",
      }),
      "budget",
      "2027-01-01",
    ],
    [answering(429, { resumes: "soon" }), "budget", undefined],
    [
      answering(429, {
        error: "daily AI limit reached",
        scope: "day",
        resumes: "2026-12-12",
      }),
      "day-limit",
      "2026-12-12",
    ],
    [
      answering(429, {
        error: "daily request limit reached",
        scope: "requests",
        resumes: "2026-12-16",
      }),
      "request-limit",
      "2026-12-16",
    ],
    [answering(422, { error: "identifiers found" }), "refused", undefined],
    [answering(400, { error: "bad staff list" }), "refused", undefined],
    [answering(503, { error: "meter unavailable" }), "server", undefined],
    [answering(502, null), "server", undefined],
    [
      answering(200, { stop_reason: "max_tokens", text: "{" }),
      "unreadable",
      undefined,
    ],
    [
      answering(200, { stop_reason: "refusal", text: "" }),
      "unreadable",
      undefined,
    ],
    [
      answering(200, { stop_reason: "end_turn", text: "not json" }),
      "unreadable",
      undefined,
    ],
  ];
  for (const [invoke, reason, resumes] of cases) {
    const o = await runCaseBuild(invoke, plan);
    assert.equal(o.kind, "rules", reason);
    if (o.kind === "rules") {
      assert.equal(o.reason, reason);
      assert.equal(o.resumes, resumes);
    }
  }
});

test("E-33e: the notes say why there are no suggestions, without naming a model", () => {
  const budget = outcomeNote({
    kind: "rules",
    reason: "budget",
    resumes: "2027-01-01",
  });
  // C1.3 (S-135), table procedure: was /resume 1 January/. The day is written by the one formatter (utils/dayTitle.ts),
  // as every other date in the app: "1 Jan", and the whole sentence is pinned.
  assert.equal(budget, "Suggestions paused for this month; they resume 1 Jan. Everything on the phone still works.");
  assert.match(
    outcomeNote({ kind: "rules", reason: "signed-out" }) ?? "",
    /Sign in again/,
  );
  assert.equal(outcomeNote({ kind: "rules", reason: "offline" }), null);
  assert.equal(outcomeNote({ kind: "rules", reason: "server" }), null);
  // L-25: the all-accounts day ceiling must not read as the resident's own monthly budget.
  const day = outcomeNote({ kind: "rules", reason: "day-limit" }) ?? "";
  assert.match(day, /rest of today/);
  assert.doesNotMatch(day, /month/);
  // C-14: the resident's own cap on calls per day reads as a pause until tomorrow, not as a budget or a fault.
  assert.equal(
    outcomeNote({
      kind: "rules",
      reason: "request-limit",
      resumes: "2026-12-16",
    }),
    "Suggestions paused until tomorrow; everything on the phone still works.",
  );
  for (const r of [
    "budget",
    "day-limit",
    "request-limit",
    "signed-out",
    "refused",
  ] as const)
    assert.doesNotMatch(
      outcomeNote({ kind: "rules", reason: r }) ?? "",
      /claude|haiku|sonnet|anthropic|model/i,
    );
});

const [planned] = planFromLines(
  parseBoard("0730 Lap chole 45 yo F GA", []),
  "2026-12-10",
  { yearInProgram: 1, site: "Main OR" },
);
const merged = (over: Partial<MergedBuild> = {}): MergedBuild => ({
  fields: {
    monitoring: { value: ["BIS"], evidence: "BIS", from: "suggested" },
  },
  setupIds: [],
  suggestedSetupIds: [],
  prepare: [
    {
      item: "Dexamethasone after induction",
      phase: "Induction",
      evidence: "x",
    },
  ],
  calculators: [{ toolId: "body", why: "Weight given", inputs: [] }],
  attendingPrefs: [],
  questions: [
    {
      field: "category",
      question: "Which ACGME category?",
      options: ["Major vessel, open", "Intrathoracic, non-cardiac"],
    },
    // Not a single-value field the case page can set in one tap: left to the owed-field choices (W-18).
    {
      field: "anesthesia",
      question: "Which anesthesia type?",
      options: ["General", "Spinal"],
    },
  ],
  conflicts: [],
  ...over,
});

test("E-33e: a build adds suggested items, calculators and one-tap questions to the case", () => {
  const base = fromPlanned(planned, now);
  const c = withBuild(
    base,
    { kind: "built", merged: merged(), dropped: [] },
    "plan",
    now,
    checklistFor,
    (id) => id,
  );
  assert.ok(
    c.checklist.some((i) => i.suggested && /Dexamethasone/.test(i.text)),
  );
  assert.deepEqual(c.suggestedTools, [{ toolId: "body", why: "Weight given" }]);
  // The board's own ASA question (D-33a) stays open beside the build's category question.
  assert.deepEqual(
    c.asks?.map((a) => a.field),
    ["asa", "category"],
  );
  assert.ok(isGasCases([c]));
  // A second build adds no duplicate calculator.
  const again = withBuild(
    c,
    { kind: "built", merged: merged(), dropped: [] },
    "plan",
    now,
    checklistFor,
    (id) => id,
  );
  assert.equal(again.suggestedTools?.length, 1);
});

test("E-33e: a fallback leaves the case as the rules made it, with at most one line of why", () => {
  const base = fromPlanned(planned, now);
  assert.equal(
    withBuild(
      base,
      { kind: "rules", reason: "offline" },
      "plan",
      now,
      checklistFor,
      (id) => id,
    ),
    base,
  );
  const paused = withBuild(
    base,
    { kind: "rules", reason: "budget", resumes: "2027-01-01" },
    "plan",
    now,
    checklistFor,
    (id) => id,
  );
  assert.equal(paused.history.length, base.history.length + 1);
  assert.deepEqual(paused.checklist, base.checklist);
  assert.deepEqual(paused.draft, base.draft);
});

test("E-33e: an answer must be one of the options and a value the ACGME form takes", () => {
  const base = withBuild(
    fromPlanned(planned, now),
    { kind: "built", merged: merged(), dropped: [] },
    "plan",
    now,
    checklistFor,
    (id) => id,
  );
  assert.equal(
    answerAsk(base, "category", "Cardiac with CPB", now),
    base,
    "not offered",
  );
  assert.equal(answerAsk(base, "attending", "Lee", now), base, "no such ask");
  const done = answerAsk(base, "category", "Major vessel, open", now);
  assert.equal(
    (done.draft as { category?: string }).category,
    "Major vessel, open",
  );
  // Only the board's ASA question (D-33a) is left; answering it closes the last one.
  assert.deepEqual(
    done.asks?.map((a) => a.field),
    ["asa"],
  );
  assert.equal(answerAsk(done, "asa", "7", now), done, "not an ASA class");
  assert.equal(answerAsk(done, "asa", "3", now).asks, undefined);
  assert.ok(isGasCases([done]));
  // An offered option that is not a real category is still refused.
  const odd = {
    ...base,
    asks: [
      { field: "category" as const, question: "?", options: ["Brain surgery"] },
    ],
  };
  assert.equal(answerAsk(odd, "category", "Brain surgery", now), odd);
  // Bad shapes do not pass the store's check.
  assert.equal(
    isGasCases([
      { ...base, asks: [{ field: "procedure", question: "?", options: [] }] },
    ]),
    false,
  );
  assert.equal(
    isGasCases([{ ...base, suggestedTools: [{ toolId: 3 }] }]),
    false,
  );
});

test("E-33e: the function call carries the resident's session, and reads refusals and outages", async () => {
  const m = new Map<string, string>();
  const kv: KeyValue = {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  const calls: { url: string; auth: string | null }[] = [];
  let mode: "ok" | "budget" | "down" = "ok";
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const auth = new Headers(init?.headers).get("authorization");
    calls.push({ url, auth });
    const json = (b: unknown, status = 200) =>
      new Response(JSON.stringify(b), {
        status,
        headers: { "content-type": "application/json" },
      });
    if (url.includes("/auth/v1/verify"))
      return json({
        access_token: "resident.access.token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "refresh-synthetic",
        user: {
          id: "11111111-2222-4333-8444-555555555555",
          aud: "authenticated",
          role: "authenticated",
          app_metadata: {},
          user_metadata: {},
          created_at: now.toISOString(),
        },
      });
    if (url.includes("/functions/v1/case-build")) {
      if (mode === "down") throw new TypeError("network");
      if (mode === "budget")
        return json(
          { error: "monthly AI budget reached", resumes: "2027-01-01" },
          429,
        );
      return json({ stop_reason: "end_turn", text: modelText });
    }
    return json({ message: "unexpected" }, 500);
  }) as typeof fetch;
  const client = makeClient(
    {
      url: "https://example-ref.supabase.co",
      publishableKey: "sb_publishable_test",
    },
    chunkedStore(kv),
    fetchImpl,
  );
  const invoke = functionInvoker(client, "case-build");

  // Signed out: nothing is sent.
  assert.deepEqual(await invoke({ clean: "x" }), { status: 401, body: null });
  assert.equal(calls.length, 0);

  await client.auth.verifyOtp({
    email: "resident@example.com",
    token: "123456",
    type: "email",
  });
  const ok = await runCaseBuild(invoke, plan);
  assert.equal(ok.kind, "built");
  const fn = calls.find((c) => c.url.includes("/functions/v1/case-build"))!;
  assert.equal(fn.auth, "Bearer resident.access.token");

  mode = "budget";
  const paused = await runCaseBuild(invoke, plan);
  assert.deepEqual(paused, {
    kind: "rules",
    reason: "budget",
    resumes: "2027-01-01",
  });
  mode = "down";
  assert.deepEqual(await runCaseBuild(invoke, plan), {
    kind: "rules",
    reason: "offline",
  });
});

test("E-33j: a long local roster sends only staff named in the reviewed text", async () => {
  const roster = [
    ...Array.from({ length: 82 }, (_, i) => "Synthetic" + i),
    "Pat",
    " Patel ",
    "PATEL",
    "",
    ".*",
  ];
  const seen: unknown[] = [];
  await runCaseBuild(
    async (body) => {
      seen.push(body.staff);
      return { status: 0, body: null };
    },
    { ...plan, staff: roster },
  );
  assert.deepEqual(seen, [["Patel"]]);
  assert.deepEqual(
    mentionedStaff("Dr. O’Test and Dr. Lee-Jones", [
      "Test",
      "Lee",
      "O’Test",
      "Jones",
    ]),
    ["O’Test"],
  );
  const names = roster.slice(0, 82);
  assert.deepEqual(mentionedStaff(names.join(", "), names), names.slice(0, 40));
  assert.deepEqual(mentionedStaff("x".repeat(61), ["x".repeat(61)]), []);
});

test("E-23: save only reported version IDs and device time, keep earlier passes and read older cases", async () => {
  const base = fromPlanned(planned, now);
  const call = (model: string, version: string) =>
    runCaseBuild(
      answering(200, {
        stop_reason: "end_turn",
        text: modelText,
        model,
        version,
        extra: "never saved",
      }),
      plan,
    );
  const result = await call("claude-haiku-5-5", "case-build-2026-12-09b");
  assert.equal(result.kind, "built");
  const first = withBuild(base, result, "plan", now, checklistFor, (id) => id);
  assert.deepEqual(first.builds, [
    {
      at: now.toISOString(),
      model: "claude-haiku-5-5",
      prompt: "case-build-2026-12-09b",
      rules: "rules-2026-12-24a",
    },
  ]);
  const bad = await call("not a model", "case-build-2026-12-09b extra text");
  const second = withBuild(first, bad, "plan", now, checklistFor, (id) => id);
  assert.deepEqual(second.builds?.[0], {
    at: now.toISOString(),
    rules: "rules-2026-12-24a",
  });
  assert.deepEqual(second.builds?.[1], first.builds?.[0]);
  assert.ok(isGasCases([base, first, second]));
  assert.equal(isGasCases([{ ...base, builds: [null] }]), false);
  assert.equal(
    isGasCases([{ ...base, builds: [{ ...first.builds![0], at: "?" }] }]),
    false,
  );
});
