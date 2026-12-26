/**
 * S-191 (D-51: no value Gas suggested is logged unseen). Synthetic data only.
 * The case's own log sheet (features/LogFlow.tsx) shows, before its confirmation rows, each procedure, airway, lines or
 * monitoring value a case build filled as a suggestion, marked Suggested, so its Log button never logs one unseen and
 * the marks are in the first view on an iPhone SE (above the pinned Log button). The extra rows have no `field`:
 * LogConfirmCard draws them display only, unless the case may change (S-523, case-words-s523.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCaseBuild, fromPlanned, suggestedFields, type GasCase } from "../content/caseWorkspace";
import type { MergedBuild } from "../content/ai/caseBuild";
import { planFromLines, parseBoard } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { confirmRows } from "../content/logFlow";
import { logSheetRows } from "../features/log/wrapUpValues";
import { fileText } from "./helpers/source";

const now = new Date("2026-12-10T22:00:00Z");
const today = "2026-12-10";
const flat = (s: string) => s.replace(/\s+/g, " ");

/** A board case for `day`, owing nothing but what the board line leaves out (synthetic). */
const boardCase = (line: string, day: string): GasCase => {
  const [planned] = planFromLines(parseBoard(line, []), day, { yearInProgram: 1, site: "Main OR" });
  return fromPlanned(planned, now);
};

/** A merged build whose model-made fields (from "suggested") are airway, lines and monitoring only. */
const build = (): MergedBuild => ({
  fields: {
    attending: { value: "Patel", evidence: "Dr. Patel", from: "rules" },
    airwayTechniques: { value: ["Oral ETT"], evidence: "ETT", from: "suggested" },
    vascularAccess: { value: ["Arterial line"], evidence: "art line", from: "suggested" },
    monitoring: { value: ["BIS"], evidence: "BIS", from: "suggested" },
  },
  setupIds: [],
  suggestedSetupIds: [],
  prepare: [],
  calculators: [],
  attendingPrefs: [],
  questions: [],
  conflicts: [],
});

const withBuild = (c: GasCase): GasCase => applyCaseBuild(c, build(), "plan", now, checklistFor, (id) => id).case;

test("S-191: the log sheet shows each suggested airway, line and monitor with its value, marked Suggested", () => {
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  assert.deepEqual([...suggestedFields(c)].sort(), ["airwayTechniques", "monitoring", "vascularAccess"]);
  const rows = logSheetRows(c);
  const confirm = confirmRows(c);
  // The three extras come first, in the wrap-up's order, so their marks are in the SE first view (the card title,
  // then the first rows, sit above the pinned Log button); the confirmation rows follow, unchanged.
  const extras = rows.slice(0, rows.length - confirm.length);
  assert.deepEqual(extras, [
    { label: "Airway", value: "Oral ETT", suggested: true },
    { label: "Lines", value: "Arterial line", suggested: true },
    { label: "Monitoring", value: "BIS", suggested: true },
  ]);
  assert.deepEqual(rows.slice(extras.length), confirm);
  assert.equal(rows[0].suggested, true, "the first row of the card is a Suggested one");
  // No extra row carries a field, so LogConfirmCard gives it no button and no chevron.
  assert.ok(extras.every((r) => !("field" in r)), "extra rows are display only");
  // Row keys are labels: none repeats.
  assert.equal(new Set(rows.map((r) => r.label)).size, rows.length);
});

test("S-191: a suggested procedure gets its own marked row; a case with no suggestion keeps its confirmation rows", () => {
  const base = boardCase("0730 Lap chole 45 yo F GA", today);
  const blankProcedure = { ...base, draft: { ...base.draft, procedure: "" } as AcgmeCase };
  const m = build();
  m.fields = { ...m.fields, procedure: { value: "Laparoscopic cholecystectomy", evidence: "lap chole", from: "suggested" } };
  const c = applyCaseBuild(blankProcedure, m, "plan", now, checklistFor, (id) => id).case;
  assert.deepEqual(
    logSheetRows(c).find((r) => r.label === "Procedure"),
    { label: "Procedure", value: "Laparoscopic cholecystectomy", suggested: true },
  );
  const plain = boardCase("0730 Lap chole 45 yo F GA", today);
  assert.deepEqual(suggestedFields(plain), []);
  assert.deepEqual(logSheetRows(plain), confirmRows(plain));
});

test("S-191: the log sheet's card draws logSheetRows, and a row without a field is never a button", () => {
  const flow = flat(fileText("features/LogFlow.tsx"));
  assert.match(flow, /rows=\{logSheetRows\(c, homeResidency\(\), wordsOpen\)\}/);
  assert.doesNotMatch(flow, /rows=\{confirmRows\(c\)\}/, "the sheet no longer draws the confirmation rows alone");
  // LogConfirmCard: a row is a button only with both onEdit and its own field; the chevron follows the same field.
  const card = flat(fileText("components/flow/LogConfirmCard.tsx"));
  assert.match(card, /const field = onEdit \? row\.field : undefined;/);
  assert.match(card, /if \(!field \|\| !onEdit\) return body;/);
  // C2.1 (T-C2.1), table procedure: was `{field ? <ChevronRight `; the kit's one chevron.
  assert.match(card, /\{field \? <Icon name="chevron-right" color=\{t\.muted\} \/> : null\}/);
  assert.match(card, /\{row\.suggested \? <ProvenanceTag from="suggested" \/> : null\}/);
});
