/** D-31d/e. Exercise the real transition functions with a synthetic form. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  type Flow,
  onTabMessage,
  startFlow,
} from "../content/acgme/filingFlow";
import {
  fingerprint,
  isFilingStates,
  nextFiling,
} from "../content/acgme/filingStatus";

const c: AcgmeCase = {
  caseId: "G-7K3Q9",
  date: "2027-03-04",
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  kind: "procedure",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const intended = intendedValues(c);
const ctx = {
  map: fieldMap,
  c,
  intended,
  learned: {},
  now: new Date("2027-03-04T22:00:00Z"),
};
const edited = { ...c, date: "2027-03-05" };
const after = { ...ctx, c: edited, intended: intendedValues(edited) };
const filled = JSON.stringify({
  type: "filled",
  mapVersion: 1,
  readBack: Object.fromEntries(intended.map((v) => [v.id, v.value])),
  notFound: [],
  notOffered: {},
});
const card = onTabMessage(ctx, { step: "checking" }, filled).flow;
const ack = JSON.stringify({ type: "submitClicked", mapVersion: 1 });
function read(flow: Flow, date: string, mapVersion = 1) {
  const cells = { "Case ID": c.caseId, "Case Date": date };
  return onTabMessage(
    after,
    flow,
    JSON.stringify({
      type: "list",
      mapVersion,
      tableFound: true,
      rows: [{ caseNumber: "123", cells }],
    }),
  );
}

test("D-31d: edits cannot redirect confirmation, even after a restart or failed list read", () => {
  assert.ok(card.card?.ready);
  const sent = onTabMessage(ctx, card, ack);
  const effect = sent.effects[0];
  assert.ok(effect.type === "filing");
  const saved = nextFiling({ status: "ready" }, effect.event);
  assert.ok(isFilingStates({ id: saved }));
  const reopened = startFlow(JSON.parse(JSON.stringify(saved)));
  const refused = onTabMessage(
    after,
    reopened,
    JSON.stringify({ type: "refused", reason: "path" }),
  );
  for (const flow of [sent.flow, reopened, refused.flow]) {
    assert.equal(read(flow, edited.date).flow.step, "submitted");
    assert.equal(read(flow, "3/4/2027").flow.step, "filed");
    assert.equal(read(flow, c.date, 2).flow.step, "submitted");
  }
  assert.ok(!isFilingStates({ id: { ...saved, caseDate: "2027-02-29" } }));
});

test("D-31e: only the reviewed card can supply the submission receipt", () => {
  assert.deepEqual(onTabMessage(ctx, startFlow(), ack).effects, []);
  assert.deepEqual(
    onTabMessage(
      ctx,
      card,
      JSON.stringify({ type: "submitClicked", mapVersion: 2 }),
    ).effects,
    [],
  );
  // A log edit while the acknowledgement is in flight must not rewrite the receipt.
  const sent = onTabMessage(after, card, ack);
  const effect = sent.effects[0];
  assert.ok(effect.type === "filing" && effect.event.type === "submitted");
  assert.equal(effect.event.fingerprint, fingerprint(intended));
  assert.equal(read(sent.flow, edited.date).flow.step, "submitted");
});

test("D-31h: do not confirm from reused numbers, incomplete lists or unresolved labels", () => {
  const sent = onTabMessage(ctx, card, ack).flow;
  const row = (caseNumber: string, day = c.date, id = c.caseId) => ({
    caseNumber,
    cells: { "Case Number": caseNumber, "Case ID": id, "Case Date": day },
  });
  const good = row("123");
  const check = (...rows: unknown[]) =>
    onTabMessage(
      after,
      sent,
      JSON.stringify({
        type: "list",
        mapVersion: 1,
        tableFound: true,
        rows,
      }),
    );
  for (const other of [
    row(" 123 ", edited.date, "G-7K3Q8"),
    row("124", ""),
    row("124", "2/31/2027"),
    row("124", "3/4/2027"),
    row(""),
    { caseNumber: 123, cells: good.cells },
    { caseNumber: "124", cells: [] },
    { caseNumber: "124", cells: "missing" },
    { ...row("124", edited.date), caseNumber: "128" },
  ]) {
    for (const result of [check(good, other), check(other, good)]) {
      assert.equal(result.flow.step, "submitted");
      assert.equal(result.flow.caseDate, c.date);
      assert.match(result.flow.note ?? "", /Do not submit again/);
      for (const effect of result.effects)
        assert.ok(
          effect.type === "filing" &&
            effect.event.type === "listRead" &&
            !effect.event.found,
        );
    }
  }
  assert.equal(check({ ...good, caseNumber: "999" }).flow.step, "submitted");
  assert.equal(
    check(good, row("124", edited.date)).flow.acgmeCaseNumber,
    "123",
  );
  assert.match(check(row("124", edited.date, "G-7K3Q8")).flow.note ?? "", /not on this list/);
  // S-493: a table with no rows says nothing about the case.
  const none = check();
  assert.deepEqual([none.flow.note, none.effects], ["No cases are shown on this page yet. Wait a moment, then check again.", []]);
});
