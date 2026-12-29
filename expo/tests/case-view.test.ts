import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { source } from "./helpers/source";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { caseRoomChecklist } from "../content/caseRoom";
import {
  addRoomChecklist,
  deriveStatus,
  isGasCases,
  owed,
  startFromText,
  toggleCaseItem,
} from "../content/caseWorkspace";
import { caseView, prepLeftLine } from "../features/case/caseView";
import { isSent } from "../content/acgme/filingStatus";
import { currentCase } from "../content/caseNow";
import {
  caseSubtitle,
  friendlyDay,
  friendlyTime,
  statusWord,
} from "../features/case/caseStatus";

const now = new Date("2026-12-10T12:00:00Z");
const profile = { acgme: true };
const start = startFromText(
  "Lap chole",
  "2026-12-10",
  { yearInProgram: 1, site: "Main OR" },
  [],
  "case-1",
  now,
  checklistFor,
  (id) => id,
  (l) => checklistsForLabel(l).map((k) => k.setupId),
)!.case;
const c = addRoomChecklist(start, caseRoomChecklist(start), now).case;
test("S-004: depth and stage leave every case item and open question intact", () => {
  const before = JSON.stringify(c);
  const prep = caseView(c, { stage: "prep", profile });
  const focus = caseView(c, { stage: "prep", depth: "focused", profile });
  const min = caseView(c, { stage: "prep", depth: "minimal", profile });
  const counts = [prep, focus, min].map(
    (v) => v.groups.flatMap((g) => g.items).length,
  );
  console.log("Lap chole items at each depth", counts);
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2]);
  assert.equal(counts[0], c.checklist.length);
  // U2.7: one footer action at every stage of an unlogged case.
  assert.equal(prep.action, "Case done · log it");
  assert.ok(prep.tools.row.length <= 4);
  assert.ok(prep.owedLine);
  assert.ok(!prep.header.includes(c.draft.ageBand));
  assert.ok(!prep.header.some((x) => x.startsWith("ASA ")));
  assert.equal(
    caseView(c, { stage: "log", profile: { acgme: false } }).owedLine,
    "",
  );
  assert.equal(JSON.stringify(c), before);
});
test("S-004: in-room actions keep stored indices, section progress and provenance", () => {
  const checked = toggleCaseItem(c, 0, now);
  const v = caseView(checked, { stage: "room", profile });
  const items = v.groups.flatMap((g) => g.items);
  assert.equal(v.action, "Case done · log it");
  assert.equal(v.progress.done, 1);
  assert.equal(items.length, c.checklist.length - 1);
  assert.ok(
    items.every(
      (i) => i.provenance && i.k !== 0 && c.checklist[i.k].text === i.text,
    ),
  );
  assert.equal(
    caseView(checked, { stage: "prep", profile }).groups.flatMap((g) => g.items)
      .length,
    c.checklist.length,
  );
});
test("S-004: old cases still load, malformed placement or tool metadata is rejected", () => {
  const withItem = (p: object) =>
    isGasCases([{ ...c, checklist: [{ ...c.checklist[0], ...p }] }]);
  assert.ok(isGasCases([c]));
  assert.ok(
    withItem({
      section: "room",
      kind: "do",
      tier: "specific",
      tools: ["body"],
      sourceIds: [],
    }),
  );
  for (const p of [
    { kind: 1 },
    { section: "new" },
    { tier: false },
    { tools: [1] },
    { tools: ["a", "b", "c"] },
    { evidence: [] },
    { sourceIds: "x" },
  ])
    assert.equal(withItem(p), false);
});
test("S-004: section labels speak progress, no section height animation, reduced motion shows content immediately", () => {
  const src = readFileSync("components/flow/ChecklistSection.tsx", "utf8");
  assert.match(
    src,
    /accessibilityLabel=\{sectionLabel\(title, done, total, know\)\}/,
  );
  assert.match(src, /accessibilityState=\{\{ expanded: open \}\}/);
  assert.doesNotMatch(src, /LayoutAnimation|Animated\.|height:/);
  assert.match(src, /<Appear/);
  assert.match(
    source("kit"),
    /if \(reduced\) \{\s*opacity\.setValue\(1\)/,
  );
});

test("U2.7: the footer says Case done · log it at every stage, and a logged case opens the case log instead", () => {
  for (const stage of ["prep", "room", "log"] as const)
    assert.equal(caseView(c, { stage, profile }).action, "Case done · log it", stage);
  const logged = { ...c, loggedAt: now.toISOString() };
  for (const stage of ["prep", "room", "log"] as const)
    assert.equal(caseView(logged, { stage, profile, sent: true }).action, "Open the case log", stage);
  // S-381: while it still owes answers and is not on ACGME, the footer finishes the log; answered, it opens the case log.
  const complete = { ...logged, asks: [], draft: { ...logged.draft, asa: 3, attending: "Dr Test", anesthesia: ["General"] } } as typeof c;
  assert.deepEqual(owed(complete), []);
  for (const stage of ["prep", "room", "log"] as const) {
    const n = owed(logged).length;
    assert.ok(n > 0);
    assert.equal(caseView(logged, { stage, profile }).action, `Finish the log (${n} to answer)`, stage);
    assert.equal(caseView(complete, { stage, profile }).action, "Open the case log", stage);
  }
});

test("U2.7: friendly dates read the day as written, in fixed English words, and leave other text alone", () => {
  assert.equal(friendlyDay("2026-12-19"), "Sat 19 Dec");
  assert.equal(friendlyDay("2026-12-10"), "Thu 10 Dec");
  assert.equal(friendlyDay("2027-01-01"), "Fri 1 Jan");
  assert.equal(friendlyDay("2028-02-29"), "Tue 29 Feb");
  assert.equal(friendlyDay("2026-02-30"), "2026-02-30", "not a real day");
  assert.equal(friendlyDay("tomorrow"), "tomorrow");
  // A stored instant shows in local time; built here from local parts so the test holds in any time zone.
  const local = new Date(2026, 11, 19, 7, 5);
  assert.equal(friendlyTime(local.toISOString()), "Sat 19 Dec 07:05");
  assert.equal(friendlyTime("not a time"), "not a time");
});

test("U2.7: the subtitle shows a friendly day and says Planned until something is ticked (display only)", () => {
  assert.equal(deriveStatus(c), "prepared", "the stored status is unchanged");
  const sub = caseSubtitle(c);
  assert.ok(sub.startsWith("Thu 10 Dec · Planned"), sub);
  assert.doesNotMatch(sub, /\d{4}-\d{2}-\d{2}/, "no ISO date");
  const ticked = toggleCaseItem(c, 0, now);
  assert.equal(deriveStatus(ticked), "prepared");
  assert.ok(caseSubtitle(ticked).startsWith("Thu 10 Dec · Prepared"), caseSubtitle(ticked));
});

test("U2.7: the OR tab's case rows and the case subtitle use one status word (statusWord)", () => {
  assert.equal(statusWord(c), "Planned", "nothing ticked yet");
  const ticked = toggleCaseItem(c, 0, now);
  assert.equal(statusWord(ticked), "Prepared");
  for (const k of [c, ticked]) assert.equal(caseSubtitle(k).split(" · ")[1], statusWord(k));
  const helper = readFileSync("features/case/caseStatus.ts", "utf8");
  const sub = helper.slice(helper.indexOf("export function caseSubtitle"));
  assert.match(sub, /statusWord\(c, status\)/, "the subtitle takes its word from statusWord");
  const or = readFileSync("app/(tabs)/or/index.tsx", "utf8");
  assert.match(or, /statusWord\(c, filing\[c\.draft\.caseId\]\?\.status\)/, "the OR case rows use statusWord");
  assert.doesNotMatch(or, /CASE_STATUS\[/, "no second status rule on the OR tab");
});

test("S-170 (guard; not reproduced): the OR tab's meta line takes the case's filing status as the case page does", () => {
  // Not reproduced: currentCase (content/caseNow.ts) offers only cases not yet logged or filed, and displayStatus
  // reads a filing status only for a logged case, so the case the OR tab titles can never be filed today. The
  // behaviour below pins that finding; the source pin keeps the meta line on the case page's rule if currentCase ever
  // widens. It fails on the old code, which called caseSubtitle(current) with no status.
  const filedRecord = { ...c, id: "case-filed", loggedAt: now.toISOString(), filedAt: now.toISOString(), updatedAt: "2026-12-10T13:00:00.000Z" };
  const loggedRecord = { ...c, id: "case-logged", loggedAt: now.toISOString(), updatedAt: "2026-12-10T13:00:00.000Z" };
  const { current } = currentCase([c, filedRecord, loggedRecord], "2026-12-10");
  assert.equal(current?.id, c.id, "a logged or filed case is never the OR tab's current case");
  assert.match(caseSubtitle(current!, "filed"), /· Planned/, "an open case keeps its preparation word even with a stray filing record");
  const or = readFileSync("app/(tabs)/or/index.tsx", "utf8").replace(/\s+/g, " ");
  // C2.R (S-860 item 2), table procedure: was `const meta = [ ... ].join(" · ");`; the same line, broken between facts.
  assert.match(
    or,
    /const meta = factLines\(\[ dayWord\(current\.draft\.date, today\), casePlace\(current, cases\), \.\.\.caseSubtitle\( current, filing\[current\.draft\.caseId\]\?\.status, logView\(p\.role\)\.acgme, \) \.split\(" · "\) \.slice\(1\), \] \.filter\(Boolean\) \.join\(" · "\)\);/,
  );
  assert.doesNotMatch(or, /caseSubtitle\(current\)/);
});

test("S-168: a case on ACGME leaves the status word out of the meta line; the status row above the stage control says it once", () => {
  const logged = { ...c, loggedAt: now.toISOString(), draft: { ...c.draft, attending: "Attending B" } };
  for (const s of ["filed", "submitted", "changed"] as const) {
    const sub = caseSubtitle(logged, s);
    assert.equal(sub, `${friendlyDay(logged.draft.date)} · Attending B`, s);
    assert.doesNotMatch(sub, /Changed since filing|Filed|Check your ACGME list/, s);
    // The same in a role that does not file (the "Logged" branch stays for cases that are not on ACGME).
    assert.equal(caseSubtitle(logged, s, false), `${friendlyDay(logged.draft.date)} · Attending B`, s);
  }
  // Not on ACGME: the word stays, from statusWord, and a non-filing role still reads "Logged".
  const day = friendlyDay(logged.draft.date);
  assert.equal(caseSubtitle(logged, "ready"), `${day} · ${statusWord(logged, "ready")} · Attending B`);
  assert.equal(caseSubtitle(logged, undefined, false), `${day} · Logged · Attending B`);
  // A filing status on a case that was never logged is not "on ACGME" (displayStatus), so the word stays.
  assert.equal(caseSubtitle(c, "filed"), `${day} · ${statusWord(c, "filed")}`);
  // The status row (FiledStatus) shows for exactly these three, so the phrase is drawn once on the page.
  const finish = readFileSync("features/case/FinishCase.tsx", "utf8");
  assert.match(finish, /const sent = isSent\(\{ status \}\);/);
  const helper = readFileSync("features/case/caseStatus.ts", "utf8");
  assert.match(helper, /const word = isSent\(\{ status: displayStatus\(c, status\) \}\)\s*\? ""/);
  for (const s of ["draft", "ready", "held", "byWord", "submitted", "filed", "changed"])
    assert.equal(isSent({ status: s }), ["submitted", "filed", "changed"].includes(s), s);
});

test("U2.7: the preparation line's count names its own noun and never borrows the board questions' names", () => {
  assert.equal(prepLeftLine(0), "Preparation complete");
  assert.equal(prepLeftLine(1), "1 prep step left");
  assert.equal(prepLeftLine(4), "4 prep steps left");
  const page = readFileSync("features/case/CasePage.tsx", "utf8") + readFileSync("features/case/CasePrep.tsx", "utf8");
  assert.match(page, /\{`Before logging: \$\{askNames\}`\}/);
  assert.match(page, /\{prepLeftLine\(left\)\}/, "one wording with or without board questions");
  assert.doesNotMatch(page, /remaining`/, "no bare count");
});
