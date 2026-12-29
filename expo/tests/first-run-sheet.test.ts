/**
 * U3.7 (S-083): the first-run sheet after the welcome sample. Its rules (when it shows, the CA-year start date), the
 * onboarding attending that fills the first real case, and the sheet's place under the lock (B-14b). Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CA_YEARS,
  caYearStart,
  homeName,
  roleChip,
  showFirstRunSheet,
  showTrainingQuestion,
  trainingDepth,
} from "../content/onboarding";
import { expectedYear } from "../content/acgme/graduation";
import { defaultsFrom } from "../content/acgme/quickLog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { allStores } from "../services/data";
import { source } from "./helpers/source";

const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8");
const flat = (...p: string[]) => read(...p).replace(/\s+/g, " ");

test("U3.7: the sheet shows once the sample is logged, until Done or Skip (trainingAsked)", () => {
  const sample = [{ sample: true as const }];
  assert.equal(showFirstRunSheet({}, sample), true);
  assert.equal(showFirstRunSheet({}, []), false, "Not now on the welcome card: the Today cards ask as before");
  assert.equal(showFirstRunSheet({}, [{}]), false, "a real case only");
  assert.equal(showFirstRunSheet({ trainingAsked: true }, sample), false);
  // A CA chip sets the residency start while the sheet is open; it stays open until Done or Skip.
  assert.equal(showFirstRunSheet({ trainingAsked: undefined }, sample), true);
  // The same flag ends the Today card, so it never asks a second time.
  assert.equal(showTrainingQuestion({ use: "power", trainingAsked: true }), false);
});

test("U3.7: a CA-year chip sets 1 July of the right year, and the depth and year in program follow", () => {
  assert.deepEqual([...CA_YEARS], ["CA-1", "CA-2", "CA-3"]);
  assert.equal(caYearStart(1, 3, "2026-12-20"), "2026-07-01");
  assert.equal(caYearStart(2, 3, "2026-12-20"), "2025-07-01");
  assert.equal(caYearStart(3, 3, "2026-12-20"), "2024-07-01");
  // A four-year programme's first year is the intern year, so CA-1 started a year later than it.
  assert.equal(caYearStart(1, 4, "2026-12-20"), "2025-07-01");
  // On 30 June the academic year is still the one that began the July before.
  assert.equal(caYearStart(1, 3, "2027-06-30"), "2026-07-01");
  assert.equal(caYearStart(1, 3, "2027-07-01"), "2027-07-01");
  const depth = ["full", "focused", "minimal"];
  // Days not after the real date: trainingDepth refuses a start date in the future (validResidencyStart).
  for (const today of ["2026-12-20", "2026-07-01", "2026-06-30"])
    for (const years of [3, 4] as const)
      for (const ca of [1, 2, 3] as const) {
        const start = caYearStart(ca, years, today);
        const p = { role: "resident" as const, residencyStart: start, residencyYears: String(years) as "3" | "4" };
        assert.equal(trainingDepth(p, today), depth[ca - 1], `${today} CA-${ca} of ${years}`);
        assert.equal(expectedYear({ start, years }, today), ca + (years === 4 ? 1 : 0), `${today} CA-${ca} of ${years}`);
      }
});

test("U3.7: the onboarding attending fills the first real case until a case has one (the sample never does)", () => {
  assert.equal(defaultsFrom([], "2026-12-20", "", "", "Attending A").attending, "Attending A");
  const last = {
    kind: "pain", caseId: "G-AAAA2", date: "2026-12-19", yearInProgram: 1, ageBand: "12 to <65 years",
    site: "Main OR", attending: "Attending B", pain: "New patient evaluation",
  } as AcgmeCase;
  assert.equal(defaultsFrom([last], "2026-12-20", "", "", "Attending A").attending, "Attending B");
  // Every capture path that starts a draft passes it (review fix: Paste a plan and the Quick Log's template paths too;
  // the first-run measurement logs through Paste a plan). Each call, not one per file.
  const paths: [string[], number][] = [
    [["features", "capture", "CaptureSheet.tsx"], 1],
    [["app", "board.tsx"], 1],
    [["features", "SiriInbox.tsx"], 1],
    [["app", "paste-plan.tsx"], 5],
    [["features", "log", "quickLogState.ts"], 4],
  ];
  for (const [f, n] of paths) {
    // T-C3.2, table procedure: one of the Quick Log's four is in useQuickLogArrival.ts now, read with it.
    const src = flat(...f) + (f[2] === "quickLogState.ts" ? flat("features", "log", "useQuickLogArrival.ts") : "");
    const calls = src.match(/defaultsFrom\(cases, [^;]*?calendarSite\(cases, [^)]+\)\)?(, homeAttending\(\))?(, homeResidency\(\))?\)/g) ?? [];
    assert.equal(calls.length, n, `${f.join("/")}: ${n} defaultsFrom calls`);
    // Review fix (the year): each call also passes the residency, for the first real case's year in program.
    for (const c of calls)
      assert.match(c, /, homeSite\(\), calendarSite\(cases, [^)]+\)\)?, homeAttending\(\), homeResidency\(\)\)$/, `${f.join("/")}: ${c}`);
  }
  // The only callers without it read an imported CSV list, which starts no capture (features/CaseImport.tsx).
  const callers = execSync("grep -rl 'defaultsFrom(' app features components services", { cwd: join(__dirname, "..") })
    .toString().trim().split("\n").sort();
  assert.deepEqual(callers, [
    "app/board.tsx", "app/paste-plan.tsx", "features/CaseImport.tsx",
    "features/SiriInbox.tsx", "features/capture/CaptureSheet.tsx", "features/log/quickLogState.ts",
    "features/log/useQuickLogArrival.ts",
  ]);
});

test("U3.7 review fix: with a CA-2 chip and no real case yet, the first real case's year in program is 2, not 1", () => {
  const today = "2026-12-20";
  // The residency a CA-2 chip writes in a three-year programme (FirstRunSheet setYear), as homeResidency reads it.
  const residency = { start: caYearStart(2, 3, today), years: 3 as const };
  assert.equal(residency.start, "2025-07-01");
  assert.equal(defaultsFrom([], today, "", "", "", residency).yearInProgram, expectedYear(residency, today));
  assert.equal(defaultsFrom([], today, "", "", "", residency).yearInProgram, 2);
  // A four-year programme counts the intern year: CA-2 is year 3 there, as LogNotices' mismatch check counts it.
  const four = { start: caYearStart(2, 4, today), years: 4 as const };
  assert.equal(defaultsFrom([], today, "", "", "", four).yearInProgram, 3);
  // The welcome sample is not a real case: its year never stands in for the residency.
  const sample = {
    kind: "pain", caseId: "G-SSSS2", date: today, yearInProgram: 1, ageBand: "12 to <65 years",
    site: "Sample site", attending: "Sample attending", pain: "New patient evaluation", sample: true,
  } as AcgmeCase;
  assert.equal(defaultsFrom([sample], today, "", "", "", residency).yearInProgram, 2);
  // S-239: the date's year leads a logged case's too; with no residency set, the last case's year, then year 1.
  const real = { ...sample, caseId: "G-RRRR2", sample: undefined, yearInProgram: 3 } as AcgmeCase;
  assert.equal(defaultsFrom([real], today, "", "", "", residency).yearInProgram, 2);
  assert.equal(defaultsFrom([real], today).yearInProgram, 3);
  assert.equal(defaultsFrom([], today).yearInProgram, 1);
  // The reader the capture paths pass: undefined until a start date is set, the programme length from the preferences.
  const data = flat("services", "data.ts");
  assert.match(data, /export function homeResidency\(\): Residency \| undefined \{ const p = preferencesStore\.snapshot\(\)\.data; if \(!p\.residencyStart\) return undefined; return \{ start: p\.residencyStart, years: p\.residencyYears === "4" \? 4 : 3 \}; \}/);
});

test("U3.7 review fix: a site or attending typed in the first-run sheet or in Preferences keeps the log sheet's identifier rules (the Today training card's site: S-169)", () => {
  assert.deepEqual(homeName("  Main OR  "), { value: "Main OR" });
  assert.deepEqual(homeName("Attending A"), { value: "Attending A" });
  assert.deepEqual(homeName(""), { value: undefined });
  assert.equal(homeName("x".repeat(100)).value?.length, 80);
  // What the log sheet refuses (content/typedFields.ts typedProblem): a record number, a date, a patient cue.
  for (const bad of ["MRN 12345678", "pt Smith", "Main OR 03/14/2026"])
    assert.match(homeName(bad).problem ?? "", /looks like patient information/, bad);
  const sheet = flat("features", "welcome", "FirstRunSheet.tsx");
  assert.match(sheet, /const kept = \{ site: homeName\(site\), attending: homeName\(p\.role === "student" \? "" : attending\) \};/);
  assert.match(sheet, /if \(refused\) return setProblem\(refused\);/);
  assert.match(sheet, /homeSite: kept\.site\.value, homeAttending: kept\.attending\.value, trainingAsked: true,/);
  // Preferences, You: both fields, saved on leaving the field or Return, through the same rules (review fix: the
  // sheet's "Change them later in Preferences" is true).
  const prefs = source("preferences").replace(/\s+/g, " ");
  const you = prefs.slice(prefs.indexOf('<Accordion title="You:'), prefs.indexOf('<Accordion title="Appearance:'));
  assert.match(you, /<Field label="Main site" value=\{homeSite\} onChange=\{setHomeSite\} onBlur=\{\(\) => saveHome\("homeSite", homeSite\)\} onSubmit=\{\(\) => saveHome\("homeSite", homeSite\)\}/);
  assert.match(you, /<Field label="Usual attending" value=\{homeAttending\} onChange=\{setHomeAttending\} onBlur=\{\(\) => saveHome\("homeAttending", homeAttending\)\} onSubmit=\{\(\) => saveHome\("homeAttending", homeAttending\)\}/);
  assert.match(prefs, /const kept = homeName\(raw\); if \(kept\.problem\) return setNameProblem\(\{ key, text: refusedLine\(key, kept\.problem\) \}\);/);
  // Fix pass 2 (states): the refusal line sits directly under the field it refused and names that field; nothing is
  // stored (the save returns first).
  assert.match(you, /onSubmit=\{\(\) => saveHome\("homeSite", homeSite\)\} placeholder="As on your ACGME list" \/> \{nameProblem\?\.key === "homeSite" \? nameRefusal : null\} <Field label="Usual attending"/);
  assert.match(you, /onSubmit=\{\(\) => saveHome\("homeAttending", homeAttending\)\} placeholder="As on your ACGME list" \/> \{nameProblem\?\.key === "homeAttending" \? nameRefusal : null\}/);
  assert.match(prefs, /const nameRefusal = nameProblem \? <Notice error>\{nameProblem\.text\}<\/Notice> : null;/);
  assert.match(prefs, /const field = key === "homeSite" \? "Main site" : "Usual attending"; return `\$\{field\} not saved: /);
  assert.doesNotMatch(prefs, /\{nameProblem \? <Notice error>\{nameProblem\}<\/Notice> : null\}/, "not one line under both fields");
  // Fix pass 2 (density, copy): one line of intro; where to change it later is the sheet's last line.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
  assert.match(sheet, /<Txt muted role="body"> Optional\. Fills your first case for you\. <\/Txt>/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
  assert.match(sheet, /<Txt muted role="secondary"> Later: site and attending in Preferences, year on the Log tab\. <\/Txt> <\/ScrollView>/);
  assert.doesNotMatch(sheet, /Change them later in Preferences|Preferences and the Log tab change any of it/);
  // S-169: Today's "About your training" card keeps its main site through the same rules: a record-number-like site is
  // refused with the sheet's reason, drawn as the sheet draws it, directly under the Main site field; a plain one is kept.
  assert.match(homeName("MRN 12345678").problem ?? "", /looks like patient information/);
  assert.equal(homeName("MRN 12345678").value, undefined, "nothing to store");
  assert.equal(homeName("Main OR").value, "Main OR");
  const card = flat("features", "TrainingSetup.tsx");
  assert.match(card, /const kept = homeName\(site\); if \(kept\.problem\) return setProblem\(kept\.problem\); setProblem\(""\); void preferencesStore\.update\(\(v\) => \(\{ \.\.\.v, homeSite: kept\.value \}\)\);/);
  // Review fix (states): the refused text stays in the field, so the line says it was not kept before it says why;
  // the sheet's shared reason (homeName) is unchanged.
  assert.match(card, /<Field label="Main site \(optional\)" value=\{site\} onChange=\{setSite\} onBlur=\{saveSite\} onSubmit=\{saveSite\} \/> \{problem \? <Notice error>\{`Not saved\. \$\{problem\}`\}<\/Notice> : null\}/);
  assert.doesNotMatch(card, /<Notice error>\{problem\}<\/Notice>/, "never the reason alone");
  // Nothing is stored on a refusal: the save's only store write comes after the refused branch has returned, and the
  // stored homeSite is the kept value (undefined for a refused one, homeName above), never the typed text.
  const save = card.slice(card.indexOf("const saveSite = () => {"), card.indexOf("const done = () =>"));
  const refused = save.indexOf("if (kept.problem) return setProblem(kept.problem);");
  assert.ok(refused > 0, "the refused branch returns first");
  assert.equal(save.match(/preferencesStore\.update/g)?.length, 1, "one store write in saveSite");
  assert.ok(save.indexOf("preferencesStore.update") > refused, "the write is after the refused branch's return");
  assert.doesNotMatch(save, /homeSite: site\b/, "the typed text is never stored as is");
  assert.match(sheet, /<Notice error>\{problem\}<\/Notice>/, "the sheet's own refusal line, the one the card copies");
});

test("U3.7: homeAttending is guarded in the preferences store like homeSite", () => {
  const data = read("services", "data.ts");
  assert.match(data, /\(p\.homeAttending === undefined \|\|\s*\(typeof p\.homeAttending === "string" &&\s*p\.homeAttending\.length <= 80\)\)/);
  const prefs = allStores.find((s) => s.name === "preferences")!.store as unknown as { validate: (v: unknown) => boolean };
  const base = { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "" };
  assert.equal(prefs.validate({ ...base, homeAttending: "Attending A" }), true);
  assert.equal(prefs.validate({ ...base, homeAttending: 3 }), false);
  assert.equal(prefs.validate({ ...base, homeAttending: "x".repeat(81) }), false);
});

test("U3.7: the sheet is a lock-guarded modal with the labels the check scripts dismiss by", () => {
  const sheet = flat("features", "welcome", "FirstRunSheet.tsx");
  // B-14b: a native page sheet hides under the lock cover only through GuardedModal (tests/app-lock.test.ts).
  assert.match(sheet, /<GuardedModal accessibilityLabel="About your training" visible presentationStyle="pageSheet"/);
  // Review fix (S-041, D-74): the sheet never opens by itself over Today's Crisis chip and tab bar. Today shows a card
  // in its list; only Set up opens the sheet, and a swipe down closes it back to the card.
  assert.match(sheet, /const \[open, setOpen\] = useState\(false\);/);
  assert.equal((sheet.match(/setOpen\(true\)/g) ?? []).length, 1);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `bold size=\{17\}`; the same 17/25 at 600, now through the cardTitle role.
  // C2.2 (round 3 read), table procedure: Skip was `subtle`; a dismissal under the filled button is text only, as on the first question.
  assert.match(sheet, /if \(!open\) return \( <Card tone="slate"> <Txt role="cardTitle"> About your training <\/Txt>[\s\S]*?<Button title="Set up" onPress=\{openSheet\} \/> <Button plain title="Skip" onPress=\{skip\} \/> <\/Card> \);/);
  assert.ok(sheet.indexOf("if (!open)") < sheet.indexOf("<GuardedModal"), "the card comes first; the sheet only when open");
  assert.match(sheet, /onRequestClose=\{close\}/);
  assert.match(sheet, /onAccessibilityEscape=\{close\}/);
  assert.doesNotMatch(sheet, /<Modal\b/);
  // An iOS sheet's title bar: Skip is the leading text button, the title a header; one teal Done is pinned below and
  // the footer holds nothing else (review fix: no second full-width bar).
  assert.match(sheet, /<PressableScale accessibilityRole="button" onPress=\{skip\}[\s\S]{0,300}?\}\} > <Text maxFontSizeMultiplier=\{BAR_TEXT_MAX_SCALE\} style=\{\{ \.\.\.textRoles\.body, color: theme\.accent \}\} > Skip <\/Text>/);
  assert.match(sheet, /<Text ref=\{title\} \{\.\.\.TITLE_FOCUS\} accessibilityRole="header"[^>]*> About your training <\/Text>/);
  assert.ok(sheet.indexOf("> Skip </Text>") < sheet.indexOf("About your training </Text>"), "Skip leads the bar");
  assert.ok(sheet.indexOf("About your training </Text>") < sheet.indexOf("<ScrollView"), "the bar sits above the scroll");
  assert.equal((sheet.match(/<Button title="Done" onPress=\{done\} \/>/g) ?? []).length, 1);
  const modal = sheet.slice(sheet.indexOf("<GuardedModal"));
  assert.doesNotMatch(modal, /<Button[^>]*title="Skip"/);
  assert.doesNotMatch(sheet, /<Heading>/);
  // Web only: the focusable scroll area draws no browser focus ring round the whole sheet; nothing else loses its ring.
  assert.match(sheet, /const NO_FOCUS_RING = \{ outlineStyle: "none" \} as unknown as ViewStyle;/);
  assert.match(sheet, /tabIndex=\{Platform\.OS === "web" \? 0 : undefined\}[^<]*style=\{Platform\.OS === "web" \? NO_FOCUS_RING : undefined\}/);
  // Review fix (colour): the sheet opens with focus on its title (focusable from script only, tabIndex -1, no ring),
  // never on Skip, which the browser ringed in blue. Controls keep their focus rings.
  assert.match(sheet, /const TITLE_FOCUS = Platform\.OS === "web" \? \(\{ tabIndex: -1 \} as object\) : \{\};/);
  assert.match(sheet, /<Text ref=\{title\} \{\.\.\.TITLE_FOCUS\} accessibilityRole="header"[^>]*Platform\.OS === "web" \? NO_FOCUS_RING : undefined,/);
  assert.match(sheet, /useEffect\(\(\) => \{ \/\/ [^\n]*?if \(open && Platform\.OS === "web"\) \(title\.current as unknown as \{ focus\?: \(\) => void \} \| null\)\?\.focus\?\.\(\); \}, \[open\]\);/);
  assert.equal((sheet.match(/NO_FOCUS_RING/g) ?? []).length, 3, "defined once, used twice: the scroll area and the title");
  // Skip and Done both end it (trainingAsked); Done keeps the site and attending.
  // S-596: through `keep`, which says in the sheet when the phone refused the write.
  assert.match(sheet, /const skip = \(\) => keep\(\(v\) => \(\{ \.\.\.v, trainingAsked: true \}\)\);/);
  assert.match(sheet, /void preferencesStore\.update\(change\)\.catch\(\(e\) => setProblem\(refusedText\(e\)\)\);/);
  // The role writes the depth as the Today card does; the CA chip writes the residency start through caYearStart.
  assert.match(sheet, /withTrainingDepth\(\{ \.\.\.v, role: role as typeof v\.role \}, today\)/);
  // Fix pass 2 (density): one-word role chips ("Resident"), as Preferences' Home workspace reads, so the three fit one
  // row at 375 pt.
  assert.match(sheet, /display=\{roleChip\}/);
  assert.deepEqual(["resident", "attending", "student"].map(roleChip), ["Resident", "Attending", "Student"]);
  assert.match(sheet, /residencyStart: caYearStart\(n, programYears, today\)/);
  assert.match(sheet, /<ResidencyForm onSaved=/);
  // No model, vendor or review-status words (D-51), no Suggested (D-60: purple is for suggestions only).
  assert.doesNotMatch(sheet, /Suggested|review|Claude|Anthropic|OpenAI/i);
});

test("U3.7 fix pass 3: Set up copies the stored site and attending in, so Done never writes an empty one over them", () => {
  const sheet = flat("features", "welcome", "FirstRunSheet.tsx");
  // Today mounts the sheet before the preferences load, and its tab stays mounted while Preferences changes the main
  // site and usual attending; state read on the first render would be "" or old, and Done writes kept.site.value.
  assert.match(sheet, /homeSite: usePreference\("homeSite"\), homeAttending: usePreference\("homeAttending"\),/);
  assert.match(sheet, /const \[site, setSite\] = useState\(""\); const \[attending, setAttending\] = useState\(""\);/);
  assert.doesNotMatch(sheet, /useState\(p\.home(Site|Attending)/, "never seeded once from the first render");
  // The one way in (Set up) copies both in as they are now, before the sheet shows.
  assert.match(sheet, /const openSheet = \(\) => \{ setSite\(p\.homeSite \?\? ""\); setAttending\(p\.homeAttending \?\? ""\); setProblem\(""\); setOpen\(true\); \};/);
  assert.equal((sheet.match(/onPress=\{openSheet\}/g) ?? []).length, 1);
  assert.equal((sheet.match(/setOpen\(true\)/g) ?? []).length, 1, "no other way opens the sheet");
  assert.equal((sheet.match(/\bsetSite\(/g) ?? []).length, 2, "openSheet and the field only");
  assert.equal((sheet.match(/\bsetAttending\(/g) ?? []).length, 2, "openSheet and the field only");
});

test("U3.7: Today mounts the sheet, and the use question waits while it asks", () => {
  const today = flat("app", "(tabs)", "today", "index.tsx");
  assert.match(today, /const firstRunShowing = storesLoaded && showFirstRunSheet\(p, logged\.data\);/);
  assert.match(today, /storesLoaded && !error && showUseQuestion\(p, welcomeShowing\) && !firstRunShowing \? \( <UseQuestion \/> \) : null\}/);
  assert.equal((today.match(/<FirstRunSheet \/>/g) ?? []).length, 1);
  assert.ok(today.indexOf("<WelcomeDemo />") < today.indexOf("<FirstRunSheet />"));
  // One first-run card at a time: the Today training card waits while the first-run card asks.
  assert.match(today, /\{loaded && !error && showTrainingQuestion\(p\) && !firstRunShowing \? \( <TrainingQuestion \/> \) : null\}/);
  assert.ok(today.indexOf("<FirstRunSheet />") < today.indexOf("<TrainingQuestion />"));
});

test("U3.7 fix pass 2 (rule 2): the use question is one grouped list under a plain Skip, not a card of bordered buttons", () => {
  const today = flat("app", "(tabs)", "today", "index.tsx");
  const q = today.slice(today.indexOf("function UseQuestion"), today.indexOf("function SearchBar"));
  // One surface with hairlines (RowGroup), one left-aligned Row per answer: the label, then what comes first as its
  // lighter second line, and the row's chevron (Row draws it for a row that opens something).
  assert.match(q, /<RowGroup> \{USE_MODES\.map\(\(m\) => \( <Row key=\{m\.id\} title=\{m\.label\} detail=\{m\.firsts\} onPress=\{\(\) => choose\(m\.id\)\} \/> \)\)\} <\/RowGroup>/);
  // Skip is a plain text button in the question's header row, before the list.
  assert.match(q, /How will you use Gas\? <\/Txt> <\/View> <Button plain title="Skip"/);
  assert.ok(q.indexOf('title="Skip"') < q.indexOf("<RowGroup>"));
  // No card round it, and no bordered (subtle) buttons inside.
  assert.doesNotMatch(q, /<Card\b|<Button subtle/);
});
