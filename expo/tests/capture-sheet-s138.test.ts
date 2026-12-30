/**
 * S-138 (Y-11b): the native capture sheet's leftovers from the U2.2 review. Synthetic text only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  blockSheetDismiss,
  savingAnnouncement,
  sheetGestureEnabled,
} from "../content/editorLayout";
import { metrics } from "../constants/theme";
import {
  draftToHold,
  heldCapture,
  holdCapture,
  releaseCapture,
} from "../content/captureHold";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

test("S-138 (1): a second case's held draft never wipes the first one's", () => {
  for (const into of ["", "case-1", "case-2"]) releaseCapture(into);
  holdCapture({ into: "case-2", text: "add an arterial line" });
  holdCapture({ into: "", text: "lap chole", date: "2026-12-19" });
  holdCapture({ into: "case-1", text: "add a block" });
  assert.equal(heldCapture("case-2")?.text, "add an arterial line");
  assert.deepEqual(heldCapture(""), {
    into: "",
    text: "lap chole",
    date: "2026-12-19",
  });
  assert.equal(heldCapture("case-1")?.text, "add a block");
  // Nothing worth keeping forgets only that page's draft.
  holdCapture({ into: "case-1", text: "  " });
  assert.equal(heldCapture("case-1"), undefined);
  assert.equal(heldCapture("case-2")?.text, "add an arterial line");
  assert.equal(heldCapture("")?.text, "lap chole");
  // A save that has begun forgets only its own page's draft (draftToHold unchanged).
  holdCapture(
    draftToHold({ into: "", text: "lap chole", date: "2026-12-19", saving: true }),
  );
  assert.equal(heldCapture(""), undefined);
  assert.equal(heldCapture("case-2")?.text, "add an arterial line");
  // Releasing one page leaves the others.
  holdCapture({ into: "", text: "TKA" });
  releaseCapture("case-2");
  assert.equal(heldCapture("case-2"), undefined);
  assert.equal(heldCapture("")?.text, "TKA");
  // The held copy is not the caller's object, and reading gives a copy.
  const draft = { into: "case-3", text: "add a central line" };
  holdCapture(draft);
  draft.text = "changed";
  const got = heldCapture("case-3");
  assert.equal(got?.text, "add a central line");
  if (got) got.text = "changed too";
  assert.equal(heldCapture("case-3")?.text, "add a central line");
  for (const into of ["", "case-3"]) releaseCapture(into);
  // Memory only: the module still imports nothing (no storage), and holds a Map keyed by the page.
  const src = read("content", "captureHold.ts");
  assert.doesNotMatch(src, /^import /m);
  assert.match(src, /const held = new Map<string, HeldCapture>\(\);/);
  assert.doesNotMatch(src, /let held\b/);
});

test("S-138 (5): the native sheet cannot be swiped down while a save runs", () => {
  for (const nativeSheet of [true, false])
    for (const busy of [true, false])
      assert.equal(
        sheetGestureEnabled({ nativeSheet, busy }),
        !(nativeSheet && busy),
        JSON.stringify({ nativeSheet, busy }),
      );
  // Together with blockSheetDismiss: while saving the swipe is off (not blocked and asked), so the save's own
  // router.replace is never blocked and the sheet never closes half-way.
  assert.equal(blockSheetDismiss({ nativeSheet: true, guard: true, busy: true }), false);
  assert.equal(sheetGestureEnabled({ nativeSheet: true, busy: true }), false);
  const hook = read("features", "useSheetGesture.ts");
  // Only the native sheet sets it: a drawn sheet must not override its host screen's gesture (the kit's Screen).
  assert.match(
    hook,
    /useEffect\(\(\) => \{\s*if \(!nativeSheet\) return;\s*navigation\.setOptions\(\{\s*gestureEnabled: sheetGestureEnabled\(\{ nativeSheet, busy \}\),?\s*\}\);\s*\}, \[navigation, nativeSheet, busy\]\);/,
  );
  const editor = read("features", "CaseEditorSheet.tsx");
  const call = editor.indexOf("useSheetGesture(nativeSheet, busy);");
  assert.ok(call > 0 && call < editor.indexOf("return ("), "called before the first return");
});

test("S-138 (6): 'Saving…' is announced on the phone and in a polite live region on the web", () => {
  assert.equal(savingAnnouncement(true), "Saving…");
  assert.equal(savingAnnouncement(false), undefined);
  const editor = read("features", "CaseEditorSheet.tsx");
  assert.match(editor, /const saving = savingAnnouncement\(busy\);/);
  assert.match(
    editor,
    /useEffect\(\(\) => \{\s*if \(saving && Platform\.OS !== "web"\)\s*AccessibilityInfo\.announceForAccessibility\(saving\);\s*\}, \[saving\]\);/,
  );
  assert.ok(editor.indexOf("const saving = ") < editor.indexOf("return ("));
  // The web: an off-screen polite live region inside the drawn sheet, empty until a save starts.
  const drawn = editor.slice(editor.indexOf("<GuardedModal"));
  assert.match(
    drawn,
    /\{Platform\.OS === "web" \? \(\s*<Text\s+accessibilityLiveRegion="polite"\s+aria-live="polite"[\s\S]{0,400}?>\s*\{saving \?\? ""\}\s*<\/Text>\s*\) : null\}/,
  );
});

test("S-138 (7): on the native sheet Cancel and Crisis stay on one row, their text capped like the stack's bar", () => {
  // components/ui/styles.ts imports react-native, so its value is read from the source.
  assert.match(read("components", "ui", "styles.ts"), /^export const BAR_TEXT_MAX_SCALE = 1\.3;$/m);
  const editor = read("features", "CaseEditorSheet.tsx");
  assert.match(editor, /import \{ BAR_TEXT_MAX_SCALE \} from "\.\.\/components\/ui\/styles";/);
  // C3.6a (T-C3.6), table procedure: was `flexWrap: nativeSheet ? "nowrap" : "wrap"`. One row on both sheets.
  assert.doesNotMatch(editor, /flexWrap/);
  // Cancel: the body size the stack's Back uses (17 pt, typeScale.body), capped, one line; it is the control that
  // shrinks (and truncates) in the row, so Crisis is never pushed past the sheet's edge.
  const close = editor.slice(editor.indexOf("const bar = ("), editor.indexOf('title="Discard"'));
  const nativeClose = close.slice(close.indexOf("<PressableScale"), close.indexOf("</PressableScale>"));
  assert.match(
    nativeClose,
    /minHeight: glove \? metrics\.gloveTarget : 44,\s*(?:\/\/[^\n]*\s*)*minWidth: side \+ space\.xs,\s*(?:\/\/[^\n]*\s*)*flexShrink: 1,/,
  );
  assert.match(
    nativeClose,
    /<Text\s+maxFontSizeMultiplier=\{BAR_TEXT_MAX_SCALE\}\s+numberOfLines=\{1\}\s+style=\{\{\s*fontSize: typeScale\.body\.size,\s*lineHeight: typeScale\.body\.line,\s*color: link,\s*\}\}\s*>\s*\{confirm \? "Keep editing" : closeLabel\}/,
  );
  assert.doesNotMatch(nativeClose, /textRoles\./);
  // Crisis and Discard cap their text only (capText), not the bar layout: they keep the kit's 48 pt target and grow
  // to the glove target in glove mode, level with Cancel; neither is a bar button and neither may shrink.
  // C2.R (S-863 item 13), table procedure: was `capText={nativeSheet}` on both; the drawn sheet caps them too (at the
  // largest text its bar was four stacked rows on an iPhone SE), so the cap no longer depends on the sheet.
  assert.match(editor, /<Button\s+capText\s+title="Crisis"\s+danger\s+onPress=/);
  // C3.6c (T-C3.6, S-888 item 78), table procedure: was `danger subtle`, the look of Crisis beside it. No pill at all.
  assert.match(editor, /<Button\s+capText\s+title="Discard"\s+danger\s+plain\s+disabled/);
  assert.doesNotMatch(editor, /capText=\{/);
  const bar = editor.slice(editor.indexOf("const bar = ("), editor.indexOf("const pinned = "));
  assert.ok(bar.length > 0, "the bar is found");
  assert.doesNotMatch(bar, /\bbar=/);
  assert.equal((bar.match(/flexShrink:/g) ?? []).length, 1, "only Cancel shrinks");
  const button = read("components", "ui", "Button.tsx");
  // capText sets only the text cap (and the iOS large content viewer); glove mode is still decided by bar alone.
  assert.match(button, /const glove = useGlove\(\) && !bar;/);
  assert.match(button, /glove && \{ minHeight: metrics\.gloveTarget, paddingVertical: 16 \},/);
  assert.match(
    button,
    /const textCap: Pick<TextProps, "maxFontSizeMultiplier"> = capText\s*\?\s*\{ maxFontSizeMultiplier: BAR_TEXT_MAX_SCALE \}\s*:\s*\{\};/,
  );
  assert.match(button, /maxFontSizeMultiplier=\{bar \? BAR_TEXT_MAX_SCALE : undefined\}\s*\{\.\.\.textCap\}/);
  assert.match(
    button,
    /capText && Platform\.OS === "ios"\s*\?\s*\{ accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title \}/,
  );
  assert.doesNotMatch(button, /capText &&[^\n]*minHeight|capText \? \{ minHeight/);
  // The kit Button sets no flexShrink, so Crisis keeps React Native's default 0 and is never squeezed.
  assert.doesNotMatch(button, /flexShrink/);
  // Crisis keeps a 44 pt target or more: the kit's 48 pt button, the glove target in glove mode.
  assert.match(read("components", "ui", "styles.ts"), /button: \{\s*minHeight: 48,/);
  assert.ok(metrics.gloveTarget >= 44);
});

test("S-138 (3): a cold-opened capture link closes onto the app's start, not an empty stack", () => {
  const capture = read("features", "capture", "CaptureSheet.tsx");
  // With nothing under it, Cancel opens the app's start (app/index.tsx: Today, or Plan for a planner), as the kit's
  // Back does; no longer the Plan tab for everyone.
  assert.match(
    capture,
    /if \(router\.canGoBack\(\)\) router\.back\(\);\s*(?:\/\/[^\n]*\s*)*else router\.replace\("\/"\);/,
  );
  assert.doesNotMatch(capture, /router\.replace\("\/\(tabs\)\/plan"\)/);
  assert.match(read("components", "ui", "index.tsx"), /router\.canGoBack\(\) \? router\.back\(\) : router\.replace\("\/"\)/);
  assert.match(read("app", "index.tsx"), /return <Redirect href=\{startRoute\(p\.use\)\} \/>;/);
});

test("S-138 (4): both lock covers draw in one frame; the sheet's cover keeps its card and crisis in reach", () => {
  const host = read("features", "AppLock.tsx");
  const frame = host.slice(host.indexOf("function CoverFrame("), host.indexOf("export function GuardedSheet("));
  assert.ok(frame.length > 0, "CoverFrame comes before GuardedSheet");
  assert.match(
    frame,
    /<ScrollView\s*style=\{\[\s*fill \? StyleSheet\.absoluteFill : \{ flex: 1 \},\s*\{ backgroundColor: t\.bg \},\s*\]\}\s*contentContainerStyle=\{\{\s*flexGrow: 1,\s*justifyContent: "center",\s*gap: 12,\s*paddingTop: insets\.top \+ 20,\s*paddingBottom: insets\.bottom \+ 20,\s*paddingLeft: insets\.left \+ 20,\s*paddingRight: insets\.right \+ 20,/,
    "S-513: it scrolls, for text larger than the screen; S-247: clear of the side strip of an iPhone Duo",
  );
  // S-513: at the accessibility sizes the card is its title and Unlock, so crisis under it is in view.
  assert.match(host, /const large = useWindowDimensions\(\)\.fontScale >= ACCESSIBILITY_SCALE;[\s\S]*?\{large \? null : <Txt muted>/);
  const sheet = host.slice(host.indexOf("export function GuardedSheet("), host.indexOf("export function AppLockCover("));
  const cover = sheet.slice(sheet.indexOf('if (show === "cover")'), sheet.indexOf("return <>{children}</>;"));
  assert.match(cover, /return \(\s*<CoverFrame>\s*<UnlockCard \/>/);
  assert.match(cover, /<\/CoverFrame>\s*\);\s*$/);
  // The order on the locked sheet: unlock card, crisis protocols, room tools; then the page only when not covered.
  assert.ok(cover.indexOf("<UnlockCard />") < cover.indexOf('title="Crisis protocols"'));
  assert.ok(cover.indexOf('title="Crisis protocols"') < cover.indexOf('title="Tools in the room"'));
  assert.ok(sheet.indexOf('if (show === "blank")') < sheet.indexOf('if (show === "cover")'));
  assert.ok(sheet.indexOf('if (show === "cover")') < sheet.indexOf("return <>{children}</>;"));
  // The root cover: the same frame over the whole window, blank in the background.
  const root = host.slice(host.indexOf("export function AppLockCover("), host.indexOf("export function AppLockSettings("));
  assert.match(root, /return \(\s*<CoverFrame fill>\s*\{hidden \? null : \(\s*<>\s*<UnlockCard \/>/);
  assert.equal((host.match(/paddingLeft: insets\.left \+ 20/g) ?? []).length, 1, "one frame, not two copies");
});

test("S-138 (2): the sheet still steps aside with dismissTo (accepted, with its reason written at leaveSheet)", () => {
  const editor = read("features", "CaseEditorSheet.tsx");
  const doc = editor.slice(editor.indexOf("U2.2 fix: from the native sheet"), editor.indexOf("const letGo = () =>"));
  assert.match(doc, /S-138 \(2\), accepted as it is:/);
  assert.match(editor, /router\.dismissTo\(href\);/);
});
