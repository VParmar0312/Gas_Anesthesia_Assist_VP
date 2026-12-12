import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isGasCases,
  newCase,
  pendingBuilds,
  PENDING_MAX_ATTEMPTS,
  withPending,
  type GasCase,
} from "../content/caseWorkspace";
import { parseBoard, planFromLines } from "../content/acgme/board";
import type { BuildOutcome } from "../content/ai/caseBuildCall";

const t0 = new Date("2026-12-11T12:00:00Z");
const later = (h: number) => new Date(t0.getTime() + h * 3_600_000);
const plan = {
  clean: "62 yo M for lap chole. Plan GETA.",
  staff: ["Attending A"],
};
const offline: BuildOutcome = { kind: "rules", reason: "offline" };
const base = (): GasCase => {
  const [p] = planFromLines(parseBoard("0730 Lap chole GA", []), "2026-12-12", {
    yearInProgram: 1,
    site: "Main OR",
  });
  return newCase("case-1", p.draft, "plan", "x", t0);
};

test("E-25: no connection keeps the request on the case with one note; each retry counts without another note", () => {
  const a = withPending(base(), offline, "plan", plan, t0);
  assert.deepEqual(a.buildPending, {
    input: "plan",
    text: plan.clean,
    staff: plan.staff,
    attempts: 1,
    since: t0.toISOString(),
  });
  assert.match(a.history.at(-1)!.added, /^No connection: Gas will ask/);
  assert.ok(isGasCases([a]));
  const b = withPending(
    a,
    { kind: "rules", reason: "server" },
    "plan",
    plan,
    later(1),
  );
  assert.equal(b.buildPending?.attempts, 2);
  assert.equal(
    b.buildPending?.since,
    t0.toISOString(),
    "the first failure dates the wait",
  );
  assert.equal(b.history.length, a.history.length);
  assert.deepEqual(
    pendingBuilds([base(), b]).map((c) => c.id),
    ["case-1"],
  );
});

test("E-25: any other outcome ends the wait; too many tries or too old gives up with a note", () => {
  const a = withPending(base(), offline, "plan", plan, t0);
  for (const o of [
    { kind: "rules", reason: "signed-out" },
    { kind: "rules", reason: "budget" },
    { kind: "rules", reason: "refused" },
  ] as BuildOutcome[])
    assert.equal(
      withPending(a, o, "plan", plan, later(1)).buildPending,
      undefined,
    );
  let c = a;
  for (let i = 2; i <= PENDING_MAX_ATTEMPTS; i++)
    c = withPending(c, offline, "plan", plan, later(i));
  assert.equal(c.buildPending, undefined);
  assert.match(c.history.at(-1)!.added, /could not be fetched after 5 tries/);
  const old = withPending(a, offline, "plan", plan, later(24 * 8));
  assert.equal(old.buildPending, undefined);
  assert.ok(
    !isGasCases([
      { ...a, buildPending: { ...a.buildPending!, attempts: "1" } },
    ]),
  );
});

import { addPlanText, applyPlanForm } from "../content/caseWorkspace";
import { Store } from "../services/store";
import { BuildQueue, retirePending } from "../services/buildQueue";

const saved = () => withPending(base(), offline, "plan", plan, t0);
async function harness(c: GasCase = saved()) {
  const store = new Store<GasCase[]>(
    {
      async getItem() {
        return null;
      },
      async setItem() {},
    },
    "synthetic",
    [c],
    isGasCases,
  );
  await store.load();
  const queue = new BuildQueue(store, () => +later(2));
  const read = () => store.snapshot().data[0];
  const state = { user: "a", allowed: true, calls: 0 };
  const start = (sent: () => Promise<void>, clean = plan.clean) =>
    queue.run(
      c.id,
      read()?.buildPending,
      async () => state.user,
      () => state.allowed,
      async () => {
        state.calls++;
        await sent();
        return offline;
      },
      (item, result) =>
        withPending(item, result, "plan", { ...plan, clean }, later(2)),
    );
  return { store, queue, state, read, start };
}

test("E-25a: expired, invalid, exhausted and completed work is retired before dispatch", async () => {
  for (const patch of [
    { since: "?" },
    { since: later(-24 * 8).toISOString() },
    { attempts: 5 },
    { attempts: -1 },
  ]) {
    const c = saved();
    const h = await harness({
      ...c,
      buildPending: { ...c.buildPending!, ...patch },
    });
    await h.start(async () => {});
    assert.equal(h.state.calls, 0);
    await retirePending(h.store, +later(2));
    assert.deepEqual(h.read().history.slice(0, -1), c.history);
    assert.match(
      h.read().history.at(-1)!.added,
      /request for suggestions has closed/,
    );
    assert.equal(h.read().buildPending, undefined);
  }
  for (const patch of [
    { loggedAt: t0.toISOString() },
    { filedAt: t0.toISOString() },
  ]) {
    const h = await harness({ ...saved(), ...patch });
    await h.start(async () => {});
    assert.equal(h.state.calls, 0);
  }
});

test("E-25a: one retry per case, a new paste wins even if the older request returns last", async () => {
  const h = await harness();
  let finish!: () => void;
  const waiting = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const first = h.start(() => waiting);
  await h.start(async () => {});
  assert.equal(h.state.calls, 1);
  await h.store.update(([c]) => [
    addPlanText(c, "new plan", "plan", later(1)).case,
  ]);
  assert.equal(h.read().buildPending, undefined);
  await h.start(async () => {}, "new plan");
  finish();
  await first;
  assert.equal(h.state.calls, 2);
  assert.equal(h.read().buildPending?.text, "new plan");
  assert.equal(h.read().buildPending?.attempts, 1);
  assert.equal(h.queue.busy(h.read().id), false);
});

test("E-25a: permission, session, deletion and case identity are checked across awaits", async () => {
  const before = await harness();
  const work = before.start(async () => {});
  before.state.allowed = false;
  await work;
  assert.equal(before.state.calls, 0);
  for (const change of [
    "consent",
    "user",
    "delete",
    "replace",
    "logged",
    "form",
  ]) {
    const h = await harness();
    await h.start(async () => {
      if (change === "consent") h.state.allowed = false;
      if (change === "user") h.state.user = "b";
      if (change === "delete") await h.store.update(() => []);
      if (change === "replace")
        await h.store.update(([c]) => [
          { ...c, createdAt: later(1).toISOString() },
        ]);
      if (change === "logged")
        await h.store.update(([c]) => [
          { ...c, loggedAt: later(1).toISOString() },
        ]);
      if (change === "form")
        await h.store.update(([c]) => [
          applyPlanForm(
            c,
            {
              chips: {},
              notes: { intro: "new plan" },
              updatedAt: t0.toISOString(),
            },
            later(1),
          ).case,
        ]);
    });
    assert.equal(h.state.calls, 1);
    assert.equal(
      h.read()?.buildPending?.attempts,
      change === "form" || change === "delete" ? undefined : 1,
      change,
    );
  }
});

test("E-25a: unrelated edits survive a successful retry and exceptions release the slot", async () => {
  const h = await harness();
  await assert.rejects(
    h.start(async () => {
      throw Error("interrupted");
    }),
  );
  await h.start(async () => {
    await h.store.update(([c]) => [{ ...c, notes: "local note" }]);
  });
  assert.equal(h.read().notes, "local note");
  assert.equal(h.read().buildPending?.attempts, 2);
});
