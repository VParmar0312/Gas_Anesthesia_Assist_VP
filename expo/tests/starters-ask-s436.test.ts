/** S-436, S-446 (D-121): a built-in starter asks for the ASA class and age; Ready to file shows three cards first. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  asUnfinished,
  canSave,
  draftFromTemplate,
  isTemplates,
  requiredStatus,
  starterTemplates,
} from "../content/acgme/quickLog";
import { asGiven, caseProblems, minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { startFromTemplate } from "../content/caseWorkspace";
import { toFinishCard } from "../features/log/logListsModel";
import { checklistsForLabel } from "../content/boardChecklists";

const ctx = { today: "2027-08-14", yearInProgram: 2 as const, site: "Main OR", attending: "Attending A" };
const matchSetups = (label: string) => checklistsForLabel(label, 2).map((k) => k.setupId);
const now = new Date("2027-08-14T12:00:00");
const flat = (p: string) => readFileSync(p, "utf8").replace(/\s+/g, " ");

test("S-436: no starter holds an ASA class or an age band, so a hold can never log one nobody gave", () => {
  for (const t of starterTemplates) {
    const d = draftFromTemplate(t, ctx);
    const pain = d.kind === "pain";
    assert.deepEqual(caseProblems(d), pain ? ["Patient age band"] : ["Patient age band", "ASA class"], t.id);
    assert.equal(canSave(d), false, t.id);
    assert.equal(d.reconcile, undefined, "the starter's own note never reaches the case");
    assert.match(requiredStatus(d), /age/i);
    const answered = { ...d, ageBand: "≥65 years", ...(pain ? {} : { asa: 3 }) } as AcgmeCase;
    assert.ok(canSave(answered), t.id);
    // No name or line promises an answer the starter does not give.
    assert.doesNotMatch(`${t.title} ${t.detail}`, /\d|years|ASA/, t.id);
  }
  assert.ok(isTemplates(starterTemplates), "they still pass the stored-template validator");
});

test("S-436: Pediatric GA says it was a child until the age is answered, and then counts for the age given", () => {
  const d = draftFromTemplate(starterTemplates.find((t) => t.id === "peds-ga")!, ctx);
  assert.equal(toFinishCard(asUnfinished(d)).title, "Pediatric GA");
  assert.deepEqual(minimumsCountedBy(d), []);
  const at = (ageBand: string) => minimumsCountedBy({ ...d, ageBand, asa: 1 } as AcgmeCase);
  assert.deepEqual(at("3 to <12 years"), ["peds-under-12y"]);
  assert.deepEqual(at("3 months to <3 years"), ["peds-under-12y", "peds-under-3y"]);
  assert.deepEqual(at("<3 months"), ["peds-under-12y", "peds-under-3y", "peds-under-3mo"]);
});

test("S-436: a starter saved to finish later, or started as a case page, still asks for both", () => {
  for (const t of starterTemplates) {
    const d = draftFromTemplate(t, ctx);
    const later = asGiven(asUnfinished(d));
    assert.deepEqual(caseProblems(later), caseProblems(d), t.id);
    const page = startFromTemplate(d, t.title, "case-1", now, () => undefined, (x) => x, () => []);
    const asks = (page.asks ?? []).map((a) => a.field as string).sort();
    assert.deepEqual(asks, d.kind === "pain" ? ["ageBand"] : ["ageBand", "asa"], t.id);
  }
});

test("S-436: a starter still brings the same case setups", () => {
  const before: Record<string, string> = { "peds-ga": "Pediatric GA · 3 to <12 years · general" };
  for (const t of starterTemplates)
    assert.deepEqual(matchSetups(`${t.title} · ${t.detail}`), matchSetups(before[t.id] ?? `${t.title} · ${t.detail}`), t.id);
});

test("S-446: Ready to file shows three cards, then Show all with the count; the File button stays after them", () => {
  const lists = flat("features/log/LogLists.tsx");
  assert.match(lists, /export const READY_SHOWN = 3;/);
  const ready = lists.slice(lists.indexOf("export function ReadyList"));
  assert.match(ready, /cases=\{all \|\| !more \? ready : ready\.slice\(0, READY_SHOWN\)\}/);
  // More than one draw holds is never called "all".
  assert.match(ready, /ready\.length > READY_MOST \? `Show \$\{READY_MOST\} of \$\{ready\.length\}` : `Show all \$\{ready\.length\}`/);
  assert.ok(ready.indexOf("expanded={all}") < ready.indexOf("File ready cases on ACGME"));
  assert.match(ready, /if \(all && !more\) setAll\(false\);/);
  // The heading and the File button still say how many there are, whatever is shown.
  assert.match(ready, /`\$\{READY_TO_FILE\} \(\$\{ready\.length\}\)`/);
  assert.match(ready, /`File ready cases on ACGME \(\$\{ready\.length\}\)`/);
});
