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
