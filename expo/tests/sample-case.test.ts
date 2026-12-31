/**
 * U3.7 (S-083): the welcome sample is excluded at every data source. Each test puts a synthetic sample beside a real
 * case ({...case, sample: true}); the old predicates counted or listed the sample, so each test failed before U3.7.
 * Synthetic data only: made-up procedure labels, "Main OR", "Attending A", and the sample's own placeholder staff.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import type { GasCase } from "../content/caseWorkspace";
import { caseStaff, isGasCases } from "../content/caseWorkspace";
import {
  countsTowardProgress,
  deriveRequirements,
  notCountedLine,
  notCountedYet,
} from "../content/cases";
import { canFileNow, readyToFile } from "../content/acgme/batch";
import { logGroups, toLogThroughToday } from "../content/caseNow";
import { shiftReminder } from "../content/shiftReminder";
import { submitAllQueue } from "../content/acgme/filingRun";
import { filingReminder, showOnToday } from "../content/acgme/filingReminder";
import {
  defaultsFrom,
  draftFromCase,
  isAcgmeCases,
  knownValues,
  mostRecent,
  quickRepeat,
  repeatSource,
  staffNames,
  templateFromCase,
} from "../content/acgme/quickLog";
import {
  acgmeCasesCsv,
  acgmeCasesJson,
  credentialingHtml,
} from "../content/acgme/exportCases";
import { workspaceJson } from "../content/workspaceBackup";
import { weeklyReview } from "../content/weeklyReview";
import { loggedThisWeek, toFinish } from "../content/todayCases";
import { isToFinish } from "../features/log/toFinish";
import { wrapUpCases } from "../features/log/wrapUpModel";
import { countLine } from "../features/log/logView";
import {
  asReal,
  dropSamplesOnRealLog,
  isSample,
  realLogged,
  SAMPLE_ATTENDING,
  SAMPLE_LOGGED,
  SAMPLE_ROW,
  SAMPLE_SITE,
  sampleLoggedMessage,
  withoutSamples,
} from "../content/sample";
import { asSamplePlan } from "../content/welcomeDemo";
import { Store, type KeyValue } from "../services/store";
import { casesOver } from "../services/caseChange";
import { removeSamples, watchSamples } from "../services/data";
import { statusWord } from "../features/case/caseStatus";
import { textOf } from "./helpers/source";

const TODAY = "2026-12-16"; // a Wednesday
const real: ProcedureCase = {
  kind: "procedure",
  caseId: "G-RRRR2",
  date: "2026-12-15",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["Spinal"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
  procedure: "Synthetic knee case",
};
// Complete, dated today, and it would count toward a minimum (epidural) if it were real.
const sample: ProcedureCase = {
  ...real,
  caseId: "G-SSSS2",
  date: TODAY,
  site: SAMPLE_SITE,
  attending: SAMPLE_ATTENDING,
  anesthesia: ["Epidural"],
  procedure: "Synthetic sample case",
  sample: true,
};
const both: AcgmeCase[] = [real, sample];
const gas = (draft: AcgmeCase, extra: Partial<GasCase> = {}): GasCase => ({
  id: `case-${draft.caseId}`,
  createdAt: `${draft.date}T08:00:00.000Z`,
  updatedAt: `${draft.date}T08:00:00.000Z`,
  setupIds: [],
  draft,
  checklist: [],
  history: [],
  status: "done",
  ...extra,
});
const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8");

test("U3.7: the flag is stored only as true, and the case record inherits the check", () => {
  assert.equal(isAcgmeCases(both), true);
  assert.equal(isAcgmeCases([{ ...real, sample: false }]), false);
  assert.equal(isAcgmeCases([{ ...real, sample: "yes" }]), false);
  assert.equal(isGasCases([gas(sample)]), true);
  assert.equal(isGasCases([gas({ ...sample, sample: 1 } as unknown as AcgmeCase)]), false);
  assert.equal(isSample(sample), true);
  assert.equal(isSample(real), false);
  assert.deepEqual(withoutSamples(both), [real]);
  const none = [real];
  assert.equal(withoutSamples(none), none, "the same array when there is no sample");
  assert.equal(isSample(asReal(sample)), false);
});

test("U3.7 Progress: the sample never counts, and is not in the 'doesn't count yet' line (D-88 unchanged)", () => {
  assert.equal(countsTowardProgress(sample), false);
  assert.equal(countsTowardProgress(real), true);
  const epidural = (list: AcgmeCase[]) =>
    deriveRequirements([], list).find((r) => r.ruleId === "epidural")!.completed;
  assert.equal(epidural([sample]), 0);
  assert.deepEqual(deriveRequirements([], both), deriveRequirements([], [real]));
  // An unfinished sample is not "a saved case that doesn't count yet".
  const owing = { ...sample, site: "" };
  assert.equal(notCountedYet([real, owing]).count, 0);
  assert.equal(notCountedLine(notCountedYet([real, owing])), "");
});

test("U3.7 To finish: the Log tab's row and both parts of Today's list skip the sample", () => {
  const owing: AcgmeCase = { ...sample, site: "", reconcile: ["Finish: Site"] };
  assert.equal(isToFinish(owing), false);
  assert.equal(isToFinish({ ...owing, sample: undefined }), true, "the same case, real, is to finish");
  // Log part: a log entry that owes a field. Case part: a case record logged with a field still owed.
  const list = toFinish([gas(owing, { status: "done" })], [real, owing]);
  assert.deepEqual(list, []);
});

// Review fix: one test per exclusion, so each fails under its own name on the code before U3.7.
test("U3.7 Ready to file: never the sample", () => {
  assert.deepEqual(readyToFile(both, {}).map((c) => c.caseId), [real.caseId]);
  assert.equal(readyToFile([sample], {}).length, 0);
});

test("U3.7 File now: never offered for the sample", () => {
  // U3.3 moved File now onto canFileNow, which is readyToFile of the one saved case (content/acgme/batch.ts).
  assert.match(read("features", "log", "quickLogState.ts"), /canFileNow\(saved, filing\.data, reviews\)/);
  assert.equal(canFileNow(sample, {}, new Map()), false);
  assert.equal(canFileNow(real, {}, new Map()), true);
});

test("U3.7 Submit all: the sample is never queued", () => {
  // Submit all files the case on screen, then the ready ones: from a real case, the sample is never queued.
  const ready = readyToFile(both, {}).map((c) => c.caseId);
  assert.deepEqual(submitAllQueue(real.caseId, ready), [real.caseId]);
});

test("U3.7 badge and reminder: the Log badge, the filing reminder and its Today card never count the sample", () => {
  // The native tab badge is readyToFile(...).length (tests/shell.test.ts pins the call): only the sample gives 0.
  assert.match(read("components", "shell", "NativeShellTabs.ios.tsx"), /readyToFile\(cases\.data, filing\.data, reviews\)\.length/);
  assert.equal(readyToFile([sample], {}, new Map()).length, 0);
  assert.equal(readyToFile(both, {}, new Map()).length, 1);
  assert.equal(filingReminder([sample], {}), null);
  assert.equal(filingReminder(both, {})?.ready, 1);
  assert.equal(showOnToday([sample], {}, new Date(2026, 11, 20, 12)), false, "a Sunday, and only the sample");
});

test("U3.7 filing screen: a sample is refused before the ACGME tab and Submit (Submit all puts it first otherwise)", () => {
  const src = read("app", "file", "[id].tsx");
  const missing = src.indexOf("if (!c)\n");
  const guard = src.indexOf("if (isSample(c))");
  assert.ok(missing > 0 && guard > missing, "right after the missing-case return");
  const block = src.slice(guard, src.indexOf(");\n", guard));
  assert.match(block, /A sample case can&apos;t be filed\./);
  assert.doesNotMatch(block, /AcgmeTab|Submit|submit/);
  // Nothing that fills, submits or starts a run comes before the guard.
  for (const later of ["const submit = async", "<AcgmeTab\n", "startAll(", "const complete = caseProblems(c)"])
    assert.ok(src.indexOf(later) > guard, `${later} after the sample guard`);
  // submitAllQueue alone would put a sample on screen first: the guard is the stop.
  assert.equal(submitAllQueue(sample.caseId, [real.caseId])[0], sample.caseId);
});

test("U3.7 export: CSV, JSON backup and the printable summary leave the sample out", () => {
  const csv = acgmeCasesCsv(both, true);
  assert.match(csv, /G-RRRR2/);
  assert.doesNotMatch(csv, /G-SSSS2|Sample site/);
  const json = JSON.parse(acgmeCasesJson(both, new Date("2026-12-16T12:00:00Z")));
  assert.deepEqual(json.cases.map((c: AcgmeCase) => c.caseId), [real.caseId]);
  const html = credentialingHtml(both, deriveRequirements([], both), new Date("2026-12-16T12:00:00Z"));
  // C3.6d (S-888, 93), table procedure: was "1 cases".
  assert.match(html, /<p>1 case logged in Gas/);
  assert.doesNotMatch(html, /G-SSSS2|Sample attending/);
  // The screens count and check what they export.
  // C3.6d (S-888, 93), table procedure: was `${withoutSamples(cases).length} cases.`, which said "1 cases."
  assert.match(read("features", "ExportCases.tsx"), /\$\{counted\(withoutSamples\(cases\)\.length, "case"\)\}\./);
  assert.match(read("features", "LogNotices.tsx"), /yearMismatches\(withoutSamples\(cases\), residency\)/);
});

test("U3.7 backup: the workspace backup leaves the sample's case record out", () => {
  const out = JSON.parse(
    workspaceJson([gas(real), gas(sample)], [], [], new Date("2026-12-16T12:00:00Z")),
  );
  assert.deepEqual(out.cases.map((c: GasCase) => c.draft.caseId), [real.caseId]);
});

test("U3.7 recap: the weekly review, Today's week count and the day wrap-up skip the sample", () => {
  const thisWeekReal = { ...real, date: TODAY, caseId: "G-RRRR3" };
  const lastWeekSample = { ...sample, caseId: "G-SSSS3", date: "2026-12-09" };
  const r = weeklyReview(
    [thisWeekReal, sample, lastWeekSample],
    [gas(sample), gas({ ...sample, caseId: "G-SSSS4", date: "2026-12-18" }, { status: "planned" })],
    null,
    TODAY,
  );
  assert.equal(r.logged, 1);
  assert.equal(r.lastWeek, 0);
  assert.equal(r.byDay.find((d) => d.date === TODAY)?.n, 1);
  assert.equal(r.readyToFile, 1);
  assert.equal(r.firstReady, thisWeekReal.caseId);
  assert.deepEqual(r.notFiled, { total: 1, ready: 1, submitted: 0, incomplete: 0, waiting: 0 });
  assert.deepEqual(r.toFinish, []);
  assert.deepEqual(r.upcoming, []);
  assert.equal(loggedThisWeek([thisWeekReal, sample], TODAY), 1);
  // Today's week card reads todayView with the sample left out.
  assert.match(textOf("app/(tabs)/today/index.tsx").replace(/\s+/g, " "), /todayView\(\{ work, log: withoutSamples\(log\), filing, today, acgme \}\)/);
  // The wrap-up offers today's cases that are not logged: never the sample's.
  const unlogged = gas(sample, { status: "prepared" });
  const mine = gas({ ...real, date: TODAY, caseId: "G-RRRR4" }, { status: "prepared" });
  assert.deepEqual(wrapUpCases([unlogged, mine], TODAY).map((c) => c.id), [mine.id]);
});

test("U3.7 leak guard: the sample's site and attending never prefill, suggest or protect a real case", () => {
  // Only the sample is logged: the first real case starts from the onboarding answers, not from the sample.
  const d = defaultsFrom([sample], TODAY, "Home OR", "", "Attending H");
  assert.equal(d.site, "Home OR");
  assert.equal(d.attending, "Attending H");
  assert.equal(defaultsFrom([sample], TODAY).attending, "");
  assert.equal(mostRecent([real, sample])?.caseId, real.caseId);
  assert.equal(quickRepeat([sample], TODAY), undefined, "no Repeat last from the sample");
  assert.deepEqual(staffNames([real, sample]), ["Attending A"]);
  assert.deepEqual(knownValues([real, sample], "site"), ["Main OR"]);
  assert.deepEqual(knownValues([real, sample], "attending"), ["Attending A"]);
  assert.deepEqual(caseStaff([gas(real), gas(sample)], []), ["Attending A"]);
  // A copy or a template made from the sample is the resident's own.
  assert.equal("sample" in draftFromCase(sample, TODAY), false);
  assert.equal("sample" in templateFromCase(sample).body, false);
});

test("U3.7 count line: a sample-only save shows what a real case would move, marked Sample:", () => {
  const line = countLine([], [], [sample], {});
  assert.ok(line?.startsWith("Sample: "), String(line));
  assert.match(line!, /^Sample: Epidural anesthesia 0 → 1 of \d+$/);
  assert.doesNotMatch(line!, /Suggested|In your Gas log/);
  // A sample that would count toward nothing has no count line, as a real case like it has none.
  const general = { ...sample, anesthesia: ["General" as const] };
  assert.equal(countLine([], [], [general], {}), null);
  assert.equal(countLine([], [], [asReal(general)], {}), null);
  // A real case logged beside the sample counts as before, and the sample adds nothing to it.
  assert.equal(countLine([], [sample], [sample, real], {}), countLine([], [], [real], {}));
  assert.match(countLine([], [sample], [sample, real], {})!, /^In your Gas log: Spinal anesthesia 0 → 1/);
  // The case page gives the sample its own note, never the log sheet's filing words; a count line, when there is one,
  // follows it as what a real case like it would move. The note names the sample once. Review fix (copy): it is short,
  // and "never counted, never filed" is said only in the row under the title.
  assert.equal(SAMPLE_LOGGED, "Sample logged.");
  assert.equal(sampleLoggedMessage("Logged. Ready to file with File all ready."), SAMPLE_LOGGED);
  assert.equal(
    sampleLoggedMessage(`Logged. Ready to file with File all ready. ${line}.`),
    `${SAMPLE_LOGGED} A real case like it would move ${line!.slice("Sample: ".length)}.`,
  );
  for (const m of [SAMPLE_LOGGED, sampleLoggedMessage(`Logged. ${line}.`)]) {
    assert.equal(m.match(/sample/gi)?.length, 1, m);
    assert.doesNotMatch(m, /a case like this|Ready to file|Suggested|never counted|never filed/);
  }
  // Review fix (copy): the title line under a logged sample says "Logged", not "Sample" again, and never Ready to file.
  assert.equal(statusWord(gas(sample, { loggedAt: "2026-12-16T09:00:00.000Z", status: "ready" })), "Logged");
});

test("U3.7 removal: the first real log takes the sample out of both stores; Dismiss sample does too", async () => {
  assert.deepEqual(dropSamplesOnRealLog([sample], [sample, real]), [real]);
  const only = [sample];
  assert.equal(dropSamplesOnRealLog([], only), only, "the sample alone stays");
  const kv = (): KeyValue => {
    const m = new Map<string, string>();
    return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v) };
  };
  const phone = kv();
  const log = new Store<AcgmeCase[]>(phone, "log", [], isAcgmeCases);
  const work = new Store<GasCase[]>(phone, "work", [], isGasCases);
  const cases = casesOver({ pages: work, log });
  const stop = watchSamples(log, cases);
  await log.update(() => [sample]);
  await work.update(() => [gas(sample, { loggedAt: "2026-12-16T09:00:00.000Z" }), gas(real, { status: "planned" })]);
  assert.equal(log.snapshot().data.length, 1, "the sample alone is kept");
  await log.update((v) => [...v, real]);
  // The watcher's write queues behind this one; wait for the cases' queue.
  await cases.change((v) => ({ next: v, result: undefined }));
  assert.deepEqual(log.snapshot().data.map((c) => c.caseId), [real.caseId]);
  assert.deepEqual(work.snapshot().data.map((c) => c.draft.caseId), [real.caseId]);
  stop();
  // Dismiss sample: the same removal, from the sample's case page.
  await log.update(() => [sample]);
  await work.update(() => [gas(sample)]);
  await removeSamples(cases);
  assert.deepEqual(log.snapshot().data, []);
  assert.deepEqual(work.snapshot().data, []);
  // The page's one sample row under the title holds Dismiss; the Logged section no longer repeats it (review fix).
  const row = read("features", "case", "SampleRow.tsx");
  assert.match(row, /accessibilityLabel="Dismiss sample"[\s\S]{0,400}await removeSamples\(\);\s*router\.replace\("\/"\);/);
  assert.match(row, />Dismiss<\/Text>/);
  // The app-wide watcher is subscribed once, in services/data.ts (LogFlow and QuickLog unchanged).
  assert.match(read("services", "data.ts"), /\nwatchSamples\(\);\n/);
});

test("U3.7 demo path: only the sample build is flagged, with synthetic staff and an ACGME age band", () => {
  const planned = asSamplePlan({ draft: { ...real, ageBand: "12 to <65 years" }, unconfirmed: ["ageBand", "asa"] });
  assert.equal(planned.draft.sample, true);
  assert.equal(planned.draft.site, SAMPLE_SITE);
  assert.equal(planned.draft.attending, SAMPLE_ATTENDING);
  assert.equal(planned.draft.ageBand, "12 to <65 years");
  assert.deepEqual(planned.unconfirmed, ["asa"]);
  assert.equal("unconfirmed" in asSamplePlan({ draft: real, unconfirmed: ["ageBand"] }), false);
  const src = read("features", "capture", "CaptureSheet.tsx");
  assert.match(src, /const plan = demo \? asSamplePlan\(planned\) : planned;/);
  assert.equal((src.match(/asSamplePlan\(/g) ?? []).length, 1);
});

test("U3.7 review: the sample says what it is once, in one row under the title, in the same words everywhere", () => {
  // One wording for the row, the logged note and the welcome card's promise (review fix, copy).
  assert.equal(SAMPLE_ROW, "Sample case: never counted, never filed");
  // Review fix (copy): the logged note does not repeat the row's words.
  assert.ok(!SAMPLE_LOGGED.includes("never counted, never filed"));
  const page = read("features", "case", "CasePage.tsx").replace(/\s+/g, " ");
  // The row sits right under the title's meta line, before the stage control and the tools.
  // C2.R (S-863 item 2), table procedure: was `{view.header.join(" · ")}`; the same line, now drawn by FactLine.
  const header = page.indexOf('<FactLine facts={view.header} />');
  const row = page.indexOf("<SampleRow c={c} />");
  assert.ok(header > 0 && row > header && row < page.indexOf("{place === \"or\" ? null : stageRow}"), "row under the title");
  assert.match(page, /import \{ SampleRow \} from "\.\/SampleRow";/);
  const rowFile = read("features", "case", "SampleRow.tsx");
  const rowSrc = rowFile.slice(rowFile.indexOf("export function SampleRow("));
  // Slate only (D-60: no purple, no red), with the info icon; Dismiss is a text action, not a full-width bar.
  assert.match(rowSrc, /const slate = t\.tones\.slate;/);
  assert.match(rowSrc, /<Icon name="info" color=\{slate\.ink\}/);
  assert.doesNotMatch(rowSrc, /purple|rose|danger|<Button|AsyncButton/);
  assert.match(rowSrc, /\{SAMPLE_ROW\}/);
  // Rebased on U3.3: the Log area keeps its one return, list and sheet (tests/log-flow.test.ts), so a logged sample
  // keeps its folds (Add to this case, History and delete). It never reads "ready to file", and the sheet's message
  // for it never speaks of filing; Dismiss and the explanation stay in the row.
  const body = read("features", "case", "FinishCase.tsx");
  const flatBody = body.replace(/\s+/g, " ");
  assert.match(flatBody, /const sample = isSample\(c\.draft\);/);
  assert.match(flatBody, /\{!acgme \|\| sample \? "In your case log\." : missing\.length/);
  // C2.4 (T-C2.4), table procedure: was `setMessage(sample ? … : message)`; what a case still needs now also stays.
  assert.match(flatBody, /if \(message\) setMessage\(sample \? sampleLoggedMessage\(message\) : message, undefined, false, message\.includes\("Still needs:"\)\);/);
  assert.doesNotMatch(body, /Dismiss sample|never counts toward your minimums|never goes to ACGME|export function SampleRow/);
  // The welcome card promises what the unit does, not "Delete it afterwards": the sample never counts, and Dismiss or
  // a real case removes it.
  const card = read("features", "welcome", "WelcomeDemo.tsx").replace(/\s+/g, " ");
  // Fix pass 2 (copy): two short sentences, two lines at 375 pt: made up, never counts, and both ways it goes.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
  assert.match(card, /<Txt muted role="body"> See a made-up case that never counts\. Dismiss it or log a real one and it goes\. <\/Txt>/);
  assert.doesNotMatch(card, /removes the sample|Dismiss on that page/);
  assert.match(card, /title="Try the sample note"/);
  assert.doesNotMatch(card, /Delete it afterwards|Tap Build and/);
});

test("U3.7 review fix, Repeat: a Repeat of the sample copies nothing, and its row offers no Repeat", () => {
  // CaseList's Repeat button and swipe push ?repeat=<caseId>; the old repeatSource found the sample by ID, and
  // draftFromCase kept its synthetic site and attending, so a complete real case came out of it.
  assert.equal(repeatSource(sample.caseId, both), undefined);
  assert.equal(repeatSource(real.caseId, both)?.caseId, real.caseId);
  assert.equal(repeatSource("last", [sample]), undefined);
  const list = read("features", "CaseList.tsx").replace(/\s+/g, " ");
  assert.match(list, /right=\{isSample\(c\) \? undefined : \{ label: "Repeat", onAction: \(\) => repeat\(c\) \}\}/);
  assert.match(list, /\{isSample\(c\) \? null : \( <Button title=\{`Repeat \$\{c\.caseId\}`\}/);
});

test("U3.7 review fix, Log tab list: the sample's row offers no filing and says what it is", async () => {
  // U3.5 (S-007): every Logged row is a case card whose words come from loggedCard; the per-row File and Finish
  // buttons are gone, so the sample's line is the card's next line, whatever its filing state or preparation.
  const { loggedCard, openTarget } = await import("../features/log/logListsModel");
  for (const status of [undefined, "draft", "ready", "submitted", "filed", "changed"] as const)
    for (const preparing of [false, true]) {
      const card = loggedCard(sample, status, preparing, true);
      assert.equal(card.next, SAMPLE_ROW, `the sample's row says what it is (${status}, ${preparing})`);
      assert.equal(card.stage, "planned", "no filing rail");
    }
  assert.notEqual(openTarget(sample, { status: undefined }, true, true)?.to, "file", "a tap never opens filing");
  const list = read("features", "CaseList.tsx").replace(/\s+/g, " ");
  assert.match(list, /const card = loggedCard\(c, f\?\.status, !!f\?\.preparation, !!f\);/);
  assert.match(list, /next=\{card\.next\}/);
  assert.doesNotMatch(list, /`File \$\{c\.caseId\} to ACGME`|`Finish \$\{c\.caseId\} in preparation`/, "no per-row File or Finish button");
  // S-176: "Logged (N)" leaves the sample out, as every other count does, and waits for the case log; the sample's row
  // itself says it is never counted (tests/design-review-fixes.test.ts pins the title).
});

test("U3.7 review fix, log sheet: Log and file now is never offered for the sample", () => {
  // LogFlow offers it only when canFileNow; the sample is never in Ready to file.
  assert.equal(canFileNow(sample, {}, new Map()), false);
  assert.equal(canFileNow(real, {}, new Map()), true);
  assert.match(read("features", "LogFlow.tsx"), /canFileNow\(c\.draft, filings\.data, reviews\)/);
});

test("U3.7 review fix, cases to log: Today's Log all button and the end-of-shift reminder skip a built sample", () => {
  // A sample built and never logged sits only in the cases; dated today, it was counted as a case to log.
  const built = gas({ ...sample, date: TODAY }, { status: "planned" });
  const own = gas({ ...real, date: TODAY }, { status: "planned" });
  assert.deepEqual(toLogThroughToday([built, own], TODAY).map((c) => c.id), [own.id]);
  assert.deepEqual(logGroups([built], TODAY), { today: [], earlier: [] });
  assert.equal(shiftReminder([built], new Date(2026, 11, 16, 9), 17), null);
  assert.equal(shiftReminder([built, own], new Date(2026, 11, 16, 9), 17)?.title, "1 case to log");
});

test("U3.7 review fix, removal: the first real log also removes a sample that was built and never logged", async () => {
  assert.equal(realLogged([], [real]), true);
  assert.equal(realLogged([], [sample]), false, "logging the sample is not a real log");
  assert.equal(realLogged([real], [real, sample]), false);
  const kv = (): KeyValue => {
    const m = new Map<string, string>();
    return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v) };
  };
  const phone = kv();
  const log = new Store<AcgmeCase[]>(phone, "log", [], isAcgmeCases);
  const work = new Store<GasCase[]>(phone, "work", [], isGasCases);
  await log.load();
  const cases = casesOver({ pages: work, log });
  const stop = watchSamples(log, cases);
  // Try the sample note, Build: the sample is in the cases only.
  await work.update(() => [gas(sample, { status: "planned" })]);
  // A real case is logged from another path (Quick Log, paste a plan).
  await log.update(() => [real]);
  await cases.change((v) => ({ next: v, result: undefined }));
  assert.deepEqual(work.snapshot().data, []);
  assert.deepEqual(log.snapshot().data.map((c) => c.caseId), [real.caseId]);
  stop();
  // A store with no sample is not rewritten by the removal (its one-step backup keeps the last real change).
  let writes = 0;
  const counting: KeyValue = { getItem: async () => null, setItem: async () => void (writes += 1) };
  const quiet = new Store<AcgmeCase[]>(counting, "quiet", [], isAcgmeCases);
  await removeSamples(casesOver({ pages: new Store<GasCase[]>(kv(), "w2", [], isGasCases), log: quiet }));
  assert.equal(writes, 0);
});
