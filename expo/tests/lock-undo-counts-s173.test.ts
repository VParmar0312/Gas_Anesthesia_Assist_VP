// S-173, S-174, S-176 (session 3 stranger review): the lock over the first-run sheet and Preferences' main site and usual
// attending, Today's Repeat last Undo for a case that went to ACGME, and counts that wait for their store. Synthetic
// cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { coverScreen } from "../content/appLock";
import { draftFromTemplate, quickRepeat, } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import type { FilingState } from "../content/acgme/filingStatus";
import { fileText, source } from "./helpers/source";

const flat = (s: string) => s.replace(/\s+/g, " ");
const between = (s: string, from: string, to: string) => {
  const a = s.indexOf(from);
  const b = s.indexOf(to, a + 1);
  assert.ok(a >= 0, `missing ${from}`);
  assert.ok(b > a, `missing ${to} after ${from}`);
  return s.slice(a, b);
};

/** The filing store once it has loaded without an error (as tests/tally.test.ts). */
const known = (data: Record<string, FilingState>) => ({ loaded: true, error: null, data });

// Today and Preferences are public routes: the screen cover never hides them while locked (only their personal parts
// hide), so the guard has to be in the components themselves.
test("S-173: Today and Preferences are not covered whole while locked, so their own parts carry the guard", () => {
  assert.equal(coverScreen(["(tabs)", "today"], true, false), false);
  assert.equal(coverScreen(["(tabs)", "today", "about"], true, false), false);
});

test("S-173: the first-run card and sheet draw nothing while Gas is locked", () => {
  const sheet = flat(fileText("features/welcome/FirstRunSheet.tsx"));
  assert.match(sheet, /import \{ GuardedModal, useLock \} from "\.\.\/AppLock";/);
  assert.match(sheet, /const \{ locked \} = useLock\(\);/);
  assert.match(sheet, /if \(locked \|\| !loaded \|\| !log\.loaded \|\| !showFirstRunSheet\(p, log\.data\)\) return null;/);
  // The hook runs on every render (before the early return), and the locked return comes before both the card
  // (if (!open)) and the sheet (<GuardedModal).
  const hook = sheet.indexOf("const { locked } = useLock();");
  const gate = sheet.indexOf("if (locked ||");
  assert.ok(hook > 0 && hook < gate, "the hook comes before the return");
  assert.ok(gate < sheet.indexOf("if (!open)"), "the card waits on the lock");
  assert.ok(gate < sheet.indexOf("<GuardedModal"), "the sheet waits on the lock");
  assert.equal((sheet.match(/return null;/g) ?? []).length, 1, "one early return, the locked one");
});

test("S-173: Today's training card, which fills its Main site field from the stored site, is hidden while locked", () => {
  const home = flat(source("today"));
  // The whole card sits in one Private with no fallback (B-14b), its own since S-515, so a typed site stays; drawn
  // locked in tests/lock-typed-s515.test.ts. The first-run pin (tests/first-run-sheet.test.ts) keeps the condition.
  const setup = flat(fileText("features/TrainingSetup.tsx"));
  const card = setup.slice(setup.indexOf("export function TrainingQuestion()"));
  assert.match(card, /return \( <Private fallback=\{null\}> <Card tone="slate">[\s\S]*<\/Card> <\/Private> \); \}\s*$/);
  assert.equal((card.match(/return \(/g) ?? []).length, 1, "nothing is drawn outside it");
  assert.equal((home.match(/<TrainingQuestion \/>/g) ?? []).length, 1, "no other mount");
  // The card reads the stored site into its field, which is why it needs the guard.
  assert.match(flat(fileText("features/TrainingSetup.tsx")), /const \[site, setSite\] = useState\(p\.homeSite \?\? ""\);/);
});

test("S-173: Preferences' main site, usual attending, their refusals and the line under them are hidden while locked", () => {
  const prefs = flat(source("preferences"));
  assert.match(prefs, /import \{ AppLockSettings, Private \} from "\.\.\/\.\.\/\.\.\/features\/AppLock";/);
  const you = prefs.slice(prefs.indexOf('<Accordion title="You:'), prefs.indexOf('<Accordion title="Appearance:'));
  assert.match(
    you,
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
    /<Private fallback=\{null\}> <Field label="Main site"[\s\S]*?\{nameProblem\?\.key === "homeSite" \? nameRefusal : null\} <Field label="Usual attending"[\s\S]*?\{nameProblem\?\.key === "homeAttending" \? nameRefusal : null\} <Txt muted role="secondary"> A new case starts with these until you log one with its own\. <\/Txt> <\/Private>/,
  );
  // Nothing else holding the stored names sits outside the wrapper.
  // The second is the residency dates (S-514).
  assert.equal((you.match(/<Private fallback=\{null\}>/g) ?? []).length, 2);
  assert.match(you, /<Private fallback=\{null\}> \{logView\(p\.role\)\.acgme \?/);
  assert.equal((you.match(/value=\{home(Site|Attending)\}/g) ?? []).length, 2);
  const inside = between(you, '<Private fallback={null}> <Field label="Main site"', "</Private>");
  assert.equal((inside.match(/value=\{home(Site|Attending)\}/g) ?? []).length, 2, "both fields inside");
});

const ctx = { today: "2027-01-09", yearInProgram: 2 as const, site: "Synthetic General", attending: "Dr Test" };
const last = draftFromTemplate(starterTemplates.find((t) => t.id === "labor-epidural")!, ctx);

// D-13, ADR-001: a held Repeat last copy that went to ACGME is never removed by Today's Undo, and nothing is offered
// before the filing store has loaded (an empty map would read every case as unsent).
test("S-174: a held Repeat last copy offers no Undo once submitted, filed or changed, or while filing is loading or unreadable", async () => {
  const { receiptUndo } = await import("../features/log/receiptModel");
  const copy = quickRepeat([last], "2027-01-10", () => 0.25);
  assert.ok(copy, "a complete copy (what a hold logs at once)");
  const log = [last, copy];
  const sent = { submittedAt: "2027-01-10T10:00:00Z", mapVersion: 1, fingerprint: "f" };
  const done = { acgmeCaseNumber: "A1", filedAt: "2027-01-10T10:05:00Z", mapVersion: 1, fingerprint: "f" };
  assert.equal(receiptUndo([copy], log, known({})), true, "unsent and in the log");
  assert.equal(receiptUndo([copy], log, known({ [copy.caseId]: { status: "submitted", ...sent } })), false, "submitted");
  assert.equal(receiptUndo([copy], log, known({ [copy.caseId]: { status: "filed", ...done } })), false, "filed");
  assert.equal(receiptUndo([copy], log, known({ [copy.caseId]: { status: "changed", ...done } })), false, "changed");
  assert.equal(receiptUndo([copy], log, { loaded: false, error: null, data: {} }), false, "loading");
  assert.equal(receiptUndo([copy], log, { loaded: true, error: "Could not read filing records.", data: {} }), false, "unreadable");
  assert.equal(receiptUndo([copy], [last], known({})), false, "no longer in the log");
});

test("S-174: Today's Repeat last draws Undo and undoes only through receiptUndo, read fresh before the write", () => {
  const slice = flat(between(source("today"), "function RepeatLast()", "function TodayTools()"));
  assert.match(slice, /const filing = useStore\(filingStore\);/);
  assert.match(slice, /const heldCase = held \? log\.find\(\(c\) => c\.caseId === held\.id\) : undefined;/);
  assert.equal((slice.match(/receiptUndo\(/g) ?? []).length, 2, "the button and the handler");
  assert.match(
    slice,
    /\{heldCase && receiptUndo\(\[heldCase\], log, filing\) \? \( <Button subtle title="Undo" onPress=\{\(\) => void undoHeld\(held\.id\)\} \/> \) : null\}/,
  );
  assert.equal((slice.match(/title="Undo"/g) ?? []).length, 1, "no other Undo");
  const handler = between(slice, "const undoHeld = async", "if (!held && !last)");
  assert.match(
    handler,
    /const now = acgmeCaseStore\.snapshot\(\)\.data; const c = now\.find\(\(x\) => x\.caseId === id\); if \(!c \|\| !receiptUndo\(\[c\], now, filingStore\.snapshot\(\)\)\) return;/,
  );
  const check = handler.indexOf("filingStore.snapshot()");
  const write = handler.indexOf("acgmeCaseStore.update");
  assert.ok(check > 0 && write > check, "the check comes before the write");
  assert.equal((handler.match(/acgmeCaseStore\.update/g) ?? []).length, 1);
});

test("S-176: Logged (n) on the Log tab waits for the case log and leaves the sample out", () => {
  const list = flat(fileText("features/CaseList.tsx"));
  assert.match(list, /import \{ isSample, withoutSamples \} from "\.\.\/content\/sample";/);
  assert.match(list, /title=\{cases\.loaded && !cases\.error \? `Logged \(\$\{withoutSamples\(cases\.data\)\.length\}\)` : "Logged"\}/);
  assert.doesNotMatch(list, /`Logged \(\$\{cases\.data\.length\}\)`/, "never the raw length, sample included");
});

test("S-176: the weekly review's bars wait for the case log with its counts", () => {
  const review = flat(fileText("app/weekly-review.tsx"));
  // C2.P (papercuts-c2r 18), table procedure: was `<Heading>`; the same heading without its space above, first in the card.
  // C2.7 (T-C2.7), table procedure: the branch was `<> <CardHeading> … </>`; it opens with the instrument panel, which holds
  // the count and the bars.
  // C2 close, table procedure: was `<CardHeading role="cardTitle">`; the role is in weekHead (papercuts-c2p.test.ts).
  assert.match(review, / logLoaded \? \( <> <InstrumentPanel> <CardHeading \{\.\.\.weekHead\}>[\s\S]*?r\.byDay\.map[\s\S]*?<\/InstrumentPanel> \{short\} <\/> \) : \(/);
  // The bars (their spoken label and their map) sit between the loaded branch's start and its end, not after the
  // skeleton.
  const start = review.indexOf(" logLoaded ? ( <> <InstrumentPanel>");
  const end = review.indexOf("</InstrumentPanel>", start);
  const bars = review.indexOf("accessibilityLabel={r.byDay");
  assert.ok(start > 0 && bars > start && bars < end, "the bars are in the loaded branch");
  assert.equal((review.match(/accessibilityLabel=\{r\.byDay/g) ?? []).length, 1);
  assert.equal((review.match(/r\.byDay\.map\(\(d, i\) => \(/g) ?? []).length, 1);
  assert.match(review.slice(end), /^<\/InstrumentPanel> \{short\} <\/> \) : \( <Section> <Skeleton widths=\{\["60%", "40%"\]\} label="Loading this week" \/> <\/Section> \)\}/);
});
