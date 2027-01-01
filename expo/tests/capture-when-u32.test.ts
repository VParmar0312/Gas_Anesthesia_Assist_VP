/**
 * U3.2 (S-082): Start a case's day row (Today, Yesterday, a third chip that opens the other days), the field's Paste
 * accessory and the Suggestions chip. Synthetic text and fixed dates only; the identifier below is invented.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { captureWhen, earlierDays, OTHER_DAY, otherDays } from "../content/captureWhen";
import { addDays, logDay, serviceDay } from "../content/serviceDay";
import { plannedForLog } from "../content/acgme/planToCase";
import { startFromText } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";
import { whenTitle } from "../utils/dayTitle";
import { space } from "../constants/theme";
import { pasteBoxInset, pasteButtonBox } from "../utils/pasteButton";
import { fileText } from "./helpers/source";

const TODAY = "2026-12-19";
const NUMERIC = /\d{4}-\d{2}-\d{2}/;

/** The day row and the opened row as a pick would leave them, with what each tap did. */
function row(today: string, date: string) {
  const picks: string[] = [];
  let toggles = 0;
  const when = captureWhen(today, date, (d) => picks.push(d), () => toggles++);
  return { when, picks, toggles: () => toggles };
}

test("U3.2: choosing Yesterday dates the built case to yesterday's local date, on both save paths", () => {
  // The intake default is tomorrow (content/serviceDay.ts); the resident taps Yesterday.
  const start = serviceDay(TODAY).date;
  assert.equal(start, "2026-12-20");
  const { when, picks } = row(TODAY, start);
  when.onChange("Yesterday");
  assert.deepEqual(picks, ["2026-12-18"]);
  // useServiceDay keeps the picked day (pinned); the sheet reads it back as `date`.
  const date = serviceDay(TODAY, picks[0]).date;
  assert.equal(date, "2026-12-18");
  assert.equal(row(TODAY, date).when.value, "Yesterday");
  // Start the case: startFromText takes `date`.
  const started = startFromText(
    "Lap chole GA",
    date,
    { yearInProgram: 2, site: "Main OR" },
    [],
    "case-u32-1",
    new Date("2026-12-19T15:00:00"),
    () => undefined,
    (s) => s,
    () => [],
  );
  assert.ok(started);
  assert.equal(started.case.draft.date, "2026-12-18");
  // Just log it: plannedForLog takes `logNow ? logDay(today, date) : date`, which keeps an earlier day.
  const ctx = { today: TODAY, yearInProgram: 2 as const, site: "Main OR", attending: "Attending A" };
  const parsed = readCapture("Lap chole GA", []).parsed;
  for (const logNow of [true, false]) {
    const planned = plannedForLog(parsed, {}, ctx, logNow ? logDay(TODAY, date) : date, new Set());
    assert.equal(planned.draft.date, "2026-12-18", `logNow ${logNow}`);
  }
  // The sheet builds its row from captureWhen with useServiceDay's pick, so the day above is the one it keeps.
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.match(sheet, /const \{ today, date, retain, pick \} = useServiceDay\(held\?\.date\);/);
  assert.match(
    sheet,
    /const choice = captureWhen\(today, date, pick, \(\) => setOtherOpen\(!otherOpen\), otherOpen\);/,
  );
  assert.match(sheet, /const other = otherDays\(today, date, pick, \(\) => setOtherOpen\(false\)\);/);
  assert.match(fileText("services/useServiceDay.ts"), /const pick = \(day: string\) => setPinned\(day\);/);
});

test("U3.2: the third chip reads Tomorrow by default, the kept day, or Other day, and only opens the other days", () => {
  const fresh = row(TODAY, "2026-12-20");
  assert.equal(fresh.when.value, "Tomorrow");
  assert.deepEqual(fresh.when.options, ["Yesterday", "Today", "Tomorrow"]);
  fresh.when.onChange("Tomorrow");
  assert.deepEqual(fresh.picks, []);
  assert.equal(fresh.toggles(), 1);
  // Today chosen: the third chip says it holds the other days.
  const today = row(TODAY, TODAY);
  assert.equal(today.when.value, "Today");
  assert.deepEqual(today.when.options, ["Yesterday", "Today", OTHER_DAY]);
  today.when.onChange(OTHER_DAY);
  assert.equal(today.toggles(), 1);
  today.when.onChange("Today");
  assert.deepEqual(today.picks, [TODAY]);
  // A kept earlier day: the third chip is that day, selected, written as Today's title writes it.
  const kept = row(TODAY, "2026-12-15");
  assert.equal(kept.when.value, "2026-12-15");
  assert.equal(kept.when.options[2], "2026-12-15");
  assert.equal(whenTitle(kept.when.options[2]), "Tue 15 Dec");
  // The opened row: Tomorrow, then the 7 days before yesterday; a choice keeps the day and closes the row.
  assert.deepEqual(earlierDays(TODAY), [
    "2026-12-17",
    "2026-12-16",
    "2026-12-15",
    "2026-12-14",
    "2026-12-13",
    "2026-12-12",
    "2026-12-11",
  ]);
  const picks: string[] = [];
  let closed = 0;
  const open = otherDays(TODAY, TODAY, (d) => picks.push(d), () => closed++);
  assert.equal(open.options.length, 8);
  assert.equal(open.options[0], "Tomorrow");
  open.onChange("Tomorrow");
  open.onChange("2026-12-11");
  assert.deepEqual(picks, ["2026-12-20", "2026-12-11"]);
  assert.equal(closed, 2);
  // "When: Today" and "When: Tomorrow" stay the spoken names scripts tap; the opened row speaks as "Day: ...".
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.match(sheet, /<Choice label="Day" \{\.\.\.other\} display=\{whenTitle\} \/>/);
});

test("U3.2: no day chip or opened-row chip ever shows YYYY-MM-DD, across a year of days and kept dates", () => {
  let checked = 0;
  for (let i = 0; i < 400; i++) {
    const today = addDays("2026-01-01", i);
    for (let k = -12; k <= 1; k++) {
      const date = addDays(today, k);
      const { when } = row(today, date);
      const open = otherDays(today, date, () => {}, () => {});
      for (const option of [...when.options, ...open.options]) {
        const label = `When: ${whenTitle(option)}`;
        assert.doesNotMatch(label, NUMERIC, `${today} ${date} ${option}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 50000);
  for (const word of ["Today", "Yesterday", "Tomorrow", OTHER_DAY]) assert.equal(whenTitle(word), word);
});

test("U3.2: both Paste controls go through paste() and change(), so pasted text meets the identifier check first", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  // One paste(): it hands the text to change(), the setter typing uses, behind the revision and starting guard, and
  // only into an empty note (U3.2 fix: it never replaces typed text).
  assert.match(
    sheet,
    /const paste = \(clip: string, before = revision\.current\) => \{\s*if \(clip && !text && revision\.current === before && !starting\.current\) change\(clip\);\s*\};/,
  );
  // iOS: the system paste button (UIPasteControl), plain text only, only where the platform offers it and the field
  // is empty.
  assert.match(
    sheet,
    /\{Platform\.OS === "ios" && Clipboard\.isPasteButtonAvailable && !text \? \(\s*<Clipboard\.ClipboardPasteButton\s+acceptedContentTypes=\{\["plain-text"\]\}\s+cornerStyle="capsule"[\s\S]{0,600}?onPress=\{\(data\) => \{\s*if \(data\.type === "text"\) paste\(data\.text\);\s*\}\}/,
  );
  // Everywhere else (the web export too): the drawn Paste text button reads the clipboard and calls the same paste().
  assert.match(
    sheet,
    /<PasteText\s+title="Paste"\s+color=\{pasteInk\}\s+disabled=\{!!text\}\s+action=\{async \(\) => \{\s*const before = revision\.current;\s*const clip = await Clipboard\.getStringAsync\(\)\.catch\(\(\) => ""\);\s*if \(!clip\) throw Error\("Paste directly into the field\."\);\s*paste\(clip, before\);\s*\}\}\s+onError=\{setPasteError\}/,
  );
  // No path sets the note text without change(): setText is called only by change() and by keep()/the add path's clear.
  assert.equal((sheet.match(/setText\(v\)/g) ?? []).length, 1);
  assert.doesNotMatch(sheet, /setText\(clip|setText\(data/);
  // What change() leads to: readCapture reads the note before capture() keeps it, and a found identifier stops the save
  // for review (pending) first. Invented note with an invented record number.
  const read = readCapture("Lap chole GA. MRN 4417289. ASA 2.", []);
  assert.ok(read.removed.length > 0);
  assert.deepEqual(read.removed, ["ID"]);
  assert.doesNotMatch(read.parsed.clean, /4417289/);
  assert.match(sheet, /const r = shown \?\? readCapture\(text, staff, settings\);/);
  assert.match(sheet, /if \(r\.removed\.length && !pending\) \{\s*setPending\(action\);\s*return;\s*\}/);
});

test("U3.2 fix: Paste is the field's borderless accessory, above the day; only the day choices are chips", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  const field = sheet.indexOf('label="Note or board"');
  const native = sheet.indexOf("<Clipboard.ClipboardPasteButton");
  const drawn = sheet.indexOf('<PasteText\n            title="Paste"');
  const caption = sheet.indexOf('"On-device identifier check"');
  // K1, table procedure: was the words themselves; they are shorter at the accessibility sizes (k1-pull.test.ts).
  const hint = sheet.indexOf("placeholder={example}");
  const day = sheet.indexOf('<Choice label="When" {...choice} display={whenTitle} />');
  const suggestions = sheet.search(/<Button\s+title="Suggestions"/);
  const more = sheet.indexOf('title="More options"');
  const starters = sheet.indexOf('title="Starters"');
  const from = sheet.indexOf("<Heading>Or start from</Heading>");
  // Field (its example is the box's placeholder, U3.2 fix), then its accessory row (Paste, the identifier-check
  // caption), then the day; Suggestions under the day; More options, Starters and what Starters folds last.
  assert.ok(field > 0 && field < hint && hint < native && native < drawn && drawn < caption && caption < day);
  assert.ok(day < suggestions && suggestions < more && more < starters && starters < from);
  // The iPhone's system button draws on the sheet's own ground in the accent colour, icon and label (the clipboard
  // symbol): no chip fill, no outline.
  assert.match(
    sheet,
    /displayMode=\{pasteBox\.displayMode\}[\s\S]{0,200}?backgroundColor=\{theme\.bg\}\s+foregroundColor=\{pasteInk\}/,
  );
  assert.match(sheet, /const pasteInk = theme\.accent;/
  );
  // The drawn one is a borderless text button: no Button or AsyncButton (whose subtle style is the chip outline), no
  // border, accent text, the clipboard SF Symbol only on iOS (plain text on the web), and a 44 pt target.
  const text = sheet.slice(sheet.indexOf("function PasteText("), sheet.indexOf("const setupName ="));
  assert.ok(text.length > 200);
  assert.doesNotMatch(text, /<Button\b|<AsyncButton\b|borderWidth|borderColor|backgroundColor/);
  assert.match(text, /minHeight: glove \? metrics\.gloveTarget : 44,\s*minWidth: 44,/);
  assert.match(
    text,
    // C2.1 (T-C2.1), table procedure: was SystemSymbol "doc.on.clipboard" at 17 with an empty fallback; the same symbol
    // through the kit's Icon, growing with the word beside it.
    /\{Platform\.OS === "ios" \? \(\s*<Icon name="paste" size=\{16\} color=\{color\} scale=\{fontScale\} \/>\s*\) : null\}/,
  );
  assert.match(fileText("components/ui/Icon.tsx"), /\n  paste: \{ sf: "doc\.on\.clipboard", /);
  // C2.P (papercuts-c2r 13), table procedure: was callout 600 in both states. On, it is that still; off, the caption's type.
  assert.match(
    text,
    /<Text style=\{\{ \.\.\.\(disabled \? textRoles\.secondary : \{ fontSize: typeScale\.callout\.size, fontWeight: "600" \}\), color \}\}>\{title\}<\/Text>/,
  );
  // Its failed read still says why, above the row, and is felt (AsyncButton's path).
  assert.match(text, /feel\("saveFailed"\);\s*onError\(/);
  assert.match(sheet, /\{pasteError \? \(\s*<Notice error appear>\s*\{pasteError\}\s*<\/Notice>\s*\) : null\}/);
  // No Paste chip is left in a wrapped chip row: the only subtle Button titled Paste is gone.
  assert.doesNotMatch(sheet, /<AsyncButton\s+subtle\s+title="Paste"/);
  assert.match(
    sheet,
    /<Row\s+title="Starters"\s+expanded=\{starters\}\s+onPress=\{\(\) => setStarters\(!starters\)\}\s*\/>/,
  );
  // U3.2 fix: Or start from opens on a board too (as before U3.2), once More options and Starters are open.
  assert.match(sheet, /\{!into && options && starters \? \(\s*<>\s*<Heading>Or start from<\/Heading>/);
  assert.doesNotMatch(sheet, /<Modal\b|react-native-reanimated/);
  // Suggestions is never purple and never red (D-60): a subtle chip with no selected or danger prop.
  const chip = sheet.slice(suggestions);
  assert.doesNotMatch(chip.slice(0, chip.indexOf("/>")), /selected|danger|purple|violet/);
});

test("U3.2 fix: Paste never replaces a typed note; with text the system paste control is not drawn at all", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  const body = sheet.slice(sheet.indexOf("const paste = "), sheet.indexOf("const taken = () =>"));
  // The guard itself refuses when the note has text, for every path into paste() (the native control and the drawn one).
  assert.match(body, /if \(clip && !text && /);
  // UIPasteControl takes no disabled state VoiceOver reads, so with text it is not rendered; the drawn button stands
  // in, disabled (VoiceOver reads it as dimmed), and neither is merely made see-through or untouchable.
  const native = sheet.slice(
    sheet.indexOf("<Clipboard.ClipboardPasteButton"),
    sheet.indexOf("<PasteText\n            title=\"Paste\""),
  );
  assert.ok(native.length > 100);
  assert.match(sheet, /Clipboard\.isPasteButtonAvailable && !text \? \(/);
  assert.doesNotMatch(native, /pointerEvents|opacity: text/);
  assert.match(sheet, /<PasteText\s+title="Paste"\s+color=\{pasteInk\}\s+disabled=\{!!text\}/);
  const drawn = sheet.slice(sheet.indexOf("function PasteText("), sheet.indexOf("const setupName ="));
  assert.match(drawn, /accessibilityState=\{\{ disabled: off \}\}/);
  assert.match(drawn, /disabled=\{off\}/);
});

test("U3.2 fix: the third day chip reports expanded or collapsed for the row it opens; Today and Yesterday report none", () => {
  for (const [date, third] of [
    ["2026-12-20", "Tomorrow"],
    [TODAY, OTHER_DAY],
    ["2026-12-18", OTHER_DAY],
    ["2026-12-15", "2026-12-15"],
  ] as const) {
    for (const open of [false, true]) {
      const when = captureWhen(TODAY, date, () => {}, () => {}, open);
      assert.equal(when.options[2], third);
      assert.equal(when.expanded(third), open, `${date} ${open}`);
      assert.equal(when.expanded("Today"), undefined);
      assert.equal(when.expanded("Yesterday"), undefined);
    }
  }
  // Closed unless told otherwise.
  assert.equal(captureWhen(TODAY, TODAY, () => {}, () => {}).expanded(OTHER_DAY), false);
  // The sheet passes whether the row is open; Choice hands each option's state to Button, which speaks it (B-10).
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.match(
    sheet,
    /const choice = captureWhen\(today, date, pick, \(\) => setOtherOpen\(!otherOpen\), otherOpen\);/,
  );
  assert.match(sheet, /<Choice label="When" \{\.\.\.choice\} display=\{whenTitle\} \/>/);
  const choice = fileText("components/ui/Choice.tsx");
  assert.match(choice, /expanded\?: \(option: string\) => boolean \| undefined;/);
  assert.match(choice, /selected=\{value === option\}\s+expanded=\{expanded\?\.\(option\)\}/);
  const button = fileText("components/ui/Button.tsx");
  assert.match(button, /accessibilityState=\{\{ disabled, selected, expanded \}\}\s+aria-expanded=\{expanded\}/);
});

test("U3.2 fix: the day chips read in time order, Yesterday | Today | the third chip, for every day and kept date", () => {
  let checked = 0;
  for (let i = 0; i < 400; i++) {
    const today = addDays("2026-01-01", i);
    for (let k = -12; k <= 1; k++) {
      const date = addDays(today, k);
      const { when } = row(today, date);
      assert.deepEqual(when.options.slice(0, 2), ["Yesterday", "Today"], `${today} ${date}`);
      // The third keeps its behaviour: Tomorrow, the kept day, or Other day (when Today or Yesterday is chosen).
      const third = k === 1 ? "Tomorrow" : k === 0 || k === -1 ? OTHER_DAY : date;
      assert.equal(when.options[2], third, `${today} ${date}`);
      checked++;
    }
  }
  assert.equal(checked, 400 * 14);
  // Still chips (Choice), not the kit's Segmented: Segmented is for switching views (its own doc), speaks its
  // segments as tabs with no "When:" name and has no expanded state for the third chip.
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.match(sheet, /<Choice label="When" \{\.\.\.choice\} display=\{whenTitle\} \/>/);
  assert.doesNotMatch(sheet, /<Segmented\b/);
});

test("U3.2 fix: the example is the note box's placeholder; the kit's Field passes it to the input", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  // K1, table procedure: was the words themselves, in the placeholder.
  assert.match(sheet, /<Field\s+label="Note or board"[^>]*placeholder=\{example\}/);
  assert.match(sheet, /const example = fontScale >= AX1 \? "“lap chole”" : "Try “lap chole”\.";/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; re-aimed so it still guards after the sweep: the line must not come back as a size or as a role.
  assert.doesNotMatch(sheet, /<Txt muted (?:role="\w+"|size=\{15\})>\s*Try “lap chole”/);
  const field = fileText("components/ui/Field.tsx");
  assert.match(field, /placeholder\?: string;/);
  assert.match(field, /multiline=\{multiline\}\s+placeholder=\{placeholder\}/);
  assert.match(field, /placeholderTextColor=\{t\.muted\}/);
});

test("U3.2 fix: the drawn Paste is a named button of at least 44 x 44 pt; the iPhone paste button's box never cuts it", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  const drawn = sheet.slice(sheet.indexOf("function PasteText("), sheet.indexOf("const setupName ="));
  assert.match(drawn, /<PressableScale\s+accessibilityRole="button"\s+accessibilityLabel=\{title\}/);
  assert.match(drawn, /minHeight: glove \? metrics\.gloveTarget : 44,\s*minWidth: 44,/);
  // The system button: no fixed width; its box comes from pasteButtonBox with the window's font scale.
  assert.match(
    sheet,
    /const pasteBox = pasteButtonBox\(fontScale, glove \? metrics\.gloveTarget : 44, windowWidth - 2 \* space\.lg\);/,
  );
  assert.match(sheet, /displayMode=\{pasteBox\.displayMode\}/);
  // C2.R (S-863 item 6), table procedure: was the width and height alone; the box also moves out towards the window's edge,
  // so the icon stands nearer the column's edge, and never past it: the side given is the sheet's own padding.
  assert.match(sheet, /style=\{\{ width: pasteBox\.width, height: pasteBox\.height, marginLeft: -pasteBoxInset\(pasteBox, space\.lg\) \}\}/);
  assert.match(fileText("features/CaseEditorSheet.tsx"), /style=\{\{\s*padding: space\.lg,\s*gap: space\.md,\s*display: confirm/);
  assert.doesNotMatch(sheet, /width: 104/);
  // Default text: the old box, word and icon.
  assert.deepEqual(pasteButtonBox(1, 44, 343), { width: 104, height: 44, displayMode: "iconAndLabel" });
  assert.deepEqual(pasteButtonBox(1, 64, 343), { width: 104, height: 64, displayMode: "iconAndLabel" });
  // A smaller text size never shrinks it below the 44 pt target.
  assert.deepEqual(pasteButtonBox(0.82, 44, 343), { width: 104, height: 44, displayMode: "iconAndLabel" });
  assert.deepEqual(pasteButtonBox(Number.NaN, 44, 343), { width: 104, height: 44, displayMode: "iconAndLabel" });
  // Larger text: the box grows in step, word and icon, while it fits the sheet's width.
  const large = pasteButtonBox(1.35, 44, 343);
  assert.deepEqual(large, { width: 141, height: 60, displayMode: "iconAndLabel" });
  // The largest sizes on a narrow phone: the icon alone, in a square, so nothing is cut.
  const narrow = pasteButtonBox(3.2, 44, 288);
  assert.deepEqual(narrow, { width: 141, height: 141, displayMode: "iconOnly" });
  for (let scale = 0.8; scale <= 3.6; scale += 0.05) {
    for (const available of [288, 343, 370, 398, 408]) {
      const box = pasteButtonBox(scale, 44, available);
      assert.ok(box.height >= 44 && box.width >= 44);
      assert.ok(box.width >= Math.ceil(104 * Math.max(1, scale)) || box.displayMode === "iconOnly");
      assert.ok(box.width <= available || box.width === box.height);
      // C2.R: the control is the whole box, so its left edge stays inside the window (0 pt or more).
      const inset = pasteBoxInset(box, space.lg);
      assert.ok(inset >= 0 && inset <= space.lg, `inset ${inset} at ${scale} in ${available}`);
    }
  }
});

test("U3.2 fix: a board keeps More options once it has text, and an open set never vanishes when the read turns", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  // Shown unless adding to a case, except on an empty board sheet that has not opened it (9 controls, D-61).
  assert.match(sheet, /\{!isBoard \|\| !!text\.trim\(\) \|\| options \? \(\s*<Row\s+title="More options"/);
  // Detailed plan review and Starters on a board too; Manage board disclosed only off a board (on a board it is the
  // set's first row).
  assert.match(sheet, /\{options \? \(\s*<SheetRow title="Detailed plan review" href="\/paste-plan\?fields=1" \/>/);
  assert.match(sheet, /\{options && !isBoard \? \(\s*<SheetRow title="Manage board" href="\/board\?manage=1" \/>/);
  assert.match(sheet, /\{!into && options && starters \? \(\s*<>\s*<Heading>Or start from<\/Heading>/);
  assert.doesNotMatch(sheet, /!into && !isBoard \? \(\s*<RowGroup>/);
  // The open state is the sheet's own (options, starters), never reset by change() or by the read.
  const change = sheet.slice(sheet.indexOf("const change = (v: string) => {"), sheet.indexOf("const paste = "));
  assert.doesNotMatch(change, /setOptions|setStarters/);
  assert.equal((sheet.match(/setOptions\(/g) ?? []).length, 1);
  assert.equal((sheet.match(/setStarters\(/g) ?? []).length, 1);
});
