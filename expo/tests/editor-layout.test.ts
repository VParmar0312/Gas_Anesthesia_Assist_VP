import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileText } from "./helpers/source";
import { blockSheetDismiss, editorLayout } from "../content/editorLayout";
import {
  draftToHold,
  heldCapture,
  holdCapture,
  releaseCapture,
} from "../content/captureHold";
import { space } from "../constants/theme";
import { SAMPLE_NOTE, isSampleBuild } from "../content/welcomeDemo";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

test("B-15b: small phones, large text and keyboards leave room for the form", () => {
  for (const glove of [true, false]) {
    const short = editorLayout(375, 320, 1, glove, false);
    assert.equal(short.pinActions, false);
    assert.equal(short.inset, 0);
    assert.equal(editorLayout(667, 155, 1, glove, true).scrollHeader, true);
    const large = editorLayout(430, 910, 2, glove, false);
    assert.equal(large.inset, 0);
    assert.equal(large.pinActions, false);
    assert.equal(editorLayout(320, 568, 1, glove, false).pinActions, true);
    // C3.6a (T-C3.6), table procedure: was `resizable` false here; no size of phone or sheet has an Expand to offer now.
    assert.equal("resizable" in editorLayout(320, 568, 1, glove, false), false);
  }
});

// C3.6a (T-C3.6), table procedure: was two heights, 96 pt or less from the top and, after Expand, 0. There is one, as tall as the
// iPhone's own sheet: only the strip of the page behind it, or the room of a banner over it. The action is pinned in both.
test("B-15b, C3.6a: the one height retains a visible action on a tall phone", () => {
  for (const glove of [true, false]) {
    const sheet = editorLayout(393, 760, 1, glove, false);
    assert.equal(sheet.inset, space.xl);
    assert.ok(sheet.pinActions);
    const banner = editorLayout(393, 760, 1, glove, true);
    assert.ok(banner.inset > sheet.inset && banner.inset <= 96);
    assert.ok(banner.pinActions);
  }
});

test("U2.2 (Y-11b): a swipe down is blocked only on the native sheet, with a draft to keep and no save running", () => {
  for (const nativeSheet of [true, false])
    for (const guard of [true, false])
      for (const busy of [true, false])
        assert.equal(
          blockSheetDismiss({ nativeSheet, guard, busy }),
          nativeSheet && guard && !busy,
          JSON.stringify({ nativeSheet, guard, busy }),
        );
  // A save replaces the route itself (busy from the first tap until router.replace), so it is never blocked.
  assert.equal(
    blockSheetDismiss({ nativeSheet: true, guard: true, busy: true }),
    false,
  );
  // The drawn sheet (web, Android, switch off) is a modal inside the route: nothing to block, no beforeunload.
  assert.equal(
    blockSheetDismiss({ nativeSheet: false, guard: true, busy: false }),
    false,
  );
});

test("U2.2 (Y-11b): a dirty native sheet asks before it goes; Discard lets it go; the drawn sheet is unchanged", () => {
  const src = read("features", "CaseEditorSheet.tsx");
  assert.match(
    src,
    /import \{ type Href, useRouter \} from "expo-router";/,
  );
  // C3.6a (T-C3.6), table procedure: was usePreventRemove called in this file. features/useSheetGuard.ts calls it, with the same
  // condition, and turns it on again after a leave that was not carried out (S-836 (3); its behaviour: tests/one-sheet-c36.test.ts).
  assert.match(src, /import \{ useSheetGuard \} from "\.\/useSheetGuard";/);
  assert.match(read("features", "useSheetGuard.ts"), /const allow = usePreventRemove\(prevent && !letGo, onBlocked\);/);
  assert.match(src, /nativeSheet = false,\s*guard = dirty,\s*onBlocked,/);
  // Called on every render, before any return, so the hook order never changes.
  const hook = src.indexOf("const allowLeave = useSheetGuard(");
  assert.ok(
    hook > 0 && hook < src.indexOf("return ("),
    "usePreventRemove comes before the first return",
  );
  assert.match(
    src,
    /const allowLeave = useSheetGuard\(\s*blockSheetDismiss\(\{ nativeSheet, guard, busy \}\),\s*\(\) => \{\s*Keyboard\.dismiss\(\);\s*if \(onBlocked\) onBlocked\(\);\s*else setConfirm\(true\);\s*\},?\s*\);/,
  );
  // Discard on the native sheet turns the prevention off first, then leaves; the drawn sheet calls onCancel as before.
  assert.match(
    src,
    /title="Discard"[\s\S]{0,200}onPress=\{\s*nativeSheet\s*\?\s*\(\) => \{[^}]*?allowLeave\(\);\s*onCancel\(\);\s*\}\s*:\s*onCancel\s*\}/,
  );
  // The native path covers itself and keeps its footer above the keyboard; the drawn path keeps its modal.
  const sheet = src.slice(
    src.indexOf("if (nativeSheet) {"),
    src.indexOf("<GuardedModal"),
  );
  // C3.6a (T-C3.6), table procedure: was `pinActions || !scrollHeader`, inside the native branch. The same for every native sheet
  // but one that says what must be seen first (seenTo, S-887), and no drawn one.
  assert.match(src, /const pinned = nativeSheet && seenTo === undefined \? pinActions \|\| !scrollHeader : pinActions;/);
  assert.match(
    sheet,
    /<GuardedSheet onLeave=\{letGo\}>\s*<SheetExitContext\.Provider value=\{leaveSheet\}>\s*<SafeAreaView/,
  );
  assert.match(sheet, /keyboardVerticalOffset=\{keyboardOffset\}/);
  // S-328: the height changes with the offset, or React Native keeps the padding of the sheet's first layout.
  assert.match(sheet, /style=\{\{ flex: 1, marginBottom: keyboardOffset \? 0 : 1 \}\}/);
  assert.match(sheet, /\{pinned && footer\}/);
  assert.doesNotMatch(
    sheet,
    /banner|rgba\(/,
    "no backdrop or banner on the native sheet",
  );
  // C3.6a (T-C3.6), table procedure: was "no Expand on the native sheet"; there is none on either.
  assert.doesNotMatch(src, /"Expand"|"Shrink"|\bresizable\b|\bexpanded\b/, "no Expand on any sheet");
  // S-951, table procedure: was `transparent` always. On an iPhone it is a page sheet, which a finger can pull down.
  assert.match(src, /return \(\s*<GuardedModal\s+transparent=\{!pulls\}\s+visible/);
});

test("U2.2 (Y-11b): Start a case passes the sheet to all three of its pages and keeps the draft behind Suggestions", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  assert.match(
    src,
    /const sheet = nativeSheetOn\(Platform\.OS, NATIVE_SHEET\);/,
  );
  assert.match(
    src,
    // S-171: the mode's own start day (Today in log mode, Tomorrow otherwise; content/captureWhen.ts startOption).
    /const draftDirty = !!text\.trim\(\) \|\| choice\.value !== startOption\(mode\);/,
  );
  assert.equal((src.match(/<CaseEditorSheet\b/g) ?? []).length, 3);
  assert.equal((src.match(/nativeSheet=\{sheet\}/g) ?? []).length, 3);
  // Suggestions shows no draft (dirty={false}), but a swipe down there would drop the one behind it.
  assert.match(
    src,
    /title="Suggestions"[\s\S]{0,400}guard=\{sheet && draftDirty\}\s*onBlocked=\{\(\) => setConsent\(false\)\}/,
  );
  assert.match(
    src,
    // S-940, table procedure: was `draftDirty`, which a day chosen with nothing typed is too. Only typed words are asked about.
    /dirty=\{!!text\.trim\(\)\}\s*onCancel=\{cancel\}\s*nativeSheet=\{sheet\}/,
  );
  // On the native sheet the save buttons move to the pinned footer; the web keeps them in the body, as before.
  assert.match(src, /actions=\{sheet \? primary : undefined\}/);
  // U3.2 fix (S-082): the body keeps the save buttons on the web once there is text, never on the native sheet; the
  // empty sheet's example is the note field's placeholder (shown only while the box is empty), not a line of its own.
  assert.match(src, /\{text\.trim\(\) && !sheet \? primary : null\}/);
  assert.match(
    src,
    // K1, table procedure: was the placeholder's words and `!!near` alone; the words are shorter at the accessibility sizes, and the
    // box has no empty lines on a short phone.
    /<Field\s+label="Note or board"\s+multiline\s+autoFocus=\{!note\}\s+placeholder=\{example\}\s+value=\{text\}\s+onChange=\{change\}\s+snug=\{sheet && \(short \|\| !!near\)\}\s*\/>/,
  );
  assert.equal((src.match(/Try “lap chole”\./g) ?? []).length, 1);
  assert.doesNotMatch(src, /<Txt[^>]*>\s*Try “lap chole”/);
});

test("U2.2 fix: in the native sheet Cancel is a plain bar button; the Crisis chip is the bar's only filled control", () => {
  const src = read("features", "CaseEditorSheet.tsx");
  const close = src.slice(
    src.indexOf("const bar = ("),
    src.indexOf('title="Discard"'),
  );
  // C3.6a (T-C3.6), table procedure: was looked for in the native half of the bar, then a kit Button for the drawn sheet's
  // Cancel (`plain capText`). One bar, one Cancel: the native one, on both.
  // Text only: a Pressable with no fill and no border, the 44 pt target (the glove target in glove mode).
  assert.match(
    close,
    /<PressableScale\s+accessibilityRole="button"\s+accessibilityState=\{\{ disabled: busy \}\}\s+aria-disabled=\{busy\}\s+disabled=\{busy\}\s+busy=\{busy\}\s+onPress=\{cancel\}/,
  );
  assert.match(
    close,
    // Was `minWidth: 44`: as wide as Crisis (`side`, 77 pt or more), so that the title between them is in the middle.
    /minHeight: glove \? metrics\.gloveTarget : 44,\s*(?:\/\/[^\n]*\s*)*minWidth: side \+ space\.xs,/,
  );
  const own = close.slice(close.indexOf("<PressableScale"), close.indexOf("</PressableScale>"));
  assert.ok(own.length > 200, "Cancel was found");
  assert.doesNotMatch(own, /backgroundColor|borderWidth|borderColor/);
  // Was `color: theme.accent`: the same, but where no button is filled (S-108), as the kit's plain button on the drawn sheet had it.
  assert.match(own, /color: link,/);
  assert.match(src, /const link = useContext\(FilledButtons\) \? theme\.accent : theme\.text;/);
  assert.match(close, /\{confirm \? "Keep editing" : closeLabel\}/);
  assert.equal((src.match(/onPress=\{cancel\}/g) ?? []).length, 1, "one Cancel for both sheets");
});

test("U2.2 fix: Start a case shows one filled action; the start-from rows are list rows, Suggestions a neutral chip (U3.2)", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  const from = src.slice(src.indexOf("<Heading>Or start from</Heading>"));
  assert.ok(from.length > 100, "the Or start from section exists");
  // No filled button among the checklists and templates: each is a Row in a RowGroup (hairlines, slate icon, chevron).
  assert.doesNotMatch(from, /<AsyncButton|<Button\b/);
  assert.equal((from.match(/<RowGroup>/g) ?? []).length, 2);
  assert.match(from, /<Row\s+key=\{l\.id\}\s+icon="check"/);
  assert.match(from, /<Row\s+key=\{t\.id\}\s+icon="plan"/);
  // Each row runs through the shared start() guard, and its failure is shown and felt as AsyncButton's was.
  assert.equal(
    (from.match(/onPress=\{\(\) =>\s*start\(async \(\) => \{/g) ?? []).length,
    2,
  );
  assert.match(from, /\.catch\(failedFrom\(`list:\$\{l\.id\}`\)\)/);
  assert.match(from, /\.catch\(failedFrom\(`template:\$\{t\.id\}`\)\)/);
  assert.match(
    src,
    /const failedFrom = \(id: string\) => \(e: unknown\) => \{\s*feel\("saveFailed"\);/,
  );
  // U2.2b: the template's spoken name is its visible text, title then detail (WCAG 2.5.3, label in name): no label
  // that joins them differently from the screen. scripts/editor-audit.js finds the row by that name.
  assert.match(from, /<Row\s+key=\{t\.id\}\s+icon="plan"\s+title=\{t\.title\}\s+detail=\{t\.detail\}/);
  assert.doesNotMatch(from, /label=\{`\$\{t\.title\} · \$\{t\.detail\}`\}/);
  // Suggestions names the setting and its state; the tap opens the Suggestions page. U3.2 (S-082): a neutral chip in
  // the chip row (subtle, never selected or danger, D-60) whose spoken name carries the state; no longer a list row.
  assert.match(
    src,
    /<Button\s+title="Suggestions"\s+label=\{`Suggestions: \$\{featureAllowed \? "Allowed" : "Off"\}`\}\s+subtle\s+onPress=\{\(\) => setConsent\(true\)\}\s*\/>/,
  );
  assert.doesNotMatch(src, /<Row\s+title="Suggestions"/);
  assert.doesNotMatch(src, /Suggestions off|Suggestions allowed/);
});

test("U2.2 fix (B-15b): a draft held when the native sheet steps aside comes back once, to the same page", () => {
  // Synthetic text only.
  releaseCapture("");
  assert.equal(heldCapture(""), undefined);
  holdCapture({ into: "", text: "lap chole", date: "2026-12-19" });
  // Reading does not use it up (a render can run twice); the page releases it after it has taken it.
  assert.deepEqual(heldCapture(""), {
    into: "",
    text: "lap chole",
    date: "2026-12-19",
  });
  assert.deepEqual(heldCapture("")?.text, "lap chole");
  // A page adding to a case never gets a new-case draft, and its release leaves that draft held.
  assert.equal(heldCapture("case-1"), undefined);
  releaseCapture("case-1");
  assert.equal(heldCapture("")?.text, "lap chole");
  releaseCapture("");
  assert.equal(heldCapture(""), undefined);
  // Nothing worth keeping forgets the held draft; a chosen day alone is kept.
  holdCapture({ into: "", text: "TKA" });
  holdCapture({ into: "", text: "   " });
  assert.equal(heldCapture(""), undefined);
  holdCapture({ into: "", text: "", date: "2026-12-18" });
  assert.equal(heldCapture("")?.date, "2026-12-18");
  releaseCapture("");
  // The held copy is not the caller's object.
  const draft = { into: "case-2", text: "add an arterial line" };
  holdCapture(draft);
  draft.text = "changed";
  assert.equal(heldCapture("case-2")?.text, "add an arterial line");
  releaseCapture("case-2");
});

test("U2.2 fix (B-15b): Start a case holds its draft before the native sheet steps aside and takes it back on open", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  // Held only in memory (content/captureHold.ts imports nothing, so it cannot write storage).
  assert.doesNotMatch(read("content", "captureHold.ts"), /^import /m);
  assert.match(
    src,
    /const \[held\] = useState\(\(\) => heldCapture\(into \?\? ""\)\);\s*useEffect\(\(\) => releaseCapture\(into \?\? ""\), \[into\]\);/,
  );
  assert.match(
    src,
    /useState\(\s*held\?\.text \?\? \(sample === "1" \? SAMPLE_NOTE : ""\),?\s*\);/,
  );
  assert.match(src, /useServiceDay\(held\?\.date\)/);
  // U2.2b: the same draft (into, text, the kept day), through draftToHold: nothing while a save runs, and the sample flag.
  // S-898, table procedure: was `() => holdCapture(`; it first marks that the sheet is being left, so no save opens a page over Crisis.
  assert.match(
    src,
    /const holdDraft = \(\) => \{\s*left\.current = true;\s*holdCapture\(\s*draftToHold\(\{\s*into: into \?\? "",\s*text,\s*date: !into && draftDirty \? date : undefined,\s*(?:\/\/[^\n]*\s*)?sample: sample \?\? held\?\.sample,\s*saving: starting\.current,\s*\}\),\s*\);/,
  );
  // Every page of the sheet (Start a case, Suggestions, Case updated) hands it to the editor.
  assert.equal((src.match(/onLeave=\{holdDraft\}/g) ?? []).length, 3);
  const day = read("services", "useServiceDay.ts");
  // S-880, table procedure: was `const [pinned, setPinned] = useState<string | undefined>(initial);`. The day is kept in an
  // object made anew at each pick, so a day picked twice cannot come back over a later one; it still starts on `initial`.
  assert.match(
    day,
    /export function useServiceDay\(initial\?: string\) \{\s*const today = useLocalDay\(\);\s*(?:\/\/[^\n]*\s+)*const \[\{ day: pinned \}, setKept\] = useState<\{ day\?: string \}>\(\{ day: initial \}\);/,
  );
  // The editor calls onLeave before it lets the route go, on every way out of the native sheet but Discard and Cancel.
  const editor = read("features", "CaseEditorSheet.tsx");
  assert.match(editor, /const letGo = \(\) => \{\s*onLeave\?\.\(\);\s*allowLeave\(\);\s*\};/);
  assert.equal((editor.match(/onLeave\?\.\(\)/g) ?? []).length, 1);
});

test("U2.2b (Y-11b): no draft is held while a save runs (Build case, then Crisis, makes one case, not two)", () => {
  // Synthetic text only.
  releaseCapture("");
  holdCapture({ into: "", text: "lap chole", date: "2026-12-19" });
  assert.equal(heldCapture("")?.text, "lap chole");
  // The tap on Crisis lands after Build case started: the draft is becoming a case, so the slot is forgotten.
  holdCapture(
    draftToHold({ into: "", text: "lap chole", date: "2026-12-19", sample: "1", saving: true }),
  );
  assert.equal(heldCapture(""), undefined);
  assert.deepEqual(
    draftToHold({ into: "case-3", text: "add an arterial line", saving: true }),
    { into: "case-3", text: "" },
  );
  // No save running: the draft is held as it is.
  holdCapture(draftToHold({ into: "", text: "lap chole", date: "2026-12-19", saving: false }));
  assert.equal(heldCapture("")?.text, "lap chole");
  assert.equal(heldCapture("")?.date, "2026-12-19");
  releaseCapture("");
  // The page passes its start() guard, so a save that has begun is seen even before the busy render.
  const src = read("features", "capture", "CaptureSheet.tsx");
  const hold = src.slice(src.indexOf("const holdDraft = () =>"), src.indexOf("const isBoard ="));
  assert.match(hold, /holdCapture\(\s*draftToHold\(\{/);
  assert.match(hold, /saving: starting\.current,/);
});

test("U2.2b (S-010): the sample flag survives a held draft, so a sample note is never sent to the case builder", () => {
  // Synthetic text only (the fixed sample note).
  releaseCapture("");
  holdCapture(draftToHold({ into: "", text: SAMPLE_NOTE, sample: "1", saving: false }));
  const held = heldCapture("");
  assert.equal(held?.sample, "1");
  // The route that reopens Start a case has no sample parameter: the held flag still makes it the sample build.
  const routeSample: string | undefined = undefined;
  assert.equal(isSampleBuild(routeSample ?? held?.sample, held?.text ?? ""), true);
  assert.equal(isSampleBuild(held?.sample, SAMPLE_NOTE), true);
  // A note changed after it came back is the resident's own, and builds as any other.
  assert.equal(isSampleBuild(held?.sample, `${SAMPLE_NOTE}, difficult airway`), false);
  releaseCapture("");
  const src = read("features", "capture", "CaptureSheet.tsx");
  // capture() reads the route's flag, or the held draft's.
  assert.match(src, /const demo = isSampleBuild\(sample \?\? held\?\.sample, text\);/);
  assert.doesNotMatch(src, /isSampleBuild\(sample, text\)/);
  // holdDraft hands the flag on (a second detour keeps it too).
  const hold = src.slice(src.indexOf("const holdDraft = () =>"), src.indexOf("const isBoard ="));
  assert.match(hold, /sample: sample \?\? held\?\.sample,/);
  // The note itself still comes back as it was, and the welcome card still types the sample in.
  assert.match(src, /useState\(\s*held\?\.text \?\? \(sample === "1" \? SAMPLE_NOTE : ""\),?\s*\);/);
});

test("U2.2b: 'Or start from' is the one heading; each set under it has a smaller label directly above its rows", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  assert.equal((src.match(/<Heading>Or start from<\/Heading>/g) ?? []).length, 1);
  assert.doesNotMatch(src, /<Heading>One of my checklists<\/Heading>|<Heading>A log template<\/Heading>/);
  // The label: a header for VoiceOver, the label text role (its size and Dynamic Type cap), muted, not uppercase.
  assert.match(
    src,
    // C1.3 (T-C1.3), table procedure: between the role's props and the style there was nothing. The capped label is also
    // read through the iOS Large Content Viewer (components/ui/Txt.tsx largeContent); role, cap and style are as they were.
    /const sectionLabel = \(title: string\) => \(\s*<Text\s+accessibilityRole="header"\s+\{\.\.\.roleProps\("label"\)\}\s+\{\.\.\.largeContent\(title\)\}\s+style=\{\{ \.\.\.textRoles\.label, color: theme\.muted, marginTop: 4 \}\}\s*>\s*\{title\}\s*<\/Text>\s*\);/,
  );
  assert.doesNotMatch(src, /textTransform/);
  const from = src.slice(src.indexOf("<Heading>Or start from</Heading>"));
  // Each label is followed only by its set's error, then the rows.
  assert.match(from, /\{sectionLabel\("One of my checklists"\)\}\s*\{fromError\("list:"\)\}\s*<RowGroup>/);
  assert.match(from, /\{sectionLabel\("A log template"\)\}\s*\{fromError\("template:"\)\}\s*<RowGroup>/);
  assert.equal((from.match(/<Heading>/g) ?? []).length, 1);
});

test("U2.2b: More options is a disclosure row in its own set; Just log it is the only secondary action (U3.2)", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  // U3.2 (S-082): the set holds More options (not when adding to a case) and what it discloses, Starters last;
  // Suggestions moved to the chip row (not on a board; once there is text, or always when adding to a case), which
  // comes before the set. U3.2 fix: a board keeps the set once it has text, and an open set stays whatever the read
  // turns the text into; only the empty board sheet (9 controls at 375x667, D-61) leaves More options out. On a board
  // the set opens with the board's own Manage board row (a row, not an outlined button), and does not repeat it below.
  assert.match(
    src,
    /\{!into \? \(\s*<RowGroup>\s*\{isBoard \? \(\s*<SheetRow title="Manage board" href="\/board\?manage=1" \/>\s*\) : null\}\s*\{!isBoard \|\| !!text\.trim\(\) \|\| options \? \(\s*<Row\s+title="More options"\s+expanded=\{options\}\s+onPress=\{\(\) => setOptions\(!options\)\}\s*\/>\s*\) : null\}\s*\{options \? \(\s*<SheetRow title="Detailed plan review" href="\/paste-plan\?fields=1" \/>\s*\) : null\}\s*\{options && !isBoard \? \(\s*<SheetRow title="Manage board" href="\/board\?manage=1" \/>\s*\) : null\}\s*\{options \? \(\s*<Row\s+title="Starters"\s+expanded=\{starters\}\s+onPress=\{\(\) => setStarters\(!starters\)\}\s*\/>\s*\) : null\}\s*<\/RowGroup>\s*\) : null\}/,
  );
  assert.match(src, /\{!isBoard && \(into \|\| text\.trim\(\)\) \? \(\s*<Button\s+title="Suggestions"[\s\S]{0,200}?\/>\s*\) : null\}/);
  const chip = src.search(/<Button\s+title="Suggestions"/);
  assert.ok(chip > 0 && chip < src.indexOf('title="More options"'));
  // The old outlined button is gone; the row keeps the visible title, its spoken name (scripts tap it by that name).
  assert.doesNotMatch(src, /<Button\s+subtle\s+title="More options"/);
  assert.equal((src.match(/title="More options"/g) ?? []).length, 1);
  // What it discloses opens in the same set, right under it, as rows (no outlined buttons under a list); dictation
  // follows the set, still before "Or start from".
  assert.doesNotMatch(src, /<SheetLink title="Detailed plan review"/);
  const open = src.indexOf("{!into && options ? dictate : null}");
  assert.ok(open > src.indexOf("</RowGroup>", src.indexOf('title="More options"')));
  assert.ok(open > 0 && open < src.indexOf("<Heading>Or start from</Heading>"));
  // A disclosed row is a Row that leaves through the sheet (useSheetExit), as SheetLink does.
  const sheet = read("features", "CaseEditorSheet.tsx");
  assert.match(
    sheet,
    /export function SheetRow\(\{ href, title \}: \{ href: Href; title: string \}\) \{\s*const exit = useSheetExit\(\);\s*return <Row title=\{title\} onPress=\{\(\) => exit\(href\)\} \/>;\s*\}/,
  );
  // U3.2 fix: a board's Manage board is a row in that set (SheetRow, chevron, fill and no border), never an outlined
  // button (SheetLink draws a subtle Button) sitting apart from the set.
  assert.doesNotMatch(src, /<SheetLink\b/);
  assert.equal((src.match(/<SheetRow title="Manage board" href="\/board\?manage=1" \/>/g) ?? []).length, 2);
  // Row reports the disclosure: chevron down or up, and its expanded state (components/ui/Row.tsx).
  const row = read("components", "ui", "Row.tsx");
  assert.match(row, /expanded === undefined \? "chevron-right" : expanded \? "chevron-up" : "chevron-down"/);
  assert.match(row, /aria-expanded=\{expanded\}/);
  // Under the primary only Just log it remains as a subtle (secondary) action.
  const primary = src.slice(src.indexOf("const primary = "), src.indexOf("if (consent)"));
  assert.equal((primary.match(/\bsubtle\b/g) ?? []).length, 1);
  assert.match(primary, /title="Just log it"\s+subtle/);
});

test("S-248: the drawn sheet paints the strip under the home bar in its own colour, so the page behind never shows", () => {
  const src = read("features", "CaseEditorSheet.tsx").replace(/\s+/g, " ");
  const drawn = src.slice(src.indexOf("<GuardedModal transparent={!pulls}"));
  assert.ok(drawn.length > 1000, "the drawn sheet was found");
  assert.match(src, /const safe = useSafeAreaInsets\(\);/);
  assert.match(
    drawn,
    /<SafeAreaView [^]*?\{safe\.bottom > 0 && \( <View pointerEvents="none" style=\{\{ position: "absolute", left: safe\.left, right: safe\.right, bottom: 0, height: safe\.bottom,[^]*?maxWidth: metrics\.contentWidth, backgroundColor: theme\.bg,[^]*?\)\} <KeyboardAvoidingView/,
    "behind the sheet, as tall as the inset, as wide as the sheet, in the sheet's ground",
  );
  // C3.6a (T-C3.6), table procedure: was the white of a pinned footer, else the ground. The footer is on the ground now.
  assert.match(read("features", "SheetFooter.tsx"), /backgroundColor: theme\.bg,/);
});

test("S-156: the native sheet's footer buttons stop growing at twice the size, so the note being typed stays in view", () => {
  const sheet = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  assert.match(
    sheet,
    /<FooterTextScale\.Provider value=\{nativeSheet \? FOOTER_TEXT_MAX_SCALE : undefined\}> \{actions\} <\/FooterTextScale\.Provider>/,
  );
  const button = fileText("components/ui/Button.tsx").replace(/\s+/g, " ");
  // C2.2 (T-C2.2), table procedure: was `const textMaxScale = ownMaxScale \?\? footerMaxScale;`. A button's own cap still
  // wins over the sheet's; without one the sheet's cap holds, and a longest word that needs a smaller size lowers it.
  assert.match(button, /const pinnedMaxScale = dockedMaxScale \?\? footerMaxScale;/);
  assert.match(button, /const caps = \[ownMaxScale \?\? wordFit, ownMaxScale === undefined \? pinnedMaxScale : dockedMaxScale\]\.filter\(\(n\) => n !== undefined\);/);
  assert.match(button, /const textMaxScale = caps\.length \? Math\.min\(\.\.\.caps\) : undefined;/);
  assert.match(button, /FOOTER_TEXT_MAX_SCALE = 2;/);
});

test("S-337: opened cold from a link, the native sheet keeps its bar below the status bar", () => {
  const sheet = fileText("features/CaseEditorSheet.tsx").replace(/\s+/g, " ");
  // C3.6d (S-255), table procedure: was `useState(() => nativeSheet && !router.canGoBack())`, asked while drawing, of which the router
  // warns. The same answer by its hook.
  assert.match(sheet, /const first = useFirstInApp\(\); const \[firstPage\] = useState\(nativeSheet && first\);/);
  assert.match(fileText("components/ui/StackPlace.ts"), /export const useFirstInApp = \(\): boolean => !useCanGoBack\(\);/);
  assert.match(sheet, /edges=\{firstPage \? \["top", "bottom", "left", "right"\] : \["bottom", "left", "right"\]\}/);
});
