/** E-33b (D-53): a merged AI case build applied to a case, with the Suggested marker and undo (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerAsk,
  removeCaseItem,
  applyCaseBuild,
  fromPlanned,
  isGasCases,
  suggestedFields,
  undoable,
  undoEvent,
} from "../content/caseWorkspace";
import type { MergedBuild } from "../content/ai/caseBuild";
import { planFromLines, parseBoard } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";

const now = new Date("2026-12-09T18:00:00Z");
const later = new Date("2026-12-09T18:05:00Z");
const [planned] = planFromLines(
  parseBoard("0730 Lap chole 45 yo F GA", []),
  "2026-12-10",
  { yearInProgram: 1, site: "Main OR" },
);
const title = (id: string) => id;

const build = (over: Partial<MergedBuild> = {}): MergedBuild => ({
  fields: {
    attending: { value: "Patel", evidence: "Dr. Patel", from: "rules" },
    monitoring: { value: ["BIS"], evidence: "BIS", from: "suggested" },
    asa: { value: "3", evidence: "ASA 3", from: "rules" },
  },
  setupIds: ["setup-lap-chole"],
  suggestedSetupIds: [],
  prepare: [
    {
      item: "Ondansetron 4 mg at end",
      phase: "Emergence",
      evidence: "ondansetron 4 mg at end",
    },
    {
      item: "Dexamethasone after induction",
      phase: "Induction",
      evidence: "dexamethasone after induction",
    },
  ],
  calculators: [{ toolId: "body", why: "", inputs: [] }],
  attendingPrefs: [
    {
      item: "Dexamethasone after induction",
      evidence: "Dr. Patel likes dexamethasone after induction",
    },
  ],
  questions: [],
  conflicts: [],
  ...over,
});

test("E-33b: rules and suggested fields fill blanks as separate history entries", () => {
  const base = fromPlanned(planned, now);
  assert.equal(base.draft.attending, "");
  const r = applyCaseBuild(base, build(), "plan", now, checklistFor, title);
  assert.equal(r.case.draft.attending, "Patel");
  assert.ok(r.case.draft.kind === "procedure");
  if (r.case.draft.kind === "procedure")
    assert.deepEqual(r.case.draft.monitoring, ["BIS"]);
  const entries = r.case.history.slice(base.history.length).map((h) => h.added);
  assert.ok(entries.includes("filled attending from the plan"));
  assert.ok(entries.includes("suggested monitoring from the plan"));
  assert.deepEqual(suggestedFields(r.case), ["monitoring"]);
  assert.ok(isGasCases([r.case]));
});

test("E-33b: plan items carry the Suggested marker and the resident's words", () => {
  const r = applyCaseBuild(
    fromPlanned(planned, now),
    build(),
    "plan",
    now,
    checklistFor,
    title,
  );
  const items = r.case.checklist.filter((i) => i.suggested);
  assert.deepEqual(
    items.map((i) => [i.text, i.phase, i.from]),
    [
      ["Ondansetron 4 mg at end", "Emergence", "plan"],
      ["Dexamethasone after induction", "Induction", "plan"],
    ],
  );
});

test("E-33b: nothing the case already holds is overwritten; age band and ASA differences become questions", () => {
  // D-33a: the board's ASA is a placeholder until the resident answers its question; answered here with the same value.
  const fromBoard = fromPlanned(planned, now);
  const open = applyCaseBuild(
    fromBoard,
    build(),
    "plan",
    now,
    checklistFor,
    title,
  );
  assert.ok(
    !open.questions.some((q) => q.field === "asa"),
    "the open board question already offers every ASA class",
  );
  const base = answerAsk(
    fromBoard,
    "asa",
    String(fromBoard.draft.kind === "procedure" && fromBoard.draft.asa),
    now,
  );
  assert.ok(!(base.asks ?? []).some((a) => a.field === "asa"));
  const set = { ...base, draft: { ...base.draft, attending: "Lee" } };
  const r = applyCaseBuild(set, build(), "plan", now, checklistFor, title);
  assert.equal(r.case.draft.attending, "Lee");
  if (base.draft.kind === "procedure" && String(base.draft.asa) !== "3") {
    assert.equal(
      r.case.draft.kind === "procedure" && r.case.draft.asa,
      base.draft.asa,
    );
    assert.deepEqual(r.questions, [
      {
        field: "asa",
        question: "ASA class?",
        options: [String(base.draft.asa), "3"],
      },
    ]);
  }
});

test("E-33b: undoing the suggestions leaves the rules' values and the resident's ticks", () => {
  let c = applyCaseBuild(
    fromPlanned(planned, now),
    build(),
    "plan",
    now,
    checklistFor,
    title,
  ).case;
  const tickAt = c.checklist.findIndex(
    (i) => i.text === "Ondansetron 4 mg at end",
  );
  c = {
    ...c,
    checklist: c.checklist.map((i, k) =>
      k === tickAt ? { ...i, done: true } : i,
    ),
  };
  const fieldsAt = c.history.findIndex(
    (h) => h.added === "suggested monitoring from the plan",
  );
  const itemsAt = c.history.findIndex((h) =>
    h.added.includes("suggested item"),
  );
  assert.ok(undoable(c).includes(fieldsAt) && undoable(c).includes(itemsAt));
  c = undoEvent(c, fieldsAt, later);
  c = undoEvent(c, itemsAt, later);
  assert.equal(c.draft.attending, "Patel");
  if (c.draft.kind === "procedure") assert.deepEqual(c.draft.monitoring, []);
  assert.deepEqual(suggestedFields(c), []);
  assert.deepEqual(
    c.checklist.filter((i) => i.suggested).map((i) => i.text),
    ["Ondansetron 4 mg at end"],
    "the ticked item stays",
  );
});

test("E-33b: attending preferences are proposals only, and only with an attending", () => {
  const base = fromPlanned(planned, now);
  const r = applyCaseBuild(base, build(), "plan", now, checklistFor, title);
  assert.deepEqual(r.attendingProposals, ["Dexamethasone after induction"]);
  const none = build();
  delete none.fields.attending;
  assert.deepEqual(
    applyCaseBuild(base, none, "plan", now, checklistFor, title)
      .attendingProposals,
    [],
  );
  assert.deepEqual(r.calculators, [{ toolId: "body", why: "", inputs: [] }]);
});

test("E-33b: a setup already on the case is not added twice", () => {
  const base = fromPlanned(planned, now);
  const once = applyCaseBuild(
    base,
    build(),
    "plan",
    now,
    checklistFor,
    title,
  ).case;
  const twice = applyCaseBuild(
    once,
    build(),
    "plan",
    later,
    checklistFor,
    title,
  ).case;
  assert.equal(twice.checklist.length, once.checklist.length);
});

test("S-004: dismiss once on this case only, including after storage and a later build", () => {
  const apply = (c: ReturnType<typeof fromPlanned>) =>
    applyCaseBuild(c, build(), "plan", later, checklistFor, title).case;
  const start = fromPlanned(planned, now);
  const first = apply(start);
  const index = first.checklist.findIndex((i) => i.suggested);
  assert.ok(index >= 0);
  const item = first.checklist[index];
  const saved = JSON.parse(JSON.stringify(removeCaseItem(first, index, later)));
  assert.ok(isGasCases([saved]));
  assert.equal(isGasCases([{ ...saved, dismissedSuggestions: [42] }]), false);
  assert.equal(
    apply(saved).checklist.some((i) => i.text === item.text),
    false,
  );
  assert.ok(apply(start).checklist.some((i) => i.text === item.text));
  assert.ok(apply(saved).checklist.some((i) => i.suggested && !i.done));
});
