/**
 * Bug bash round 1 (S-272 to S-280, S-313 to S-320): the parts a unit test can hold. The rest is measured on the web
 * export by scripts/bug-bash-taps-check.js.
 */
import test from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { deletedNote } from "../content/caseSections";
import { newCase } from "../content/caseWorkspace";
import { reopenQuestion } from "../content/logQuestions";
import { BOUNCE_MS, lineGuard, tapGuard } from "../utils/tapGuard";
import { otherTabOpened } from "../utils/tabsCopy";
import { fileText } from "./helpers/source";

test("S-315: a second tap on the line that moved under the finger does nothing; a later one, or the same line, counts", () => {
  let now = 1_000;
  const mayTap = lineGuard(() => now);
  assert.equal(mayTap("Induction drugs drawn up", true), true);
  now += 120;
  assert.equal(mayTap("Airway plan spoken", true), false, "120 ms later the next line is under the finger");
  now += 279;
  assert.equal(mayTap("Airway plan spoken", true), false, "399 ms");
  now = 1_000 + BOUNCE_MS;
  assert.equal(mayTap("Airway plan spoken", true), true, "a refused tap does not extend the wait");
  // A line that stays where it is can be ticked and taken back at once, and starts no wait for the others.
  assert.equal(mayTap("Airway plan spoken", false), true);
  assert.equal(mayTap("Machine checked", false), true);
});

test("S-317: a long deleted line is cut at a word with an ellipsis; one of 60 characters stays whole", () => {
  assert.equal(
    deletedNote("Acute cholecystitis: if septic (fever, tachycardia, low BP), treat first"),
    "Deleted “Acute cholecystitis: if septic (fever, tachycardia, low BP)…”",
  );
  assert.equal(deletedNote(`${"a".repeat(29)} ${"b".repeat(30)}`), `Deleted “${"a".repeat(29)} ${"b".repeat(30)}”.`, "60");
  assert.equal(deletedNote(`${"a".repeat(29)} ${"b".repeat(31)}`), `Deleted “${"a".repeat(29)}…”`, "61, the cut inside a word");
  assert.equal(deletedNote("x".repeat(80)), `Deleted “${"x".repeat(60)}…”`, "one long word");
  assert.equal(deletedNote("Suction on."), "Deleted “Suction on.”.");
});

test("S-319: a double tap on Crisis in the bar counts once, and a tap after the wait counts again", () => {
  let now = 0;
  const mayTap = tapGuard(() => now);
  assert.equal(mayTap(), true);
  now = 40;
  assert.equal(mayTap(), false);
  now = BOUNCE_MS;
  assert.equal(mayTap(), true);
  now = 10; // the clock was set back: crisis is never locked out by it
  assert.equal(mayTap(), true);
  assert.match(fileText("components/ui/Button.tsx"), /onPress=\{once \? \(\) => mayTap\(\) && onPress\(\) : onPress\}/);
  for (const f of ["components/ui/index.tsx", "app/appstore/_layout.tsx"])
    assert.match(fileText(f), /title="Crisis"[\s\S]{0,120}?\n\s+bar\n\s+once\n/, f);
});

test("S-314: a copy of the tabs is closed by Back only while no other tab was opened in it", () => {
  assert.equal(otherTabOpened({ index: 0, routes: [{}] }), false, "JavaScript tabs: only the tab in front is there");
  assert.equal(otherTabOpened({ index: 1, routes: [{}, {}] }), true);
  // Native tabs load every tab ahead; one opened loses the mark.
  const ahead = { isPreloaded: true };
  assert.equal(otherTabOpened({ index: 0, routes: [{}, ahead, ahead, ahead, ahead] }), false);
  assert.equal(otherTabOpened({ index: 0, routes: [{}, ahead, {}, ahead, ahead] }), true);
  assert.match(fileText("components/ui/index.tsx"), /if \([^\n]*otherTabOpened\(opened\)\) return false;/);
});

test("S-276: the answer on the case is the chosen one when its question is reopened", () => {
  // Synthetic case.
  const draft: ProcedureCase = {
    kind: "procedure", caseId: "G-7K3Q9", date: "2026-12-12", yearInProgram: 1, ageBand: "12 to <65 years",
    site: "Main OR", attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General", "Spinal"],
    lifeThreatening: "None", difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [],
  };
  const gas = (patch: Partial<ProcedureCase> = {}) =>
    newCase("case-1", { ...draft, ...patch } as AcgmeCase, "manual", "x", new Date("2026-12-13T12:00:00Z"));
  assert.deepEqual(reopenQuestion(gas(), "asa")?.picked, ["2"]);
  assert.deepEqual(reopenQuestion(gas(), "date", { today: "2026-12-13" })?.picked, ["2026-12-12"], "the date, not its words");
  assert.deepEqual(reopenQuestion(gas(), "anesthesia")?.picked, ["General", "Spinal"], "several answers, as before");
  // Only an answer the card shows can be the chosen one.
  assert.equal(reopenQuestion(gas({ asa: 0 as never }), "asa")?.picked, undefined);
  // A field the case still asks for holds only the form's placeholder: no answer is chosen and none is named.
  const asks = [
    { field: "asa" as const, question: "ASA class?", options: ["1", "2", "3", "4", "5"] },
    { field: "ageBand" as const, question: "Age?", options: ["12 to <65 years", "≥65 years"] },
  ];
  for (const field of ["asa", "ageBand"] as const) {
    assert.ok(reopenQuestion(gas(), field)?.picked, field);
    const open = reopenQuestion({ ...gas(), asks }, field);
    assert.equal(open?.picked, undefined, `${field} still asked`);
    assert.doesNotMatch(open?.hint ?? "", /Now:/, field);
  }
});

// C3.6a (T-C3.6), table procedure: was `useSettled(nativeSheet)`, so a native sheet took the second tap of a double one. Every
// sheet waits now but Start a case, which says so (atOnce); the footer has its own wait, each time it appears (S-887).
test("S-313: a sheet waits before it takes a tap; Crisis in its bar does not", () => {
  const sheet = fileText("features/CaseEditorSheet.tsx");
  assert.match(sheet, /const settled = useSettled\(atOnce\);/);
  const footer = fileText("features/SheetFooter.tsx");
  assert.match(footer, /const settled = useSettled\(atOnce\);/);
  assert.match(footer, /pointerEvents=\{settled \? "auto" : "none"\}/);
  assert.equal(sheet.match(/pointerEvents=\{busy \|\| confirm \|\| !settled \? "none" : "auto"\}/g)?.length, 2, "the body of both");
  assert.equal(sheet.match(/\bsettled\b/g)?.length, 3, "the bar with Cancel and Crisis does not read it");
  assert.match(fileText("features/useSettled.ts"), /setTimeout\(\(\) => setSettled\(true\), BOUNCE_MS\)/);
});

test("S-316: a refused Calculate is scrolled into view above the iOS tab bar, at once under Reduce Motion", () => {
  assert.match(
    fileText("app/(tabs)/or/crisis/[protocolId].tsx"),
    /\{refused \? <Refused key=\{bolus\.tries\} reason=\{refused\} \/> : null\}/,
    "a new key each time, so the same reason twice is shown twice",
  );
  const refused = fileText("features/Refused.tsx");
  assert.match(refused, /reveal\(box\.current\);\s+const letGo = setTimeout\(\(\) => reveal\(null\), 500\);/);
  const kit = fileText("components/ui/index.tsx");
  assert.match(kit, /under: footer \|\| inJsTabs \? 0 : Math\.max\(0, insets\.bottom - keyboard\),\s+animated: Platform\.OS === "ios" && !reduced,/);
  assert.match(kit, /const sh = height - band\.current\.under;/);
  assert.match(kit, /scroll\.scrollTo\(\{ y: [^}]*, animated: band\.current\.animated \}\);/);
});

test("S-318: a v1.0.0 crisis page names an event it opened with above the steps, one started here under them, and a tick keeps the step's icon in place", () => {
  const page = fileText("app/appstore/crisis/[protocolId].tsx");
  assert.match(page, /const \[openedAt\] = useState\(Date\.now\);\s+const resumed = startedAt !== undefined && startedAt < openedAt;/);
  const steps = page.indexOf("protocol.steps.map(");
  const above = page.indexOf("<EarlierV1Event protocol={protocol.id} startedAt={resumed ? startedAt : undefined} onCleared={forgetFailures} />");
  const under = page.indexOf("{startedAt !== undefined && !resumed && <Text style={styles.started}>");
  assert.ok(above > 0 && above < steps && steps < under && under < page.indexOf("<V1CrisisEvent"));
  assert.equal(page.match(/style=\{styles\.started\}/g)?.length, 1);
  const event = fileText("features/V1CrisisEvent.tsx");
  assert.match(event, /\{earlier \? "Earlier event, started" : "Closed the event started"\} \{startedTitle\(start\)\}/);
  assert.match(event, /title=\{earlier \? "Start a new event" : "Undo new event"\}\s+subtle\s+once\s/, "a bounce does not undo it");
  // One unconfirmed tap closes only the event the page opened on; Undo never replaces a saved one, and forgets it after.
  assert.match(event, /const earlier = startedAt !== undefined;\s+const begun = !earlier && !!now;/);
  assert.match(event, /disabled=\{begun\}\s+onPress=\{earlier \? startNew : undo\}/);
  assert.match(event, /v\.some\(\(s\) => s\.protocol === protocol\) \? v : \[\.\.\.v, closed\]\)\)\.then\(\s+\(\) => \{\s+setClosed\(null\);/);
  assert.match(page, /\{step\.isCritical && \(\s+<AlertCircle size=\{18\} color=\{isDone \? 'transparent' : Colors\.emergency\}/);
  assert.match(page, /<\/Pressable>[\s\S]{0,120}\{failure\[step\.id\] \? \(/, "a refused tick is said under its own step");
});

test("S-280: on the web the control that opened the drawn sheet gets focus back, and Case done stays on the page for it", () => {
  const sheet = fileText("features/CaseEditorSheet.tsx");
  assert.match(sheet, /const \[opener\] = useState\(\(\) => webPage\(\)\?\.activeElement\);/);
  assert.match(sheet, /if \(left && opener\?\.isConnected\) opener\.focus\?\.\(\{ preventScroll: true \}\);/);
  assert.match(sheet, /const webPage = \(\) =>\s+Platform\.OS === "web"/);
  assert.doesNotMatch(fileText("features/case/CasePage.tsx") + fileText("features/case/CasePrep.tsx"), /\{!logging \?/);
});
