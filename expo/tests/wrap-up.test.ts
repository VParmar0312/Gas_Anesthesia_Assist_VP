// S-007, F09: the day wrap-up (packet 007). Synthetic cases only (D-07).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { logCases } from "../content/caseNow";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { logQuestions } from "../content/logQuestions";
import {
  wrapUpCards,
  wrapUpCases,
  wrapUpDays,
  wrapUpFooter,
  wrapUpHeader,
  wrapUpLeft,
  wrapUpOpen,
  wrapUpOwing,
  wrapUpPlan,
  wrapUpSaid,
  wrapUpSections,
  wrapUpSummary,
  wrapUpFolded,
  wrapUpReopenAfter,
  wrapUpToggle,
  wrapUpIncludable,
  wrapUpFinishHref,
  wrapUpTypes,
  type WrapAnswer,
} from "../features/log/wrapUpModel";
import { toFinish } from "../content/todayCases";
import { anesthesiaTypes, procedureCategories } from "../content/acgme/caseModel";

const now = new Date("2027-01-10T22:00:00Z");
const today = "2027-01-10";
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-22222",
  date: today,
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
let n = 0;
const gas = (patch: Partial<ProcedureCase>, at = now): GasCase => {
  n += 1;
  return newCase(
    `case-${n}`,
    { ...complete, caseId: `G-2222${n + 2}`, ...patch } as AcgmeCase,
    "manual",
    "x",
    new Date(at.getTime() + n * 1000),
  );
};
const context = { attendings: ["Attending A", "Attending B"] };

test("S-007 F09: three cases with one question each are all logged in 3 answers + Log all (4 taps ≤ 5)", () => {
  const day = [
    gas({ ageBand: "" as never }),
    gas({ asa: 0 as never }),
    gas({ attending: "" }),
  ];
  const cases = wrapUpCases(day, today);
  const cards = wrapUpCards(cases, context);
  assert.equal(cards.length, 3);
  assert.ok(cards.every((c) => c.open === 1 && c.question));
  // One tap per card: the first offered choice (Gas suggests nothing it was not given).
  const answers: Record<string, WrapAnswer> = {};
  let taps = 0;
  for (const card of cards) {
    answers[card.id] = {
      field: card.question!.field,
      values: [card.question!.options[0]],
    };
    taps += 1;
  }
  const plan = wrapUpPlan(cases, answers, now);
  taps += 1; // Log all (3)
  assert.deepEqual(
    plan.ready,
    cases.map((c) => c.id),
  );
  assert.deepEqual(plan.skipped, []);
  assert.ok(taps <= 5, `${taps} taps`);
  const logged = logCases(plan.cases, [], plan.ready, now);
  assert.equal(logged.log.length, 3);
  assert.deepEqual(logged.owed, []);
});

test("S-007 F09: a case with two questions, or an unanswered one, is skipped and named, never guessed", () => {
  const two = gas({ ageBand: "" as never, asa: 0 as never });
  const unanswered = gas({ attending: "" });
  const fine = gas({});
  const cards = wrapUpCards([two, unanswered, fine], context);
  assert.equal(cards[0].open, 2);
  assert.equal(cards[2].question, undefined);
  const plan = wrapUpPlan(
    [two, unanswered, fine],
    { [two.id]: { field: "ageBand", values: ["12 to <65 years"] } },
    now,
  );
  assert.deepEqual(plan.ready, [fine.id]);
  assert.deepEqual(plan.skipped, [two.id, unanswered.id]);
});

test("S-007 F09: only today's cases not yet logged or filed are in the wrap-up, in the order they were done", () => {
  const a = gas({});
  const yesterday = gas({ date: "2027-01-09" });
  const logged = { ...gas({}), loggedAt: now.toISOString() };
  const filed = { ...gas({}), filedAt: now.toISOString() };
  const b = gas({});
  assert.deepEqual(
    wrapUpCases([b, filed, logged, yesterday, a], today).map((c) => c.id),
    [a.id, b.id],
  );
});

test("S-007 F09: a value the ACGME form refuses leaves the case to finish", () => {
  const c = gas({ asa: 0 as never });
  const plan = wrapUpPlan(
    [c],
    { [c.id]: { field: "asa", values: ["9"] } },
    now,
  );
  assert.deepEqual(plan.ready, []);
  assert.deepEqual(plan.skipped, [c.id]);
});

// U3.6 (K-23a): every open day in one scrolling list, a section per day. Synthetic cases only (D-07).
const yesterday = "2027-01-09";
const twoDaysAgo = "2027-01-08";
const tomorrow = "2027-01-11";
const withSites = { ...context, sites: ["Main OR", "Satellite OR"] };
// A valid Gas label for each (gas() above outgrows five characters after its seventh case).
let m = 0;
const g6 = (patch: Partial<ProcedureCase>) => {
  m += 1;
  return gas({ caseId: `G-3AAA${"ABCDEFGHJKLMNPQRSTUVWXYZ"[m]}`, ...patch });
};
const wrapSrc = () =>
  readFileSync(join(__dirname, "..", "features/log/WrapUp.tsx"), "utf8").replace(/\s+/g, " ");

test("U3.6 close test: five cases over three days are logged in 2 taps plus one per question (entry, answers, one Log)", () => {
  const all = [
    g6({ date: twoDaysAgo, ageBand: "" as never }),
    g6({ date: yesterday, asa: 0 as never, attending: "" }),
    g6({ date: yesterday, site: "" }),
    g6({ anesthesia: [] }),
    g6({ yearInProgram: 0 as never }),
  ];
  const sections = wrapUpSections(all, today, withSites);
  assert.deepEqual(
    sections.map(wrapUpHeader),
    ["Today · 2", "Yesterday · 2", "Fri 8 Jan · 1"],
    "one list, a section per day, newest first, named as the date chips name days",
  );
  // The sheet as WrapUp.tsx drives it: the entry opens one list holding every day's cards (no day to pick); each
  // question is one chip; one Log logs every answered case shown.
  let taps = 1; // Wrap up (5)
  const cards = sections.flatMap((s) => s.cards);
  assert.equal(cards.length, 5);
  const answers: Record<string, WrapAnswer[]> = {};
  let questions = 0;
  assert.equal(wrapUpOwing(cards, answers), 5);
  assert.deepEqual(wrapUpFooter(0, wrapUpLeft(cards, answers), 0, wrapUpOwing(cards, answers)), {
    note: "Answer 6 questions to log 5 cases.",
  });
  for (const card of cards)
    for (const q of card.questions) {
      assert.ok(q.options.length > 0, `${card.id} ${q.field} has a chip`);
      (answers[card.id] ??= []).push({ field: q.field, values: [q.options[0]] });
      taps += 1;
      questions += 1;
    }
  const plan = wrapUpPlan(wrapUpOpen(all, today), answers, now);
  assert.deepEqual(wrapUpFooter(plan.ready.length, wrapUpLeft(cards, answers)), { log: "Log 5 cases" });
  taps += 1; // Log 5 cases
  assert.deepEqual([...plan.ready].sort(), all.map((c) => c.id).sort(), "one Log covers the three days");
  assert.deepEqual(plan.skipped, []);
  // Fix pass: every answered case folds to its one row, the procedure then its answers in the order asked.
  assert.ok(cards.every((c) => wrapUpFolded(c.id, plan.ready, new Set())), "all five fold once answered");
  assert.deepEqual(
    cards.map((c) => wrapUpSummary(c, answers[c.id])),
    ["Case · General", "Case · Year 1", "Case · ASA 1 · Attending A", "Case · Main OR", "Case · <3 months"],
    "Today, Yesterday, then 8 Jan; a bare year names its field",
  );
  assert.equal(questions, 6, "1 + 2 + 1 + 1 + 1 questions");
  assert.equal(taps, 2 + questions, `${taps} taps: 2 + 1 per question`);
  const logged = logCases(plan.cases, [], plan.ready, now);
  assert.equal(logged.log.length, 5);
  assert.deepEqual(logged.owed, []);
  // The view: no day chips; the list is every section, and the one Log plans over every case shown.
  const src = wrapSrc();
  assert.doesNotMatch(src, /<Choice\b/, "no day chips");
  assert.match(src, /const plan = wrapUpPlan\(wrapUpOpen\(list, today\), answers, new Date\(\), included\);/);
  assert.match(src, /sections\.map\(\(s\) => \( <View key=\{s\.day\} style=\{\{ gap: 8 \}\}> <View accessibilityRole="header"> <Txt bold>\{wrapUpHeader\(s\)\}<\/Txt> <\/View> <RowGroup>\{s\.cards\.map\(card\)\}<\/RowGroup>/);
});

test("U3.6: a day with no open case has no section; with nothing open the sheet is one plain line and one action", () => {
  const logged = { ...g6({}), loggedAt: now.toISOString() };
  const filed = { ...g6({ date: twoDaysAgo }), filedAt: now.toISOString() };
  const open = g6({ date: yesterday });
  const undated = g6({ date: "" });
  assert.deepEqual(
    wrapUpDays([logged, filed, open, undated], today).map((d) => [d.label, d.count]),
    [["Yesterday", 1]],
    "Today (logged only), the filed day and an unset date have no section",
  );
  assert.deepEqual(wrapUpSections([logged, filed, undated], today), []);
  // No render harness: the view's empty list is pinned in its source.
  const src = wrapSrc();
  const empty = src.slice(src.indexOf("Nothing to wrap up."), src.indexOf("</CaseEditorSheet>"));
  assert.match(src, /<Txt muted size=\{15\}> Nothing to wrap up\. Cases you did and have not logged show here\. <\/Txt>/);
  // Rebase fix pass (CRITIC States): the empty list is the line alone; its one action is the bar's filled Log a case.
  assert.equal(empty.match(/<Button\b/g)?.length ?? 0, 0, "no button in the empty list");
  const footer = src.slice(src.indexOf("const footer ="), src.indexOf("const card ="));
  assert.match(footer, /\{empty \? \( <Button title="Log a case" hint="Closes the wrap-up and opens a sheet to type or paste the case\." onPress=/);
  assert.doesNotMatch(footer, /title="Log a case" subtle/, "filled: the empty sheet's one primary");
  assert.doesNotMatch(src, /<EmptyState\b/, "a plain empty state: no glyph above the line");
  assert.doesNotMatch(src, /on this day|this day/, "one empty line for the one list");
  // The bar: an error, the cases' footer, or (nothing open, once loaded) Log a case; while loading, none.
  assert.match(src, /const empty = storesLoaded && cards\.length === 0;/);
  assert.match(src, /const footer = failed \|\| cards\.length > 0 \|\| empty \? \(/);
  assert.match(src, /<CaseEditorSheet title="Wrap up" closeLabel="Close" nativeSheet=\{false\} busy=\{busy\} dirty=\{Object\.keys\(answers\)\.length > 0 \|\| included\.size > 0\}/);
  // Each answer chip names its case and question to VoiceOver.
  assert.match(src, /label=\{`\$\{c\.title\}: \$\{q\.question\} \$\{o\}`\}/);
});

test("U3.6: the empty state's Log a case closes the wrap-up before it opens the log sheet (no sheet over a sheet)", () => {
  const src = wrapSrc();
  assert.match(
    src,
    /onPress=\{\(\) => \{ (\/\/ [^}]*?)?next\.current = \{ pathname: "\/capture", params: \{ mode: "log" \} \}; setOpen\(false\); \}\}/,
  );
  assert.match(
    src,
    /useEffect\(\(\) => \{ const href = next\.current; if \(open \|\| !href\) return; next\.current = null; router\.push\(href\); \}, \[open, router\]\);/,
  );
  assert.equal(src.match(/router\.push\(/g)?.length, 1, "the one push waits for the sheet to close");
});

test("U3.6: the welcome sample never appears", () => {
  const sample = g6({ date: yesterday, sample: true } as Partial<ProcedureCase>);
  const todaySample = g6({ sample: true } as Partial<ProcedureCase>);
  const mine = g6({});
  const all = [sample, todaySample, mine];
  assert.deepEqual(wrapUpDays(all, today).map((d) => [d.day, d.count]), [[today, 1]]);
  assert.deepEqual(wrapUpCases(all, yesterday), []);
  assert.deepEqual(wrapUpOpen(all, today).map((c) => c.id), [mine.id]);
  assert.deepEqual(
    wrapUpSections(all, today, context).flatMap((s) => s.cards.map((c) => c.id)),
    [mine.id],
  );
});

test("U3.6: a case dated after today never appears (planned work is on Plan and OR)", () => {
  const planned = g6({ date: tomorrow });
  const later = g6({ date: "2027-02-01", attending: "" });
  const mine = g6({});
  const all = [planned, later, mine];
  assert.deepEqual(wrapUpDays(all, today).map((d) => d.day), [today]);
  assert.deepEqual(wrapUpOpen(all, today).map((c) => c.id), [mine.id]);
  assert.deepEqual(wrapUpSections([planned, later], today), [], "only planned cases: nothing to wrap up");
  // A planned case that owes nothing is never logged by the wrap-up's one Log.
  assert.deepEqual(wrapUpPlan(wrapUpOpen(all, today), {}, now).ready, [mine.id]);
  // The entry's count is the list's: the view counts the cards it shows.
  assert.match(wrapSrc(), /value=\{`\$\{cards\.length\}`\} numeral/);
});

test("U3.6: the footer always counts in its label; with nothing ready it is a plain line, not a disabled button", () => {
  assert.deepEqual(wrapUpFooter(1, 0), { log: "Log 1 case" });
  assert.deepEqual(wrapUpFooter(3, 2), { log: "Log 3 cases", note: "Answer 2 more questions to log the rest." });
  assert.deepEqual(wrapUpFooter(2, 1), { log: "Log 2 cases", note: "Answer 1 more question to log the rest." });
  assert.deepEqual(wrapUpFooter(0, 1, 0, 1), { note: "Answer 1 question to log 1 case." });
  assert.deepEqual(wrapUpFooter(0, 3, 0, 2), { note: "Answer 3 questions to log 2 cases." });
  assert.deepEqual(wrapUpFooter(0, 0), { note: "These cases need a detail typed in on their case page." });
  const src = wrapSrc();
  // The Log button is the sheet's one filled primary (no subtle), disabled only while a log runs.
  assert.match(src, /<Button title=\{foot\.log\} disabled=\{busy\}/);
  assert.doesNotMatch(src, /Log all/);
  assert.doesNotMatch(src, /disabled=\{busy \|\| !plan\.ready\.length\}/);
  // A chip question counts as left until it holds a value; a typed field with no known name is not counted.
  const site = g6({ site: "" });
  const two = g6({ asa: 0 as never, attending: "" });
  const cards = wrapUpCards([site, two], context);
  assert.equal(wrapUpLeft(cards, {}), 2, "asa and attending; the site has no chip");
  assert.equal(wrapUpLeft(cards, { [two.id]: [{ field: "asa", values: ["2"] }] }), 1);
  assert.equal(wrapUpLeft(cards, { [two.id]: [{ field: "asa", values: [] }] }), 2);
});

test("U3.6: no wrap-up question carries a Suggested mark (D-51), though the log question pre-selects the site", () => {
  const c = g6({ site: "" });
  assert.equal(logQuestions(c, withSites)[0].suggested, "Main OR", "the rules pick a site");
  const [card] = wrapUpCards([c], withSites);
  assert.equal(card.questions.length, 1);
  for (const q of [card.question!, ...card.questions]) {
    assert.ok(!("suggested" in q), `${q.field} has no suggested`);
    assert.ok(!("suggestedPicked" in q), `${q.field} has no suggestedPicked`);
  }
  assert.deepEqual(card.questions[0].options, ["Main OR", "Satellite OR"]);
});

test("U3.6: answers are applied in LOG_ORDER whatever order they were tapped in; a typed field with no known name is skipped", () => {
  const two = g6({ asa: 0 as never, attending: "" });
  const site = g6({ site: "" });
  const [card] = wrapUpCards([site], context);
  assert.deepEqual(card.questions.map((q) => [q.field, q.options]), [["site", []]], "no chip: nothing is guessed (D-22)");
  const answers = {
    [two.id]: [
      { field: "attending", values: ["Attending B"] },
      { field: "asa", values: ["3"] },
    ] as WrapAnswer[],
  };
  const plan = wrapUpPlan([two, site], answers, now);
  assert.deepEqual(plan.ready, [two.id]);
  assert.deepEqual(plan.skipped, [site.id]);
  const done = plan.cases[0].draft as ProcedureCase;
  assert.equal(done.asa, 3);
  assert.equal(done.attending, "Attending B");
});

test("U3.6: after a log the line says how many and where they are filed from", () => {
  assert.equal(wrapUpSaid(3, 0), "Logged 3. File them from Ready to file.");
  assert.equal(wrapUpSaid(2, 1), "Logged 2. File them from Ready to file. 1 case still needs a detail and stays in Wrap up.");
  assert.equal(wrapUpSaid(1, 3), "Logged 1. File them from Ready to file. 3 cases still need a detail and stay in Wrap up.");
  assert.match(wrapSrc(), /wrapUpSaid\(plan\.log\.length, plan\.skipped\.length\)/);
});

test("U3.6 fix pass: a case whose last question is answered folds to one row (procedure · answer, a check); a tap opens it", () => {
  const ces = g6({ procedure: "Cesarean", date: yesterday, anesthesia: [] });
  const two = g6({ procedure: "Hernia repair", asa: 0 as never, attending: "" });
  const none = g6({ procedure: "Tonsillectomy" });
  const cards = wrapUpCards([ces, two, none], context);
  const answers: Record<string, WrapAnswer[]> = {
    [ces.id]: [{ field: "anesthesia", values: ["General"] }],
    [two.id]: [{ field: "attending", values: ["Attending B"] }],
  };
  const plan = wrapUpPlan([ces, two, none], answers, now);
  assert.deepEqual(plan.ready, [ces.id, none.id]);
  // Folded: finished and not reopened. The half-answered case stays open, so its last question stands out.
  assert.equal(wrapUpFolded(ces.id, plan.ready, new Set()), true);
  assert.equal(wrapUpFolded(two.id, plan.ready, new Set()), false, "ASA still owed");
  assert.equal(wrapUpFolded(ces.id, plan.ready, new Set([ces.id])), false, "tapped open again");
  assert.equal(wrapUpSummary(cards[0], answers[ces.id]), "Cesarean · General");
  assert.equal(
    wrapUpSummary(cards[1], [...answers[two.id], { field: "asa", values: ["3"] }]),
    "Hernia repair · ASA 3 · Attending B",
    "answers in the order asked, whatever order they were tapped in; a bare number names its field",
  );
  assert.equal(
    wrapUpSummary(cards[0], [{ field: "anesthesia", values: ["General", "Spinal"] }]),
    "Cesarean · General, Spinal",
  );
  assert.equal(wrapUpSummary(cards[2]), "Tonsillectomy", "owed nothing: the procedure alone");
  // The view: the folded case is one Row with the check, named for VoiceOver, and its tap reopens it.
  const src = wrapSrc();
  assert.match(
    src,
    /if \(wrapUpFolded\(c\.id, plan\.ready, reopened\)\) return \( <Row key=\{c\.id\} title=\{summary\} icon="tick" expanded=\{false\} label=\{`\$\{summary\}\. Ready to log\.`\} hint="Shows its questions again\." onPress=\{\(\) => reopen\(c\.id, true\)\} \/> \);/,
  );
  // A single-choice answer folds a reopened case back; a technique (multi) keeps it open for the next one (fix pass 3:
  // the model's wrapUpReopenAfter, tested below).
  assert.match(src, /feel\("answerChosen"\); (\/\/ [^\n]*? )?setReopened\(\(all\) => wrapUpReopenAfter\(all, id, q\)\);/);
  // No grey "Ready to log" line on an open case: the fold is the signal.
  assert.doesNotMatch(src, /<Txt muted size=\{13\}> Ready to log <\/Txt>/);
  // Closing or logging forgets what was reopened.
  assert.equal(src.match(/setReopened\(new Set\(\)\);/g)?.length, 2);
});

test("U3.6 fix pass: a day's cases are rows on one grouped surface: no bordered box per case, chips the only borders", () => {
  const src = wrapSrc();
  assert.doesNotMatch(src, /<Card\b/, "no Card per case");
  assert.doesNotMatch(src, /borderWidth|borderColor/, "WrapUp draws no border of its own");
  // One grouped surface per day, and (rebase fix pass) the Log tab's entry row on its own.
  assert.equal(src.match(/<RowGroup>/g)?.length, 2, "one grouped surface per day, one for the entry row");
  assert.match(src, /<RowGroup>\{s\.cards\.map\(card\)\}<\/RowGroup>/);
  // An open case sits on the group's fill with the row inset, no surface of its own.
  assert.match(src, /<View key=\{c\.id\} style=\{\{ gap: 12, paddingBottom: 12 \}\}>/);
  assert.doesNotMatch(src, /backgroundColor/);
});

// Fix pass 3: a fresh run of valid labels (g6 runs out of letters after its 23rd case).
let k = 0;
const g7 = (patch: Partial<ProcedureCase>) => {
  k += 1;
  return gas({ caseId: `G-4AAA${"ABCDEFGHJKLMNPQRSTUVWXYZ"[k]}`, ...patch });
};

test("U3.6 fix pass 3: a case owing only anesthesia type is not folded by its first technique; a second one can follow", () => {
  const ces = g7({ procedure: "Cesarean", date: yesterday, anesthesia: [] });
  const [card] = wrapUpCards([ces], context);
  const [q] = card.questions;
  assert.equal(q.field, "anesthesia");
  assert.equal(q.multi, true);
  // The resident taps General: the case owes nothing now, but stays open for the epidural.
  let reopened = wrapUpReopenAfter(new Set(), ces.id, q);
  let answers: Record<string, WrapAnswer[]> = { [ces.id]: [{ field: "anesthesia", values: ["General"] }] };
  let plan = wrapUpPlan([ces], answers, now);
  assert.deepEqual(plan.ready, [ces.id], "General alone is a loggable case");
  assert.equal(wrapUpFolded(ces.id, plan.ready, reopened), false, "not folded after one technique");
  // The second technique is one more tap on the same open case, and the log carries both.
  reopened = wrapUpReopenAfter(reopened, ces.id, q);
  answers = { [ces.id]: [{ field: "anesthesia", values: ["General", "Epidural"] }] };
  plan = wrapUpPlan([ces], answers, now);
  assert.equal(wrapUpFolded(ces.id, plan.ready, reopened), false);
  assert.deepEqual((plan.cases[0].draft as ProcedureCase).anesthesia, ["General", "Epidural"]);
  assert.equal(wrapUpSummary(card, answers[ces.id]), "Cesarean · General, Epidural");
  // A single-choice answer folds it; the set is unchanged when nothing changes.
  const asa = { multi: false };
  assert.equal(wrapUpFolded(ces.id, plan.ready, wrapUpReopenAfter(reopened, ces.id, asa)), true);
  const none: ReadonlySet<string> = new Set();
  assert.equal(wrapUpReopenAfter(none, ces.id, asa), none);
  // The question's hint is drawn under it.
  assert.equal(q.hint, "Choose every major technique used.");
  assert.match(wrapSrc(), /\{q\.options\.length > 0 && q\.hint \? \( <Txt muted size=\{13\}> \{q\.hint\} <\/Txt> \) : null\}/);
});

test("U3.6 fix pass 3: a fixed-list question offers every accepted value (no list cut at five with no Other)", () => {
  const block = g7({ procedure: "Shoulder arthroscopy", anesthesia: [], ageBand: "" as never, asa: 0 as never });
  const [card] = wrapUpCards([block], context);
  const by = Object.fromEntries(card.questions.map((q) => [q.field, q]));
  assert.deepEqual(by.anesthesia.options, [...anesthesiaTypes], "both peripheral nerve block values are offered");
  assert.ok(by.anesthesia.options.includes("Peripheral nerve block, single shot"));
  assert.deepEqual(by.asa.options, ["1", "2", "3", "4", "5", "6"]);
  assert.equal(by.ageBand.options.length, by.ageBand.allowed!.length);
  for (const q of card.questions) assert.equal(q.allowOther, false, `${q.field}: every value is a chip, nothing behind Other`);
  // A category question an ask narrowed keeps the ask's choices first, then every other accepted category.
  const asked: GasCase = {
    ...g7({}),
    asks: [{ field: "category", question: "Procedure category?", options: ["Cesarean section", "Intrathoracic, non-cardiac"] }],
  } as GasCase;
  const cat = wrapUpCards([asked], context)[0].questions.find((q) => q.field === "category")!;
  assert.deepEqual(cat.options.slice(0, 2), ["Cesarean section", "Intrathoracic, non-cardiac"]);
  assert.deepEqual([...cat.options].sort(), [...procedureCategories].sort());
  // A block-only case is logged as a block from the wrap-up.
  const plan = wrapUpPlan(
    [block],
    {
      [block.id]: [
        { field: "anesthesia", values: ["Peripheral nerve block, single shot"] },
        { field: "ageBand", values: [by.ageBand.options[2]] },
        { field: "asa", values: ["2"] },
      ],
    },
    now,
  );
  assert.deepEqual(plan.ready, [block.id]);
  assert.deepEqual((plan.cases[0].draft as ProcedureCase).anesthesia, ["Peripheral nerve block, single shot"]);
  // A typed field keeps its known names and says where to finish a name not listed.
  const att = wrapUpCards([g7({ attending: "" })], context)[0].questions[0];
  assert.deepEqual([att.field, att.allowOther], ["attending", true]);
  assert.match(
    wrapSrc(),
    /\{q\.options\.length > 0 && q\.allowOther \? \( <Txt muted size=\{13\}> Not listed\? Type it on the case page\. <\/Txt> \) : null\}/,
  );
});

// Rebase fix pass (lead decisions, owner item GAS2-S3-5). A fresh run of valid labels.
let r8 = 0;
const g8 = (patch: Partial<ProcedureCase>) => {
  r8 += 1;
  return gas({ caseId: `G-5AAA${"ABCDEFGHJKLMNPQRSTUVWXYZ"[r8]}`, ...patch });
};

test("U3.6 rebase: a case owing nothing is not logged until its include tap; the close count adds that one tap", () => {
  const owing = [
    g8({ date: twoDaysAgo, ageBand: "" as never }),
    g8({ date: yesterday, asa: 0 as never }),
    g8({ attending: "" }),
  ];
  const nothing = g8({ procedure: "Thyroidectomy", date: yesterday });
  const all = [...owing, nothing];
  const cards = wrapUpSections(all, today, context).flatMap((s) => s.cards);
  assert.equal(cards.length, 4);
  const quiet = cards.find((c) => c.id === nothing.id)!;
  assert.equal(quiet.open, 0, "owes nothing");
  let taps = 1; // the entry
  const answers: Record<string, WrapAnswer[]> = {};
  for (const card of cards)
    for (const q of card.questions) {
      answers[card.id] = [...(answers[card.id] ?? []), { field: q.field, values: [q.options[0]] }];
      taps += 1;
    }
  // Every question answered, nothing checked: the case owing nothing is ready but not logged.
  let plan = wrapUpPlan(wrapUpOpen(all, today), answers, now);
  assert.ok(plan.ready.includes(nothing.id), "it owes nothing");
  assert.deepEqual([...plan.log].sort(), owing.map((c) => c.id).sort(), "only the answered cases are logged");
  assert.deepEqual(plan.unchecked, [nothing.id]);
  assert.deepEqual(wrapUpFooter(plan.log.length, wrapUpLeft(cards, answers), plan.unchecked.length), {
    log: "Log 3 cases",
    note: "Check the 1 case that owes nothing to log it too.",
  });
  // Nothing answered and nothing checked: no case is logged.
  const none = wrapUpPlan(wrapUpOpen([nothing], today), {}, now);
  assert.deepEqual([none.ready, none.log, none.unchecked], [[nothing.id], [], [nothing.id]]);
  assert.deepEqual(wrapUpFooter(none.log.length, 0, none.unchecked.length), {
    note: "Check the 1 case that owes nothing to log it.",
  });
  // One include tap, then one Log.
  const included = wrapUpToggle(new Set(), nothing.id);
  taps += 1;
  plan = wrapUpPlan(wrapUpOpen(all, today), answers, now, included);
  assert.deepEqual([...plan.log].sort(), all.map((c) => c.id).sort());
  assert.deepEqual(plan.unchecked, []);
  assert.deepEqual(wrapUpFooter(plan.log.length, wrapUpLeft(cards, answers), 0), { log: "Log 4 cases" });
  taps += 1; // Log 4 cases
  assert.equal(taps, 2 + 3 + 1, "entry + one per question + one include tap + Log");
  assert.equal(logCases(plan.cases, [], plan.log, now).log.length, 4);
  // A second tap takes it out again.
  assert.deepEqual([...wrapUpToggle(included, nothing.id)], []);
  // The view: the one Log logs plan.log (never plan.ready), and a case owing nothing is a check bound to `included`.
  const src = wrapSrc();
  assert.match(src, /const foot = wrapUpFooter\(plan\.log\.length, left, plan\.unchecked\.length, wrapUpOwing\(cards, answers\)\);/);
  assert.match(src, /if \(busy \|\| !plan\.log\.length\) return;/);
  assert.match(src, /await saveToLog\( workspaceStore, acgmeCaseStore, plan\.log, now, "ready", \);/);
  assert.match(src, /wrapUpSaid\(plan\.log\.length, plan\.skipped\.length\)/);
  assert.doesNotMatch(src, /saveToLog\([^)]*plan\.ready/);
  assert.match(src, /if \(wrapUpIncludable\(c, plan\.ready\)\) return \( <View key=\{c\.id\} style=\{\{ paddingHorizontal: 16 \}\}> <Check flat round label=\{`Log \$\{c\.title\}\. It owes nothing\.`\}/);
  assert.match(src, /checked=\{included\.has\(c\.id\)\} onPress=\{\(\) => \{ feel\("answerChosen"\); setIncluded\(\(all\) => wrapUpToggle\(all, c\.id\)\); \}\}/);
  // Closing or logging forgets the checks too.
  assert.equal(src.match(/setIncluded\(new Set\(\)\);/g)?.length, 2);
});

test("U3.6 rebase: the list is the last seven days; an older case and a case dated after today never appear", () => {
  const sixDays = g8({ date: "2027-01-04" }); // today back six days: listed
  const sevenDays = g8({ date: "2027-01-03", attending: "" }); // seven days back: Today's "Log earlier cases", not here
  const older = g8({ date: "2026-12-20" });
  const planned = g8({ date: tomorrow });
  const mine = g8({});
  const all = [sixDays, sevenDays, older, planned, mine];
  assert.deepEqual(wrapUpDays(all, today).map((d) => d.day), [today, "2027-01-04"]);
  assert.deepEqual(wrapUpOpen(all, today).map((c) => c.id), [mine.id, sixDays.id]);
  assert.deepEqual(
    wrapUpSections(all, today, context).flatMap((s) => s.cards.map((c) => c.id)),
    [mine.id, sixDays.id],
  );
  // Nothing outside the window is ever logged by the one Log, even checked.
  const plan = wrapUpPlan(wrapUpOpen(all, today), {}, now, new Set(all.map((c) => c.id)));
  assert.deepEqual(plan.log, [mine.id, sixDays.id]);
  assert.deepEqual(wrapUpSections([sevenDays, older, planned], today), [], "nothing in the window: nothing to wrap up");
});

test("U3.6 rebase: a day's header is written as dayTitleIn writes it, with the year across a year boundary", () => {
  const newYear = "2027-01-02";
  const all = [g8({ date: "2026-12-30", attending: "" }), g8({ date: "2027-01-01" }), g8({ date: newYear })];
  assert.deepEqual(
    wrapUpDays(all, newYear).map((d) => d.label),
    ["Today", "Yesterday", "Wed 30 Dec 2026"],
  );
  assert.equal(wrapUpHeader(wrapUpDays(all, newYear)[2]), "Wed 30 Dec 2026 · 1");
  // Inside today's year the year is left off, as before.
  assert.deepEqual(wrapUpDays([g8({ date: twoDaysAgo })], today).map((d) => d.label), ["Fri 8 Jan"]);
});

// The B-20b pattern (tests/dates-load-u38.test.ts): a count or an empty line shows only after its stores have loaded.
test("U3.6 rebase: the empty line, the Wrap up count and the attending chips wait for the workspace and the case log", () => {
  const raw = readFileSync(join(__dirname, "..", "features/log/WrapUp.tsx"), "utf8");
  // The entry row's title is the last "Wrap up" title in the file (the sheet's own title comes first).
  for (const text of ["Nothing to wrap up.", 'title="Wrap up"']) {
    const at = raw.lastIndexOf(text);
    assert.ok(at > 0, text);
    assert.match(raw.slice(at - 260, at), /storesLoaded/, `"${text}" waits for its stores`);
  }
  const src = wrapSrc();
  assert.match(src, /const \{ data: workspace, loaded \} = useStore\(workspaceStore\);/);
  assert.match(src, /const \{ data: log, loaded: logLoaded \} = useStore\(acgmeCaseStore\);/);
  assert.match(src, /const storesLoaded = loaded && logLoaded;/);
  // The cards (and so the attending chips, known names from the case log) come from the gated list only.
  assert.match(src, /const list = storesLoaded \? workspace : \[\];/);
  assert.match(src, /const sections = wrapUpSections\(list, today, \{ attendings: knownValues\(log, "attending"\), sites: knownValues\(log, "site"\), \}\);/);
  assert.match(src, /\{storesLoaded && cards\.length > 0 && \( <RowGroup> <Row title="Wrap up"/);
  // While loading, the sheet draws the list's shape, never the empty line.
  assert.match(src, /\) : storesLoaded \? \( <Txt muted size=\{15\}> Nothing to wrap up\./);
  assert.match(src, /<Skeleton widths=\{\["90%", "60%"\]\} label="Loading cases to wrap up" \/>/);
});

test("U3.6 rebase (hierarchy): the Log tab's entry is one row on a grouped surface: icon, Wrap up, the count, a chevron", () => {
  const src = wrapSrc();
  const entry = src.slice(src.indexOf("{storesLoaded && cards.length > 0 && ("));
  assert.match(
    entry,
    /<RowGroup> <Row title="Wrap up" icon="check" value=\{`\$\{cards\.length\}`\} numeral label=\{`Wrap up: \$\{cards\.length\} open \$\{cards\.length === 1 \? "case" : "cases"\}`\}/,
  );
  // A row, not a second outlined bar under Log a case; it opens the sheet (so Row draws its chevron).
  assert.doesNotMatch(src, /title=\{`Wrap up \(/);
  assert.match(entry, /onPress=\{\(\) => \{ setSaid\(""\); setFailed\(""\); setOpen\(true\); \}\} \/> <\/RowGroup>/);
  assert.doesNotMatch(entry.slice(0, entry.indexOf("</RowGroup>")), /chevron=\{false\}/);
  // The count in the numeral role (tabular figures, text colour), as the weekly review draws its counts.
  const row = readFileSync(join(__dirname, "..", "components/ui/Row.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(row, /numeral \? \{ \.\.\.textRoles\.numeral, color: t\.text \} : \{ \.\.\.textRoles\.body, color: t\.muted, fontVariant: \["tabular-nums"\] \}/);
  // The icon is the kit's muted (slate) glyph: no accent, purple or red on the entry.
  assert.match(row, /const iconMark = icon \? <Icon name=\{icon\} color=\{t\.muted\} scale=\{fontScale\} \/> : null;/);
});

// Fix pass (lead review of the rebase screenshots): typography, one check idiom, and copy.
test("U3.6 fix pass: the question is a label in the text colour; only the help under it is grey", () => {
  const src = wrapSrc();
  // The question line in the label role (semibold, the text colour), never the grey caption its hint uses.
  assert.match(src, /<Txt role="label">\{q\.question\}<\/Txt>/);
  assert.doesNotMatch(src, /<Txt muted size=\{13\}> \{q\.options\.length \? q\.question/);
  assert.doesNotMatch(src, /<Txt muted[^>]*> \{q\.question\}/);
  // The help stays grey: the hint, where to finish a question with no chip, and where to finish a name not listed.
  assert.match(src, /\{!q\.options\.length \? \( <Txt muted size=\{13\}> Type it on the case page\. <\/Txt> \) : null\}/);
  assert.match(src, /\{q\.options\.length > 0 && q\.hint \? \( <Txt muted size=\{13\}> \{q\.hint\} <\/Txt> \) : null\}/);
  // The label role is the text colour, semibold (Txt with no `muted`).
  const theme = readFileSync(join(__dirname, "..", "constants/theme.ts"), "utf8");
  assert.match(theme, /label: \{ fontSize: 12, lineHeight: 17, fontWeight: "600" \},/);
});

test("U3.6 fix pass: one check idiom: the include control is the selection circle; an answered case's mark is a plain status tick", () => {
  const src = wrapSrc();
  // The include control: Check round, an empty circle then the filled circle check (SF on the iPhone, Lucide on the web).
  assert.match(src, /<Check flat round label=/);
  const check = readFileSync(join(__dirname, "..", "components/ui/Check.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(check, /\{round \? \( <Icon name=\{checked \? "done" : "circle"\} size=\{24\} color=\{ink\} scale=\{fontScale\} \/> \) : \(/);
  assert.match(check, /const ink = checked \? t\.accent : t\.muted;/);
  const icon = readFileSync(join(__dirname, "..", "components/ui/Icon.tsx"), "utf8");
  assert.match(icon, /^\s+done: \{ sf: "checkmark\.circle\.fill", lucide: CheckCircle2 \},$/m);
  assert.match(icon, /^\s+circle: \{ sf: "circle", lucide: Circle \},$/m);
  assert.match(icon, /^\s+tick: \{ sf: "checkmark", lucide: CheckMark \},$/m);
  // The answered row's mark: a plain checkmark (no circle) in Row's muted icon ink, never the control's circle or accent.
  assert.equal(src.match(/icon="tick"/g)?.length, 2, "folded and reopened rows");
  assert.doesNotMatch(src, /icon="done"/);
  assert.doesNotMatch(src, /\bt\.accent\b|iconColor/);
});

test("U3.6 fix pass: the owes-nothing row states its result once checked, and the footer alone says to check it", () => {
  const src = wrapSrc();
  assert.match(
    src,
    /\{included\.has\(c\.id\) \? "Owes nothing\. Logged when you tap Log\." : "Owes nothing\."\}/,
    "checked: the result; unchecked: the state",
  );
  assert.doesNotMatch(src, /Check it to log it/, "the instruction is the footer's line, not repeated on the row");
  assert.equal(wrapUpFooter(0, 0, 1).note, "Check the 1 case that owes nothing to log it.");
  assert.equal(wrapUpFooter(2, 0, 2).note, "Check the 2 cases that owe nothing to log them too.");
  // Every footer line is a sentence with a full stop, the no-button question line included.
  for (const args of [[3, 2], [0, 1, 0, 1], [0, 4, 0, 3], [0, 0, 1], [1, 0, 1], [0, 0]] as const)
    assert.match(wrapUpFooter(...(args as unknown as [number, number, number?, number?])).note ?? "", /^[A-Z].*\.$/);
  // wrapUpOwing counts the cases with a chip question still open.
  const a = g8({ attending: "", asa: 0 as never });
  const b = g8({ ageBand: "" as never });
  const quiet = g8({});
  const cards = wrapUpCards([a, b, quiet], context);
  assert.equal(wrapUpOwing(cards, {}), 2);
  assert.equal(wrapUpOwing(cards, { [b.id]: [{ field: "ageBand", values: [cards[1].questions[0].options[0]] }] }), 1);
});

// Fix pass 5 (lead review). A fresh run of valid labels.
let r9 = 0;
const g9 = (patch: Partial<ProcedureCase>) => {
  r9 += 1;
  return gas({ caseId: `G-6AAA${"ABCDEFGHJKLMNPQRSTUVWXYZ"[r9]}`, ...patch });
};

test("U3.6 fix pass 5: a case the Log cannot take (asks nothing, not ready) has no include check and names its case page", () => {
  // A malformed Gas label: logQuestions asks nothing, but readyToLog also needs no caseProblems.
  const unaskable = g9({ caseId: "G-1111A", procedure: "Carpal tunnel release" });
  const quiet = g9({ procedure: "Thyroidectomy" });
  const all = [unaskable, quiet];
  const cards = wrapUpSections(all, today, context).flatMap((s) => s.cards);
  const [u, q] = [cards.find((c) => c.id === unaskable.id)!, cards.find((c) => c.id === quiet.id)!];
  assert.deepEqual([u.questions.length, q.questions.length], [0, 0], "neither asks a question");
  // Even "included", the Log never takes it: the row must not promise that it will.
  const plan = wrapUpPlan(wrapUpOpen(all, today), {}, now, new Set([unaskable.id, quiet.id]));
  assert.deepEqual([plan.ready, plan.log, plan.skipped], [[quiet.id], [quiet.id], [unaskable.id]]);
  assert.equal(wrapUpIncludable(u, plan.ready), false, "no include check");
  assert.equal(wrapUpIncludable(q, plan.ready), true, "a case that really owes nothing keeps its check");
  assert.equal(wrapUpTypes(u, plan.ready), true, "it offers its case page");
  assert.equal(wrapUpTypes(q, plan.ready), false);
  // Alone, the footer names the same place as the row.
  const alone = wrapUpPlan(wrapUpOpen([unaskable], today), {}, now, new Set([unaskable.id]));
  assert.deepEqual(wrapUpFooter(alone.log.length, 0, alone.unchecked.length), {
    note: "These cases need a detail typed in on their case page.",
  });
  // The view draws the Check only through wrapUpIncludable, never for every card with no question.
  const src = wrapSrc();
  assert.doesNotMatch(src, /if \(!c\.questions\.length\) return \( <View key=\{c\.id\} style=\{\{ paddingHorizontal: 16 \}\}> <Check/);
  assert.match(
    src,
    /if \(!c\.questions\.length && !wrapUpIncludable\(c, plan\.ready\)\) return \( <View key=\{c\.id\} style=\{\{ gap: 4, paddingTop: 12 \}\}> <View style=\{\{ gap: 2, paddingHorizontal: 16 \}\}> <Txt bold>\{c\.title\}<\/Txt> <Txt muted size=\{13\}> Needs a detail typed in on its case page\. <\/Txt> <\/View> \{casePage\(c\)\} <\/View> \);/,
  );
  assert.match(src, /if \(wrapUpIncludable\(c, plan\.ready\)\) return \( <View key=\{c\.id\} style=\{\{ paddingHorizontal: 16 \}\}> <Check flat round/);
  assert.equal(src.match(/<Check\b/g)?.length, 1, "one include check, behind wrapUpIncludable");
});

test("U3.6 fix pass 5: the place the wrap-up names holds its cases: the case page with its log sheet, never To finish", () => {
  const attending = g9({ procedure: "Hernia repair", attending: "" });
  const site = g9({ procedure: "Cesarean", date: yesterday, site: "" });
  const unaskable = g9({ caseId: "G-1111B", procedure: "Carpal tunnel release" });
  const workspace = [attending, site, unaskable];
  const shown = wrapUpOpen(workspace, today);
  assert.equal(shown.length, 3);
  // To finish (Today and the weekly review) lists logged cases and case-log drafts: never a wrap-up case.
  const listed = toFinish(workspace, []).map((f) => f.id);
  for (const c of shown) assert.ok(!listed.includes(c.id), `${c.id} is not under To finish`);
  // The case page: app/case/[id].tsx looks every id up in the workspace, and log=1 opens the log sheet of a case not
  // yet logged (every wrap-up case: openCase has no loggedAt).
  for (const c of shown) {
    const href = wrapUpFinishHref(c.id);
    assert.deepEqual(href, { pathname: "/case/[id]", params: { id: c.id, log: "1" } });
    assert.equal(workspace.find((x) => x.id === href.params.id), c, "the page finds the case by its id");
    assert.equal(c.loggedAt, undefined, "not logged, so log=1 opens its sheet");
  }
  const flatSrc = (f: string) => readFileSync(join(__dirname, "..", f), "utf8").replace(/\s+/g, " ");
  const page = flatSrc("app/case/[id].tsx");
  assert.match(page, /const \{ data: cases, loaded, error \} = useStore\(workspaceStore\);/);
  assert.match(page, /const c = cases\.find\(\(x\) => x\.id === id\);/);
  assert.match(page, /logNow=\{log === "1"\}/);
  assert.match(flatSrc("features/case/CasePage.tsx"), /const \[logging, setLogging\] = useState\(!!logNow && !c\.loggedAt\);/);
  assert.match(flatSrc("features/case/CasePage.tsx"), /<FinishCase c=\{c\} open=\{logging\}/);
  assert.match(flatSrc("features/case/FinishCase.tsx"), /const sheet = open \? \( <LogFlow key="log-sheet"/);
  // Each card that needs typing opens it, after the wrap-up closes (the one push waits, no sheet over a sheet).
  const cards = wrapUpCards(shown, context);
  const plan = wrapUpPlan(shown, {}, now);
  assert.deepEqual(cards.map((c) => wrapUpTypes(c, plan.ready)), [true, true, true]);
  const src = wrapSrc();
  assert.match(
    src,
    /<Button title="Open case page" subtle plain label=\{`Open \$\{c\.title\} to type a detail`\} hint="Closes the wrap-up and opens this case's log sheet\." onPress=\{\(\) => \{ next\.current = wrapUpFinishHref\(c\.id\); setOpen\(false\); \}\} \/>/,
  );
  assert.match(src, /\{wrapUpTypes\(c, plan\.ready\) \? casePage\(c\) : null\}/);
  assert.equal(src.match(/router\.push\(/g)?.length, 1);
  // No line on the sheet, in the footer, in the Log hint or after a log sends a case to To finish.
  assert.doesNotMatch(src, /To finish/);
  for (const line of [wrapUpFooter(0, 0).note, wrapUpSaid(2, 1), wrapUpSaid(1, 3)]) assert.doesNotMatch(line ?? "", /To finish/);
  assert.match(src, /`\$\{plan\.skipped\.length\} still \$\{plan\.skipped\.length === 1 \? "owes a field and stays" : "owe a field and stay"\} in Wrap up\.`/);
});
