/**
 * U3.8 (S-084): dates as Today writes them, counts that wait for their stores, and the weekly review's File button and
 * To finish chips. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import { caseMonths, dayTitleIn, monthTitle, monthTitleIn, whenTitle } from "../utils/dayTitle";
import { needWords } from "../content/acgme/pace";
import { weeklyReview } from "../content/weeklyReview";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { submitAllCount, submitAllQueue } from "../content/acgme/filingRun";
import {
  asUnfinished,
  draftFromTemplate,
  knownValues,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { finishRow, isToFinish } from "../features/log/toFinish";
import { todayView } from "../features/today/todayView";

const ctx = { yearInProgram: 2 as const, site: "Main OR", attending: "Attending A" };
const logged = (date: string, r: number) =>
  draftFromTemplate(starterTemplates[1], { ...ctx, today: date }, () => r);
const read = (f: string) => textOf(f);
const ISO = /\b\d{4}-\d{2}(-\d{2})?\b/;

test("U3.8: a case month reads 'Dec 2026'; a day carries its year only outside today's", () => {
  assert.equal(monthTitle("2026-12"), "Dec 2026");
  assert.equal(monthTitle("2027-01"), "Jan 2027");
  assert.equal(monthTitle("not a month"), "not a month");
  // A chip drops the year inside today's year, as dayTitleIn does for a day.
  assert.equal(monthTitleIn("2026-12", "2026-12-20"), "Dec");
  assert.equal(monthTitleIn("2025-11", "2026-01-05"), "Nov 2025");
  assert.equal(monthTitleIn("bad", "2026-12-20"), "bad");
  assert.equal(dayTitleIn("2026-12-06", "2026-12-07"), "Sun 6 Dec");
  assert.equal(dayTitleIn("2026-12-31", "2027-01-01"), "Thu 31 Dec 2026");
  // A kept day on a When chip follows the same rule as the screen's other lines when the screen passes today (fix, copy).
  assert.equal(whenTitle("2026-12-31", "2027-01-01"), "Thu 31 Dec 2026");
  assert.equal(whenTitle("2026-12-31", "2026-12-31"), "Thu 31 Dec");
  assert.equal(whenTitle("Today", "2027-01-01"), "Today");
  assert.equal(whenTitle("2026-12-31"), "Thu 31 Dec", "without today, as before (CaptureSheet)");
  // The month choices, newest first: back to the residency start (at least 12, at most 120), or 48 with no start set;
  // an edited record's own month kept (review fix: the old free field took any month, so backfilling stays possible).
  const months = caseMonths("2027-02-10");
  assert.equal(months.length, 48, "no residency start: four years back");
  assert.deepEqual(months.slice(0, 3), ["2027-02", "2027-01", "2026-12"]);
  assert.equal(months[47], "2023-03");
  for (const m of months) assert.match(m, /^\d{4}-(0[1-9]|1[0-2])$/, "stored as content/cases.ts checks it");
  const fromStart = caseMonths("2027-02-10", undefined, "2024-07-01");
  assert.equal(fromStart[0], "2027-02");
  assert.equal(fromStart[fromStart.length - 1], "2024-07", "back to the month the residency started");
  assert.equal(fromStart.length, 32);
  assert.equal(caseMonths("2027-02-10", undefined, "2026-12-01").length, 12, "never fewer than 12");
  assert.equal(caseMonths("2027-02-10", undefined, "1990-07-01").length, 120, "never more than 120");
  assert.equal(caseMonths("2027-02-10", undefined, "not a date").length, 48);
  assert.deepEqual(caseMonths("2027-02-10", "2019-06").slice(-1), ["2019-06"]);
  assert.equal(caseMonths("2027-02-10", "2027-01").length, 48, "a month already offered is not repeated");
});

test("U3.8: the detailed form picks the case month on one row of chips ('Dec', 'Nov', 'Oct', Earlier), not a YYYY-MM field", () => {
  const src = read("app/(tabs)/log/new-case.tsx").replace(/\s+/g, " ");
  assert.match(src, /<MonthChoice months=\{months\} today=\{today\} value=\{month\} onChange=\{setMonth\} \/>/);
  assert.match(src, /const months = useMemo\( \(\) => caseMonths\(today, existing\?\.month, prefs\.residencyStart\), \[today, existing\?\.month, prefs\.residencyStart\], \);/);
  // One row: the three newest months (and an older month once picked, selected), then Earlier, which opens the older
  // ones and is never a value (fix, touch: it is a disclosure after the chips, not one of them).
  assert.match(src, /const RECENT = 3;/);
  assert.match(src, /const shown = older\.includes\(value\) \? \[\.\.\.recent, value\] : recent;/);
  assert.match(src, /options=\{shown\} value=\{value\}/);
  assert.match(src, /trailing=\{<EarlierToggle open=\{open\} onPress=\{\(\) => setOpen\(\(o\) => !o\)\} \/>\}/);
  assert.match(src, /const name = \(m: string\) => monthTitleIn\(m, today\);/);
  // Earlier opens a grid, four months a row under each year's heading, not a list of full-width rows (fix, density).
  assert.match(src, /const GRID = 4;/);
  assert.match(src, /\{open \? \( <View style=\{\{ gap: 12 \}\}> \{byYear\(older\)\.map\(\(\[year, ms\]\) => \(/);
  assert.match(src, /\{rowsOf\(ms, GRID\)\.map\(\(row\) => \( <View key=\{row\[0\]\} style=\{\{ flexDirection: "row", gap: 8 \}\}>/);
  assert.match(src, /title=\{monthTitle\(m\)\.slice\(0, 3\)\} label=\{`Case month: \$\{monthTitle\(m\)\}`\}/);
  assert.doesNotMatch(src, /\{older\.map\(/, "no stacked full-width month rows");
  assert.doesNotMatch(src, /unit="YYYY-MM"/, "no field asking for the month in YYYY-MM");
  assert.doesNotMatch(src, /<Field label="Case month"/);
});

test("U3.8: a to-finish case on Today names its day as Today writes it, with the year outside this one", () => {
  const draft = { ...logged("2026-12-30", 0.1), attending: "" };
  const v = todayView({ work: [], log: [draft], today: "2027-01-02", acgme: true });
  assert.equal(v.hero?.when, "Wed 30 Dec 2026");
  assert.doesNotMatch(v.hero!.when, ISO);
});

test("U3.8: the weekly review, board and plan review write days as Today does", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  // C2.R (design critic on S-863 item 19), table procedure: was the same string written in `subtitle=`; "to" is now joined to
  // the second day and the line has its own cap from AX1.
  assert.match(review, /const weekLine = `Week of \$\{whole\(r\.week\.start\)\} to\\u00a0\$\{whole\(r\.week\.end\)\}`;/);
  assert.match(review, /subtitle=\{weekLine\} subtitleMaxScale=\{weekFit\}/);
  assert.match(review, /title=\{`\$\{day\(u\.date\)\} · \$\{u\.title\}`\}/);
  // To finish titles come from content/todayCases.ts as "date · title"; the screen splits them, as todayView does.
  assert.match(review, /const \[date, \.\.\.rest\] = t\.title\.split\(" · "\);/);
  assert.match(review, /title=\{\[day\(date\), rest\.join\(" · "\)\] \.filter\(Boolean\) \.join\(" · "\)\}/);
  // C2.R (S-863 item 19): the days are joined in the subtitle only; the row titles above keep the plain day, whose size fit
  // splits at spaces (a joined date broke inside a word at the largest text).
  assert.match(review, /const day = \(d: string\) => dayTitleIn\(d, today\);/);
  assert.match(review, /const whole = \(d: string\) => day\(d\)\.replace\(\/ \/g, "\\u00a0"\);/);
  const board = read("app/board.tsx").replace(/\s+/g, " ");
  assert.match(board, /case\$\{lines\.length === 1 \? "" : "s"\} for \$\{dayTitleIn\(date, today\)\}`/);
  assert.match(board, /setNote\(`\$\{plans\.length\} planned for \$\{dayTitleIn\(date, today\)\}`\)/);
  assert.match(board, /label="The board is for" \{\.\.\.choice\} options=\{choice\.options\.slice\(\)\.reverse\(\)\} display=\{\(o\) => whenTitle\(o, today\)\}/);
  const paste = read("app/paste-plan.tsx").replace(/\s+/g, " ");
  assert.match(paste, /<Choice label="Case day" \{\.\.\.choice\} display=\{\(o\) => whenTitle\(o, today\)\} \/>/);
  assert.match(paste, /`Added for \$\{dayTitleIn\(date, today\)\} \(/);
});

// The B-20b pattern (tests/store-health.test.ts): a count or an empty message shows only after its store has loaded,
// so a slow read never shows a false zero. Each anchor had no "loaded" in the 260 characters before it on the old code.
test("U3.8: every count or empty line that could read as a false zero waits for its stores", () => {
  const anchors: [string, string][] = [
    // C2.7 (T-C2.7), table procedure: was "{`${r.logged} logged this week`}"; the number is a text of its own, in one heading.
    ["app/weekly-review.tsx", "<WeekCount>{`${r.logged} `}</WeekCount>\n              logged this week"],
    ["app/weekly-review.tsx", "{`${r.lastWeek} last week"],
    ["app/weekly-review.tsx", '<CountRow heading label="To finish" n={r.toFinish.length} />'],
    ["app/weekly-review.tsx", "Nothing owed."],
    ["app/weekly-review.tsx", "Every minimum is on pace or met."],
    ["app/weekly-review.tsx", "Set when your residency started"],
    ["app/(tabs)/today/index.tsx", "`${view.week.logged} logged · ${view.week.filed} filed`"],
    ["app/(tabs)/today/index.tsx", '"Set your residency start"'],
    ["app/(tabs)/today/index.tsx", "<ChartValue large>{`${pace.percent}%`}</ChartValue>"],
    ["app/board.tsx", "<Heading>{`Planned (${current.length})`}</Heading>"],
  ];
  for (const [file, text] of anchors) {
    const src = read(file);
    const at = src.indexOf(text);
    assert.ok(at > 0, `${text} in ${file}`);
    assert.match(src.slice(at - 260, at), /[lL]oaded/, `${file}: "${text}" waits for its store`);
  }
  // The "Logged but not filed" card counts the case log as well as the workspace and filing stores: its gate names the
  // case log's flag (finishLoaded includes logLoaded), not only workspaceLoaded and filingLoaded (fix, review).
  {
    const src = read("app/weekly-review.tsx");
    const at = src.indexOf('<CountRow heading label="Logged but not filed"');
    assert.ok(at > 0);
    assert.match(src.slice(at - 260, at), /\b(finishLoaded|logLoaded)\b/, "the not-filed card waits for the case log");
  }
  // What each waits for, named.
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  assert.match(review, /const finishLoaded = logLoaded && workspaceLoaded && filingLoaded;/);
  assert.match(review, /const paceLoaded = prefsLoaded && legacyLoaded && targetsLoaded && totalsLoaded && logLoaded;/);
  const today = read("app/(tabs)/today/index.tsx").replace(/\s+/g, " ");
  assert.match(today, /const \{ data: filing, loaded: filingLoaded \} = useStore\(filingStore\);/);
  assert.match(today, /\{loaded && filingLoaded \? \(/);
  assert.match(today, /const paceLoaded = prefsLoaded && older\.loaded && totalsLoaded && loaded;/);
  // S-392: Today's ring no longer reads the resident's own targets, so it does not wait for them.
  assert.doesNotMatch(today, /targetStore|applyTargets/);
  // The pace ring and its percent wait too: with the case log still loading, pace reads 0% (fix, seen on a capture).
  assert.match(today, /\{pace\?\.total && paceLoaded \? \( <ChartRow> <PaceRing percent=\{pace\.percent\} \/>/);
});

test("U3.8: the weekly review's File button counts the cases the filing screen's Submit all (n) takes, and only opens it", () => {
  const log = [
    logged("2026-12-07", 0.11),
    logged("2026-12-08", 0.22),
    logged("2026-12-09", 0.33),
    { ...logged("2026-12-09", 0.44), site: "" }, // owes its site: not ready
  ];
  const filed = logged("2026-12-06", 0.55);
  const filing = {
    [filed.caseId]: {
      status: "filed" as const,
      acgmeCaseNumber: "1",
      filedAt: "2026-12-08T20:00:00Z",
      mapVersion: 1,
      fingerprint: "x",
    },
  };
  const all = [...log, filed];
  const r = weeklyReview(all, [], null, "2026-12-09", filing);
  const ready = readyToFile(all, filing, requiredReviews([])).map((c) => c.caseId);
  assert.deepEqual(r.readyIds, ready);
  assert.equal(r.firstReady, ready[0]);
  const n = submitAllCount(r.firstReady!, r.readyIds);
  assert.equal(n, submitAllQueue(r.firstReady!, ready).length);
  assert.equal(n, 3);
  // The button reads its n from that value and opens the first ready case; Submit all starts there, on the
  // resident's tap (D-72): the review never starts a run.
  const src = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  assert.match(src, /const fileCount = r\.firstReady \? submitAllCount\(r\.firstReady, r\.readyIds\) : 0;/);
  assert.match(src, /title=\{`File ready cases on ACGME \(\$\{fileCount\}\)`\} onPress=\{\(\) => router\.push\(`\/file\/\$\{r\.firstReady\}`\)\}/);
  assert.doesNotMatch(src, /startAll|holdRun/);
});

test("U3.8: a log draft owing one field shows its answers as chips on the weekly review; a case record keeps opening its page", () => {
  const owing = asUnfinished({ ...logged("2026-12-08", 0.12), attending: "" });
  const known = logged("2026-12-07", 0.13);
  const log = [known, owing];
  assert.ok(isToFinish(owing));
  const r = weeklyReview(log, [], null, "2026-12-09");
  const item = r.toFinish.find((t) => t.id === owing.caseId)!;
  assert.equal(item.kind, "log");
  const row = finishRow(owing, { attendings: knownValues(log, "attending"), sites: knownValues(log, "site") });
  assert.equal(row.field, "attending");
  assert.ok(row.options.includes("Attending A"), row.options.join(", "));
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  assert.match(review, /\{t\.kind === "log" \? \( <FinishChips inset entry=\{log\.find\(\(c\) => c\.caseId === t\.id\)\} log=\{log\} \/> \) : null\}/);
  assert.match(review, /t\.kind === "case" \? router\.push\(`\/case\/\$\{t\.id\}`\) : router\.push\("\/\(tabs\)\/log"\)/);
  const chips = read("features/review/FinishChips.tsx").replace(/\s+/g, " ");
  assert.match(chips, /if \(!entry \|\| !isToFinish\(entry\)\) return null;/);
  assert.match(chips, /const names = useKnownNames\(log\);.* finishRow\(entry, names\)/);
  assert.match(chips, /const done = finishWith\(entry, field, value, new Date\(\)\); if \(!done\) return; await answerLogged\(caseRecords, done, field, value, new Date\(\)\);/);
  // The Log tab's chip label, word for word.
  assert.match(chips, /label=\{`\$\{row\.question\} \$\{o\}\. Completes \$\{entry\.caseId\}\.`\}/);
  // No accent or warning colour: a chip is a plain choice (colour-meaning.test.ts keeps the review's count).
  assert.doesNotMatch(chips, /accent|danger|purple|rose|tone=/);
});

test("U3.8 fix (rule 3): the weekly review's counts sit at the end of their rows in tabular numerals, not inside the words", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  // Each count is a CountRow: the words, then the number in the numeral role (ChartValue), read as one phrase.
  assert.match(review, /accessibilityLabel=\{`\$\{label\}: \$\{n\}`\}/);
  assert.match(review, /<ChartValue large=\{heading\}>\{n\}<\/ChartValue>/);
  // A heading row is one VoiceOver element that keeps the header role (fix, review: the merged Heading lost it).
  assert.match(review, /<View accessible accessibilityRole=\{heading \? "header" : undefined\} accessibilityLabel=\{`\$\{label\}: \$\{n\}`\}/);
  for (const row of [
    '<CountRow heading label="Logged but not filed" n={r.notFiled.total} />',
    '<CountRow label="Filed on ACGME this week" n={r.filedThisWeek} />',
    '<CountRow label="Ready to file" n={r.notFiled.ready} />',
    '<CountRow label="Awaiting list confirmation" n={r.notFiled.submitted} />',
    '<CountRow label="Changed in Gas after filing" n={changed} />',
    '<CountRow heading label="To finish" n={r.toFinish.length} />',
  ])
    assert.ok(review.includes(row), row);
  // No count left inside a sentence of the review.
  for (const words of ["Logged but not filed", "Filed on ACGME this week", "Ready to file", "Awaiting list confirmation", "To finish"])
    assert.doesNotMatch(review, new RegExp("`" + words + ": \\$\\{"), words);
});

test("U3.8 fix (rule 3): a minimum behind pace reads as the counts above it, the count at the end in the numeral role", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  assert.match(review, /r\.behind\.map\(\(b\) => \( <BehindRow key=\{b\.title\} title=\{b\.title\} behindBy=\{b\.behindBy\} need=\{b\.need\} \/>/);
  // Fix (copy): each number is named on screen. The count carries its word, "behind", in the lighter text beside it, and
  // the pace reads "0.8 a month to finish", not a bare "0.8/month".
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(review, /<ChartValue>\{behindBy\}<\/ChartValue> <Txt muted role="secondary">behind<\/Txt>/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(review, /<Txt muted role="secondary">\{need\}<\/Txt>/);
  const need = { id: "x", ruleId: "x", title: "x", minimum: 9, completed: 1, missing: 8 };
  assert.equal(needWords({ ...need, perMonth: 0.8 }, "finish"), "0.8 a month to finish");
  assert.equal(needWords({ ...need, perMonth: null }, "finish"), "8 more to finish", "S-558");
  assert.doesNotMatch(review, /\/month`/, "no unnamed per-month figure");
  // VoiceOver reads the row as one sentence: "Noncardiac thoracic, 3 behind, 0.8 a month to finish".
  assert.match(review, /accessibilityLabel=\{`\$\{title\}, \$\{behindBy\} behind, \$\{need\}`\}/);
  assert.doesNotMatch(review, /`\$\{b\.title\}: \$\{b\.behindBy\} behind/, "no count inside a running sentence");
});

test("U3.8 fix (hierarchy): Keep this plan has one filled primary; Start a case from it is the outlined second choice", () => {
  const paste = read("app/paste-plan.tsx").replace(/\s+/g, " ");
  assert.match(paste, /<AsyncButton title="Add to tonight's board" action=/);
  assert.match(paste, /<AsyncButton subtle title="Start a case from this plan" action=\{\(\) => startCase\(false\)\} \/>/);
  assert.match(paste, /<AsyncButton subtle title="Just log it" action=\{\(\) => startCase\(true\)\} \/>/);
});

test("U3.8 fix (native feel): on the web every back screen draws the kit's Back, pushed or first in its stack", () => {
  const ui = read("components/ui/index.tsx").replace(/\s+/g, " ");
  assert.match(ui, /const webBack = back && Platform\.OS === "web";/);
  assert.match(ui, /headerLeft: ownBack \|\| webBack \? \(\) => \(/);
  // iOS keeps the system Back: the web rule never reaches the native bar.
  assert.doesNotMatch(ui, /webBack = back && Platform\.OS !== "web"/);
});

test("U3.8 fix (rule 2): To finish and Next seven days are grouped list rows, not bordered buttons like the actions", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  // Each item is a Row (left-aligned, a chevron, no border) inside one PanelRows (hairlines between rows, from the text), whose
  // rows' side padding takes the card's, so the text lines up with the card's heading. C3.2 (S-888 (3)), table procedure: was
  // `<RowGroup>`, whose own 22 pt corner a held row's ground showed between the card's straight sides.
  assert.match(review, /function InCard\(\{ children \}: \{ children: React\.ReactNode \}\) \{ return \( <View style=\{\{ marginHorizontal: -16 \}\}> <PanelRows inset=\{16\}>\{children\}<\/PanelRows> <\/View> \);/);
  assert.match(review, /<InCard> \{r\.toFinish\.slice\(0, 10\)\.map\(\(t\) => \{/);
  assert.match(review, /<React\.Fragment key=\{`\$\{t\.kind\}-\$\{t\.id\}`\}> <Row title=/);
  assert.match(review, /<InCard> \{r\.upcoming\.map\(\(u\) => \( <Row key=\{u\.id\} title=\{`\$\{day\(u\.date\)\} · \$\{u\.title\}`\}/);
  // What is owed is the row's second line, not more words on a centred button title.
  assert.match(review, /detail=\{\[ t\.owed\.join\(", "\),/);
  // The two actions stay buttons; no list item is one.
  // S-940, table procedure: was /case/new, a page that the sheet took the place of while it was still coming in.
  assert.match(review, /<Button subtle title="Start a case" onPress=\{\(\) => router\.push\("\/capture"\)\} \/>/);
  assert.doesNotMatch(review, /<Button key=\{u\.id\}/);
  assert.doesNotMatch(review, /<Button subtle title=\{\[ day\(date\)/);
  // A to-finish draft's chips sit under its row, inset to the row's text.
  const chips = read("features/review/FinishChips.tsx").replace(/\s+/g, " ");
  assert.match(chips, /style=\{inset \? \{ gap: 8, paddingHorizontal: 16, paddingBottom: 12 \} : \{ gap: 8 \}\}/);
});

test("U3.8 fix (rule 9): loading blocks keep the loaded order and shape", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  // While the counts load, the not-filed card shows its rows, the File button's slot, then Open the case log, in one
  // card above To finish, as the loaded card orders them (not a bare case-log button above a skeleton).
  // C2.2 (round 3 read), table procedure: Open the case log was `subtle`; a link under the filled button is text only.
  // S-886 (8), table procedure: was `<Button plain`, bare; the text button that ends the card gives back its own 12 pt.
  assert.match(
    review,
    /\) : acgme && !finishLoaded && !workspaceError && !filingError \? \( .*?<Section> <Skeleton widths=\{\["70%", "90%", "90%"\]\} label="Loading what is not filed" \/> <Skeleton widths=\{\["100%"\]\} height=\{48\} label="Loading the File button" \/> <View style=\{lastPlain\}> <Button plain title="Open the case log"/,
  );
  // Under the filled button it is text; with none above it (no ready case, a student, unread lists) it is a button.
  assert.match(review, /plain=\{!!r\.firstReady\} subtle=\{!r\.firstReady\} title="Open the case log"/);
  assert.match(review, /\) : \( <Button subtle title="Open the case log"/);
  const loadingCard = review.indexOf('label="Loading what is not filed"');
  const toFinish = review.indexOf('label="Loading cases to finish"');
  assert.ok(loadingCard > 0 && loadingCard < toFinish, "the counts skeleton comes before To finish's");
  const skeleton = read("components/ui/Skeleton.tsx").replace(/\s+/g, " ");
  assert.match(skeleton, /height = 16,/);
  assert.match(skeleton, /borderRadius: height > 16 \? metrics\.radius\.control : metrics\.radius\.badge,/);
  // Today: the loaded Pace and This week tiles are not equal; each is sized by its own words (U2.6b, flexBasis "auto",
  // pinned in today-screen.test.ts). While a tile loads, its caption's likely words are laid out unseen under the bar,
  // so the tile keeps that width and does not move sideways when the stores answer (measured on the web export, SE:
  // loaded 177 / 150 pt, loading 177 / 150 pt; an equal split gave 164 / 164 pt).
  const today = read("app/(tabs)/today/index.tsx").replace(/\s+/g, " ");
  const sized = today.slice(today.indexOf("function SizedSkeleton("), today.indexOf("function StatCard("));
  assert.ok(sized.length > 0, "SizedSkeleton comes before StatCard");
  // The words take space but no pixels and are hidden from VoiceOver and the web's accessibility tree; the bar sits over them.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(sized, /<View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style=\{\{ opacity: 0 \}\} > <Txt muted role="secondary"> \{words\} <\/Txt> <\/View>/);
  assert.match(sized, /position: "absolute", left: 0, right: 0, top: 0, bottom: 0,.*<Skeleton widths=\{\["80%"\]\} label=\{label\} \/>/);
  // Each tile's loading caption is sized by the words its loaded caption carries; a count is a figure space, never a 0.
  assert.match(today, /<SizedSkeleton words=\{ residency \? "of minimums on pace" : "Set your residency start" \} label="Loading pace" \/>/);
  assert.match(today, /<SizedSkeleton words=\{acgme \? "\\u2007 logged · \\u2007 filed" : "\\u2007 logged"\} label="Loading this week" \/>/);
  // No equal split: the loading tiles keep U2.6b's sizing.
  assert.doesNotMatch(today, /flexBasis: 0/);
  assert.doesNotMatch(today, /<StatCard loading=/);
});

test("U3.8 fix (touch): Earlier is a disclosure with a chevron and an open state, not a fourth month chip", () => {
  const src = read("app/(tabs)/log/new-case.tsx").replace(/\s+/g, " ");
  const toggle = src.slice(src.indexOf("function EarlierToggle("), src.indexOf("function MonthChoice("));
  assert.ok(toggle.length > 0, "EarlierToggle comes before MonthChoice");
  // Its own control: named as before, reporting expanded or collapsed.
  assert.match(toggle, /accessibilityRole="button" accessibilityLabel="Case month: Earlier" accessibilityState=\{\{ expanded: open \}\} aria-expanded=\{open\}/);
  // The chevron is the kit's Icon (SF Symbol chevron.down / chevron.up on the iPhone, the Lucide chevron on the web).
  assert.match(toggle, /<Icon name=\{open \? "chevron-up" : "chevron-down"\} color=\{t\.muted\} scale=\{fontScale\} \/>/);
  assert.doesNotMatch(toggle, /[▾▴⌄⌃›]/, "no text glyph for the chevron");
  // No chip outline; a fill only while the grid is open.
  assert.doesNotMatch(toggle, /borderWidth|borderColor/);
  assert.match(toggle, /backgroundColor: open \? t\.raised : "transparent",/);
  // The Icon names map to the SF Symbols asked for.
  const icon = read("components/ui/Icon.tsx").replace(/\s+/g, " ");
  assert.match(icon, /"chevron-down": \{ sf: "chevron\.down", lucide: ChevronDown \}/);
  assert.match(icon, /"chevron-up": \{ sf: "chevron\.up", lucide: ChevronUp \}/);
  // Choice draws it after the options, in the same row, and it is not one of Choice's options.
  const choice = read("components/ui/Choice.tsx").replace(/\s+/g, " ");
  assert.match(choice, /onPress=\{\(\) => onChange\(option\)\} \/> \)\)\} \{trailing\} <\/View>/);
  assert.doesNotMatch(src, /EARLIER/);
});

test("U3.8 fix (native feel): the weekly review's sections are one fill with no border, its count lines split by hairlines", () => {
  const review = read("app/weekly-review.tsx").replace(/\s+/g, " ");
  // Every section is the screen's Section (a fill, borderWidth 0), none the bordered kit Card. C3.2, table procedure: it also cuts at its corner.
  assert.match(review, /<View style=\{\[kit\.card, \{ backgroundColor: t\.surface, borderWidth: 0, overflow: "hidden" \}\]\}>/);
  assert.doesNotMatch(review, /<Card\b/);
  // C2.7 (T-C2.7), table procedure: was 6. This week's own count stands on the one instrument panel; the line that says it
  // cannot be counted, and its loading block, are each a Section.
  assert.equal((review.match(/<Section>/g) ?? []).length, 7, "this week not counted, its loading block, not filed, its loading block, to finish, minimums, next seven days");
  assert.equal((review.match(/<InstrumentPanel>/g) ?? []).length, 1, "this week");
  // Lines puts a hairline between drawn lines (none before the first, none for a line that is not drawn).
  assert.match(review, /const lines = React\.Children\.toArray\(children\);/);
  // C2.3 (S-862 item 7), table procedure: was `t\.line`; the hairline between rows in one fill is the separator token.
  assert.match(review, /\{i > 0 \? \( <View accessible=\{false\} style=\{\{ height: StyleSheet\.hairlineWidth, marginRight: -16, backgroundColor: t\.separator, \}\} \/> \) : null\}/);
  // The not-filed counts (S-163's waiting line among them) and the minimums behind pace are Lines.
  assert.match(review, /<Lines> <CountRow label="Filed on ACGME this week" n=\{r\.filedThisWeek\} \/> <CountRow label="Ready to file"/);
  assert.match(review, /\(dated after today\)`\}<\/Txt> \) : null\} \{changed \? \( <View style=\{\{ gap: 2 \}\}> <CountRow label="Changed in Gas after filing" n=\{changed\} \/>/);
  assert.match(review, /<Lines> \{r\.behind\.map\(\(b\) => \( <BehindRow/);
});
