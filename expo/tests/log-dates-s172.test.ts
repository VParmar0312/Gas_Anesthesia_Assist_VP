// S-172 (rule 8): the Log tab's own screens write a day or a month in words, never as YYYY-MM-DD or YYYY-MM. Each of
// the eight draw sites below interpolated a stored date as it was kept; now it goes through utils/dayTitle.ts. Stored
// values never change, only what is drawn. Synthetic dates only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";
import { dateTitle, datesInWords, dayRangeIn, dayTitleIn, monthTitle } from "../utils/dayTitle";
import { graduationPrompt } from "../content/acgme/graduation";
import { rules } from "../content/acgme/rules";
import { residencyLastDay } from "../content/acgme/pace";
import { ageBandFromMonths } from "../content/acgme/migrate";

const flat = (p: string) => fileText(p).replace(/\s+/g, " ");

const SITES: { file: string; raw: RegExp; words: RegExp }[] = [
  {
    file: "features/log/ProgressView.tsx",
    raw: /Residency \$\{residency\.start\} to \$\{residencyEnd\(residency\)\}/,
    words: /Residency \$\{dateTitle\(residency\.start\)\} to \$\{dateTitle\(residencyLastDay\(residency\)\)\}/,
  },
  {
    file: "app/(tabs)/log/rotations.tsx",
    raw: /until \$\{current\.end\}/,
    words: /until \$\{dayTitleIn\(current\.end, today\)\}/,
  },
  {
    file: "app/(tabs)/log/rotations.tsx",
    raw: /\$\{r\.start\} to \$\{r\.end\}/,
    words: /\$\{dayRangeIn\(r\.start, r\.end, today\)\}/,
  },
  {
    file: "features/CaseList.tsx",
    raw: /\$\{t\.case\.date\} ·/,
    words: /\$\{dayTitleIn\(t\.case\.date, today\)\} · \$\{t\.case\.caseId\}/,
  },
  {
    file: "features/LogNotices.tsx",
    raw: /residency start \(\$\{residency\.start\}\)/,
    words: /residency start \(\$\{dateTitle\(residency\.start\)\}\)/,
  },
  {
    file: "features/LogNotices.tsx",
    raw: /\$\{c\.date\} · \$\{c\.caseId\}/,
    words: /\$\{dayTitleIn\(c\.date, today\)\} · \$\{c\.caseId\}/,
  },
  {
    file: "features/log/QuickLogSheet.tsx",
    raw: /\$\{draft\.caseId\} · \$\{draft\.date\}/,
    words: /\$\{draft\.caseId\} · \$\{dayTitleIn\(draft\.date, today\)\}/,
  },
  {
    file: "features/log/OlderHistory.tsx",
    raw: /\{c\.month\} •/,
    words: /\$\{monthTitle\(c\.month\)\} · \$\{ageBandFromMonths\(c\.ageMonths\)\} · ASA \$\{c\.asa\}/,
  },
];

test("S-172: each of the Log tab's eight date draw sites writes the date in words, not as stored", () => {
  for (const s of SITES) {
    const text = flat(s.file);
    assert.doesNotMatch(text, s.raw, `${s.file} still draws ${s.raw}`);
    assert.match(text, s.words, `${s.file} should draw ${s.words}`);
  }
  // The trash line has no day of its own in scope: CaseList reads the phone's local day for the year rule.
  assert.match(flat("features/CaseList.tsx"), /const today = useLocalDay\(\);/);
});

test("S-172: the older log's month filter still finds a case by the stored month and by the month in words", () => {
  assert.match(
    flat("features/log/OlderHistory.tsx"),
    /`\$\{c\.month\} \$\{monthTitle\(c\.month\)\} \$\{c\.procedure\}/,
  );
});

test("S-172: the composed lines read in words for synthetic dates, as the Log tab composes them", () => {
  // Review fix: the lines below are the templates the screens draw (read from their source), so this fails on the old
  // code, where the residency line and the rotation range drew the stored days.
  assert.match(flat("features/log/ProgressView.tsx"), /`Residency \$\{dateTitle\(residency\.start\)\} to \$\{dateTitle\(residencyLastDay\(residency\)\)\}/);
  assert.match(flat("app/(tabs)/log/rotations.tsx"), /until \$\{dayTitleIn\(current\.end, today\)\}/);
  assert.match(flat("app/(tabs)/log/rotations.tsx"), /detail=\{`\$\{dayRangeIn\(r\.start, r\.end, today\)\} · \$\{r\.service\}`\}/);
  const today = "2026-12-21";
  const residency = { start: "2025-07-01", years: 3 as const };
  assert.equal(
    `Residency ${dateTitle(residency.start)} to ${dateTitle(residencyLastDay(residency))}`,
    "Residency 1 Jul 2025 to 30 Jun 2028",
  );
  // A rotation inside today's year has no year; one into the next year carries it, as Plan writes days.
  assert.equal(`until ${dayTitleIn("2026-12-28", today)}`, "until Mon 28 Dec");
  // A range keeps each day whole (non-breaking spaces) and writes a shared year once (S-172 critic, typography).
  const nb = (x: string) => x.replace(/ /g, "\u00a0");
  assert.equal(dayRangeIn("2026-12-07", "2027-01-03", today), `${nb("Mon 7 Dec")} to ${nb("Sun 3 Jan 2027")}`);
  assert.equal(dayRangeIn("2027-02-01", "2027-02-28", today), `${nb("Mon 1 Feb")} to ${nb("Sun 28 Feb 2027")}`);
  assert.equal(dayRangeIn("2026-12-14", "2026-12-31", today), `${nb("Mon 14 Dec")} to ${nb("Thu 31 Dec")}`);
  assert.doesNotMatch(dayRangeIn("2027-02-01", "2027-02-28", today), /\d \d|[a-z] \d|\d [A-Z]/, "no breakable space inside a day");
  assert.equal(`${dayTitleIn("2025-11-30", today)} · C-1`, "Sun 30 Nov 2025 · C-1");
  assert.equal(`${monthTitle("2026-09")} · ${ageBandFromMonths(540)} · ASA 2`, "Sep 2026 · 12 to <65 years · ASA 2");
  for (const line of [dateTitle("2025-07-01"), dayTitleIn("2026-12-28", today), monthTitle("2026-09")])
    assert.doesNotMatch(line, /\d{4}-\d{2}/);
});

// S-172 fix pass (design review): hierarchy, density, native feel and copy on the same screens.

/** Each `<Button` or `<AsyncButton` opening tag in a flattened file, with its title. */
const buttons = (text: string) =>
  [...text.matchAll(/<(?:Async)?Button title=("[^"]*"|\{`[^`]*`\})([^>]*?)(?:\/>|>)/g)].map((m) => ({
    title: m[1],
    subtle: /(^| )subtle( |$)/.test(m[2]),
  }));

test("S-172 fix (hierarchy): of rotations.tsx's own buttons, Add 13 blocks is the one filled one (ConnectSchedule: S-206)", () => {
  const all = buttons(flat("app/(tabs)/log/rotations.tsx"));
  assert.deepEqual(
    all.map((b) => b.title),
    ['"Add 13 blocks"', '"Choose an .ics file"', '"Import"', '"Add rotation"', "{`Remove ${r.name}`}"],
  );
  assert.deepEqual(
    all.filter((b) => !b.subtle).map((b) => b.title),
    ['"Add 13 blocks"'],
  );
});

test("S-172 fix (density): a rotation block is one row; Change service opens its chips and Remove", () => {
  const rot = flat("app/(tabs)/log/rotations.tsx");
  assert.match(
    rot,
    /<Row title=\{r\.name\} detail=\{`\$\{dayRangeIn\(r\.start, r\.end, today\)\} · \$\{r\.service\}`\} value="Change service" expanded=\{changing === r\.id\}/,
  );
  assert.doesNotMatch(rot, /<Card\b/, "no card per block");
  const open = rot.indexOf("{changing === r.id ? (");
  assert.ok(open > 0, "the chips sit behind the row");
  const panel = rot.slice(open, rot.indexOf(") : null}", open));
  assert.match(panel, /<Choice label="Service" options=\{services\}/);
  assert.match(panel, /title=\{`Remove \$\{r\.name\}`\}/);
  assert.equal(rot.split("<Choice").length - 1, 1, "the service chips are drawn only in the open block");
});

test("S-172 fix (native feel): Trash folds with the chevron row Logged and Older log use, no +/− Accordion", () => {
  const list = flat("features/CaseList.tsx");
  assert.doesNotMatch(list, /<Accordion\b/);
  assert.match(list, /<RowGroup> <Row title=\{`Trash \(\$\{trash\.data\.length\}\)`\} expanded=\{trashOpen\}/);
  const open = list.indexOf("{trashOpen ? (");
  // C3.6d (S-888, 93), table procedure: was `${daysLeft(t, now)} days left`, which said "1 days left".
  assert.ok(open > 0 && list.indexOf('{`${counted(daysLeft(t, now), "day")} left`}', open) > open, "the entries show only while open");
});

test("S-172 fix (copy): an older-log record reads month · age band · ASA, with capitalised techniques", () => {
  const card = flat("features/log/OlderHistory.tsx");
  const body = card.slice(card.indexOf("const HistoryCard"));
  assert.doesNotMatch(body, /•|\{c\.ageMonths\} months/);
  assert.match(body, /<Txt muted>\{c\.techniques\.map\(sentence\)\.join\(", "\) \|\| "No techniques recorded"\}<\/Txt>/);
  assert.equal(ageBandFromMonths(540), "12 to <65 years");
  assert.equal(ageBandFromMonths(30), "3 months to <3 years");
});

// S-172 fix pass 2 (review): two more draw sites the first pass missed. The stored strings keep YYYY-MM-DD
// (tests/graduation.test.ts and tests/acgme-rules.test.ts pin them); only the drawn text is in words.
test("S-172 fix: the D-36 graduation card draws the residency end in words", () => {
  const notices = flat("features/LogNotices.tsx");
  assert.doesNotMatch(notices, /<Txt>\{prompt\}<\/Txt>/, "the prompt is drawn as graduation.ts wrote it");
  assert.match(notices, /<Txt bold>Keep a copy before you graduate<\/Txt> .*<Txt>\{datesInWords\(prompt\)\}<\/Txt>/);
  const res = { start: "2027-07-01", years: 3 as const };
  const before = datesInWords(graduationPrompt(res, "2030-06-01") ?? "");
  assert.match(before, /^Your residency ends in 30 days \(1 Jul 2030\)\./);
  const after = datesInWords(graduationPrompt(res, "2030-08-01") ?? "");
  assert.match(after, /^Your residency ended on 1 Jul 2030\./);
  for (const line of [before, after]) assert.doesNotMatch(line, /\d{4}-\d{2}/);
});

test("S-172 fix: How cases count (Progress) draws the rules' effective date in words", () => {
  const how = flat("features/HowCasesCount.tsx");
  assert.doesNotMatch(how, /effective \$\{rules\.source\.effective\}/);
  assert.match(how, /\$\{rules\.source\.title\}, effective \$\{dateTitle\(rules\.source\.effective\)\}, \$\{rules\.source\.sections\}/);
  assert.equal(dateTitle(rules.source.effective), "1 Jul 2026");
});
