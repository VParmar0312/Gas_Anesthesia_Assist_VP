/** W-02: the case record (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import {
  addChecklist,
  deriveStatus,
  fromPlanned,
  isGasCases,
  migratePlanned,
  newCase,
  owed,
  removeSource,
  startFromText,
  toggleCaseItem,
  addAttendingPrefs,
  caseStaff,
  addMyChecklist,
  addPersonalItem,
  enrichFromPlan,
  planItems,
  removeCaseItem,
  removeItems,
  startFromPlan,
  startFromTemplate,
  undoable,
  undoEvent,
} from "../content/caseWorkspace";
import { parsePlanText } from "../content/acgme/parsePlan";
import { plannedFromPlan } from "../content/acgme/planToCase";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { parseChecklistText } from "../content/myChecklists";
import {
  savePref,
  prefsFor,
  removePref,
  isAttendingPrefs,
} from "../content/attendingPrefs";
import { sectionStyle } from "../content/sectionStyle";
import { planFromLines, parseBoard } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";

const now = new Date("2026-12-07T18:00:00Z");
const planned = planFromLines(
  parseBoard(
    "0730 Lap chole 45 yo F GA\n0930 Repeat C-section 32 yo F spinal",
    [],
  ),
  "2026-12-08",
  {
    yearInProgram: 1,
    site: "Main OR",
  },
);

test("board cases migrate once, keeping the draft and its random caseId", () => {
  const first = migratePlanned(planned, [], now);
  assert.equal(first.length, 2);
  assert.equal(first[0].draft.caseId, planned[0].draft.caseId);
  assert.equal(first[0].status, "planned");
  assert.equal(first[0].history[0].input, "board");
  assert.deepEqual(
    migratePlanned(planned, first, now),
    [],
    "a second run adds nothing",
  );
  assert.ok(isGasCases(first));
});

test("adding a setup checklist merges without duplicates and records what it added", () => {
  let c = fromPlanned(planned[1], now);
  const list = checklistFor("setup-cesarean")!;
  const r = addChecklist(c, list, "Cesarean section", now);
  assert.equal(r.added, 30);
  c = r.case;
  assert.deepEqual(c.setupIds, ["setup-cesarean"]);
  assert.match(c.history.at(-1)!.added, /\+30 items from Cesarean section/);
  assert.equal(
    addChecklist(c, list, "Cesarean section", now).added,
    0,
    "no duplicates",
  );
  assert.equal(deriveStatus(c), "prepared");
});

test("undo removes an input's unticked items but keeps what the resident ticked", () => {
  let c = addChecklist(
    fromPlanned(planned[0], now),
    checklistFor("setup-lap-chole")!,
    "Lap chole",
    now,
  ).case;
  c = toggleCaseItem(c, 2, now);
  const ticked = c.checklist[2].text;
  c = removeSource(c, "setup-lap-chole", now);
  assert.deepEqual(
    c.checklist.map((i) => i.text),
    [ticked],
  );
  assert.deepEqual(c.setupIds, []);
});

test("status follows the record: planned, prepared, done with owed fields, ready, filed", () => {
  let c = newCase("case-x", planned[0].draft, "name", "from a case name", now);
  assert.equal(deriveStatus(c), "planned");
  c = { ...c, loggedAt: now.toISOString() };
  assert.ok(
    owed(c).length > 0,
    "board drafts owe fields (attending, at least)",
  );
  assert.equal(deriveStatus(c), "done");
  c = {
    ...c,
    draft: {
      ...c.draft,
      attending: "Dr. Example",
      site: "Main OR",
    } as typeof c.draft,
    filedAt: now.toISOString(),
  };
  assert.equal(deriveStatus(c), "filed");
});

test("the validator rejects damaged records", () => {
  const c = fromPlanned(planned[0], now);
  assert.ok(!isGasCases([{ ...c, status: "lost" }]));
  assert.ok(
    !isGasCases([
      {
        ...c,
        checklist: [{ text: "x", done: "no", phase: "p", from: "setup" }],
      },
    ]),
  );
});

test("W-03: a case name, a board line or an attending starts a case with its checklists; identifiers are dropped", () => {
  const deps = [
    (id: string) => checklistFor(id),
    (id: string) => id.replace("setup-", ""),
    (label: string) => checklistsForLabel(label).map((k) => k.setupId),
  ] as const;
  const d = { yearInProgram: 1 as const, site: "Main OR" };
  const a = startFromText(
    "Repeat C-section",
    "2026-12-08",
    d,
    [],
    "case-1",
    now,
    ...deps,
  )!;
  assert.deepEqual(a.case.setupIds, ["setup-cesarean"]);
  assert.equal(a.case.checklist.length, 30);
  assert.equal(a.case.status, "prepared");
  const b = startFromText(
    "0730 Jane Doe 67 yo F TKA spinal Okafor",
    "2026-12-08",
    d,
    ["Okafor"],
    "case-2",
    now,
    ...deps,
  )!;
  assert.equal(b.case.draft.attending, "Okafor");
  assert.equal(b.case.history[0].input, "attending");
  assert.ok(b.removed >= 1);
  assert.ok(!JSON.stringify(b.case).includes("Jane"));
  assert.ok(b.case.setupIds.includes("setup-total-knee-arthroplasty"));
  assert.equal(
    startFromText("   ", "2026-12-08", d, [], "case-3", now, ...deps),
    null,
  );
});

// W-03 (more inputs), W-04, W-05. All text below is synthetic.
const PLAN =
  "Lap chole with Dr. Okafor tomorrow. 45 yo ASA 2, 82 kg. GA ETT with RSI; art line pre-induction.\nPONV: dex + ondansetron. Post-op: PACU";
const title = (id: string) => id.replace("setup-", "");
const ctx = {
  today: "2026-12-08",
  yearInProgram: 2 as const,
  site: "Main OR",
  attending: "",
};

test("W-05: plan items keep the resident's own words, one per sentence, line or semicolon", () => {
  assert.deepEqual(planItems(parsePlanText(PLAN, ["Okafor"]).clean), [
    "Lap chole with Dr. Okafor tomorrow",
    "45 yo ASA 2, 82 kg",
    "GA ETT with RSI",
    "art line pre-induction",
    "PONV: dex + ondansetron",
    "Post-op: PACU",
  ]);
  assert.deepEqual(planItems("a.\n\n- b\n1) Neuraxial ok. Neuraxial ok"), [
    "Neuraxial ok",
  ]);
  const many = Array.from({ length: 30 }, (_, i) => `Item number ${i}`).join(
    "\n",
  );
  assert.equal(planItems(many).length, 20);
});

test("W-03: a pasted plan starts a case with its draft, plan items and the matched setup checklist", () => {
  const parsed = parsePlanText(PLAN, ["Okafor"]);
  const r = plannedFromPlan(parsed, {}, ctx, "2026-12-08", new Set());
  assert.ok("planned" in r);
  const c = startFromPlan(
    r.planned.draft,
    parsed,
    "plan",
    "case-p",
    now,
    checklistFor,
    title,
  );
  assert.equal(c.draft.attending, "Okafor");
  assert.equal(c.draft.procedure, "Lap chole");
  assert.ok(c.setupIds.includes("setup-lap-chole"));
  assert.equal(c.checklist.filter((i) => i.from === "plan").length, 6);
  assert.equal(c.checklist.filter((i) => i.from === "setup").length, 24);
  assert.equal(c.planText, parsed.clean);
  assert.equal(c.history[0].input, "plan");
  assert.equal(c.status, "prepared");
  assert.equal(sectionStyle("Your plan").kind, "plan");
  assert.ok(isGasCases([c]));
  const dictated = startFromPlan(
    r.planned.draft,
    parsed,
    "dictation",
    "case-d",
    now,
    checklistFor,
    title,
  );
  assert.match(dictated.history[0].added, /dictated pre-chart/);
});

test("W-03: a template starts a case with its ACGME fields and the setup its title names", () => {
  const t = starterTemplates.find((x) => x.id === "cesarean-spinal")!;
  const c = startFromTemplate(
    draftFromTemplate(t, ctx, () => 0.3),
    `${t.title} · ${t.detail}`,
    "case-t",
    now,
    checklistFor,
    title,
    (label) => checklistsForLabel(label).map((k) => k.setupId),
  );
  assert.equal(c.draft.kind, "procedure");
  assert.deepEqual(c.draft.kind === "procedure" && c.draft.anesthesia, [
    "Spinal",
  ]);
  assert.ok(c.setupIds.includes("setup-cesarean"));
  assert.equal(c.history[0].input, "template");
});

test("W-03, W-05: one of My checklists merges into a case under its own phases, without duplicates", () => {
  const { list } = parseChecklistText(
    "Room:\nSuction on\nVideo laryngoscope in room\nDrugs:\nPhenylephrine drawn up",
    "My lap chole",
    "my-1",
    now,
  );
  const base = fromPlanned(planned[0], now);
  const r = addMyChecklist(base, list, now);
  assert.equal(r.added, 3);
  assert.deepEqual(
    [...new Set(r.case.checklist.map((i) => i.phase))],
    ["Room", "Drugs"],
  );
  assert.ok(r.case.checklist.every((i) => i.from === "mine"));
  assert.equal(r.case.history.at(-1)!.source, "my:my-1");
  assert.equal(addMyChecklist(r.case, list, now).added, 0);
});

test("W-04: a later plan fills only blank fields, adds its items and setups, and says what it added", () => {
  let c = startFromText(
    "lap chole",
    "2026-12-08",
    { yearInProgram: 1, site: "Main OR" },
    [],
    "case-e",
    now,
    checklistFor,
    title,
    (label) => checklistsForLabel(label).map((k) => k.setupId),
  )!.case;
  // The resident had already set the airway; the plan must not change it.
  c = {
    ...c,
    draft: {
      ...c.draft,
      airwayTechniques: ["Video laryngoscope"],
    } as typeof c.draft,
  };
  const before = JSON.parse(JSON.stringify(c.draft));
  const parsed = parsePlanText(PLAN, ["Okafor"]);
  const r = enrichFromPlan(c, parsed, "plan", now, checklistFor, title);
  const d = r.case.draft;
  assert.equal(d.attending, "Okafor", "blank attending filled from the plan");
  assert.equal(
    d.kind === "procedure" && d.airwayTechniques[0],
    "Video laryngoscope",
  );
  assert.equal(d.ageBand, before.ageBand, "age band never changed by a plan");
  assert.equal(
    d.kind === "procedure" && d.asa,
    before.asa,
    "ASA never changed by a plan",
  );
  assert.deepEqual(d.kind === "procedure" && d.vascularAccess, [
    "Arterial line",
  ]);
  assert.equal(d.procedure, before.procedure, "procedure kept");
  assert.ok(
    r.added.some((a) => /Filled attending, anesthesia type, lines/.test(a)),
    r.added.join("; "),
  );
  assert.ok(r.added.some((a) => /\+6 plan items/.test(a)));
  assert.ok(
    !r.added.some((a) => /lap/.test(a)),
    "the lap chole checklist was already on the case",
  );
  // Undo the field fill: the attending goes back to blank, unless the resident changed it since.
  const fillAt = r.case.history.findIndex((h) => h.fields?.length);
  const undone = undoEvent(r.case, fillAt, now);
  assert.equal(undone.draft.attending, before.attending);
  assert.deepEqual(
    undone.draft.kind === "procedure" && undone.draft.vascularAccess,
    [],
  );
  const edited = {
    ...r.case,
    draft: { ...r.case.draft, attending: "Bauer" },
  };
  assert.equal(undoEvent(edited, fillAt, now).draft.attending, "Bauer");
  // Undo the plan items: unticked ones go, a ticked one stays.
  const planAt = r.case.history.findIndex((h) => h.source?.startsWith("plan-"));
  const tickAt = r.case.checklist.findIndex((i) => i.from === "plan");
  const ticked = toggleCaseItem(r.case, tickAt, now);
  const u = undoEvent(ticked, planAt, now);
  assert.equal(u.checklist.filter((i) => i.from === "plan").length, 1);
  assert.equal(u.history[planAt].undone, true);
  assert.ok(!undoable(u).includes(planAt));
  assert.equal(undoEvent(u, planAt, now), u, "an input is undone once");
  assert.ok(isGasCases([u]));
});

test("W-04: undoing a setup checklist from the history removes it from the case", () => {
  const c = startFromText(
    "Repeat C-section",
    "2026-12-08",
    { yearInProgram: 1, site: "Main OR" },
    [],
    "case-u",
    now,
    checklistFor,
    title,
    (label) => checklistsForLabel(label).map((k) => k.setupId),
  )!.case;
  const at = c.history.findIndex((h) => h.source === "setup-cesarean");
  assert.ok(undoable(c).includes(at));
  const u = undoEvent(c, at, now);
  assert.deepEqual(u.setupIds, []);
  assert.equal(u.checklist.length, 0);
  assert.equal(u.status, "planned");
});

test("W-05: personal items are de-identified, kept under My items and removable", () => {
  const base = fromPlanned(planned[0], now);
  const r = addPersonalItem(
    base,
    "Ask Okafor about the block; call Jane Doe MRN 4417829",
    ["Okafor"],
    now,
  );
  assert.ok(r.added);
  const item = r.case.checklist.at(-1)!;
  assert.equal(item.phase, "My items");
  assert.equal(item.from, "mine");
  assert.match(item.text, /Okafor/);
  assert.ok(!/Jane|4417829/.test(item.text), item.text);
  assert.ok(r.removed.length >= 1);
  assert.equal(addPersonalItem(r.case, "   ", [], now).added, false);
  const gone = removeCaseItem(r.case, r.case.checklist.length - 1, now);
  assert.equal(gone.checklist.length, r.case.checklist.length - 1);
  assert.equal(sectionStyle("My items").kind, "mine");
});

test("W-05: attending preferences are saved per attending, de-identified, and merge into the case", () => {
  let all = savePref([], "Okafor", "Sux for RSI", ["Okafor"], now).all;
  all = savePref(
    all,
    "okafor",
    "Art line before induction, MRN 4417829",
    [],
    now,
  ).all;
  const dup = savePref(all, "Okafor", "sux for rsi", [], now);
  assert.equal(dup.added, false, "same item twice is one item");
  const p = prefsFor(all, "OKAFOR")!;
  assert.equal(p.items.length, 2);
  assert.ok(!p.items.join(" ").includes("4417829"), p.items.join(" | "));
  assert.equal(prefsFor(all, "Bauer"), undefined);
  assert.ok(isAttendingPrefs(all));
  assert.ok(!isAttendingPrefs([{ name: "x", items: [1], updatedAt: "" }]));
  const c = addAttendingPrefs(fromPlanned(planned[0], now), p, now);
  assert.equal(c.added, 2);
  assert.ok(
    c.case.checklist.every(
      (i) => i.from === "attending" && i.phase === "Attending preferences",
    ),
  );
  assert.equal(sectionStyle("Attending preferences").kind, "attending");
  assert.equal(addAttendingPrefs(c.case, p, now).added, 0);
  assert.deepEqual(removePref(all, "Okafor", 0, now)[0].items.length, 1);
  assert.deepEqual(
    removePref(removePref(all, "Okafor", 0, now), "Okafor", 0, now),
    [],
  );
});

test("W-05: attendings on case records and saved preferences count as known staff, once each", () => {
  const c = startFromText(
    "0730 TKA spinal Okafor",
    "2026-12-08",
    { yearInProgram: 1, site: "Main OR" },
    caseStaff([], savePref([], "Okafor", "Sux for RSI", [], now).all),
    "case-s",
    now,
    checklistFor,
    (id) => id,
    (label) => checklistsForLabel(label).map((k) => k.setupId),
  )!.case;
  assert.equal(c.draft.attending, "Okafor");
  assert.deepEqual(caseStaff([c], savePref([], "okafor", "x", [], now).all), [
    "Okafor",
  ]);
});

test("W-07c: removeItems drops unticked items as one undoable entry and undo puts them back in place", () => {
  const now = new Date("2026-12-08T12:00:00Z");
  let c = newCase("case-r", planned[0].draft, "name", "from a case name", now);
  c = addPersonalItem(c, "First", [], now).case;
  c = addPersonalItem(c, "Second", [], now).case;
  c = addPersonalItem(c, "Third", [], now).case;
  c = toggleCaseItem(c, 2, now);
  const r = removeItems(c, [0, 2], "dropped plan sentences", now);
  assert.equal(r.removed, 1); // the ticked "Third" stays
  assert.deepEqual(
    r.case.checklist.map((i) => i.text),
    ["Second", "Third"],
  );
  assert.ok(isGasCases([r.case]));
  const k = undoable(r.case)[0];
  const back = undoEvent(r.case, k, now);
  assert.deepEqual(
    back.checklist.map((i) => i.text),
    ["First", "Second", "Third"],
  );
  assert.equal(undoable(back).includes(k), false);
});

test("S-486: a pasted line that starts with a decimal keeps the whole number; a list number still goes", () => {
  const lines = ["0.5% bupivacaine 20 mL", "1.5 mg/kg succinylcholine", "3.2 kg"];
  assert.deepEqual(planItems(`${lines.join("\n")}\n1. Art line\n2) Type and screen\n3.Foley\n4)0.9% saline`), [...lines, "Art line", "Type and screen", "Foley", "0.9% saline"]);
  const { list } = parseChecklistText(`${lines.join("\n")}\n1. Art line`, "x", "Synthetic", new Date("2026-12-23T09:00:00"));
  assert.deepEqual(list.phases.flatMap((p) => p.items.map((i) => i.text)), [...lines, "Art line"]);
});
