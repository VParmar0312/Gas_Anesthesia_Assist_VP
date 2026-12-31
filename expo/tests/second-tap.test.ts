/**
 * S-409 to S-418: a second tap never does something nobody chose, and nothing is lost without a way back. The parts a
 * unit test can hold; the rest is measured on the web export by scripts/second-tap-check.js.
 */
import test from "node:test";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { loggedToday } from "../content/caseNow";
import { tickedNote } from "../content/caseSections";
import { newCase, redoEvent, removeItems, toggleCaseItem, undoEvent, undoable, type GasCase } from "../content/caseWorkspace";
import { BOUNCE_MS, SAME_SPOT, spotGuard } from "../utils/tapGuard";
import { fileText } from "./helpers/source";

const now = new Date("2026-12-21T12:00:00Z");
const later = new Date("2026-12-21T12:00:05Z");
const code = (f: string) => fileText(f).replace(/\s+/g, " ");

test("S-409 to S-416: after a tap changed what is under the finger, the same spot takes no tap for BOUNCE_MS; anywhere else does at once", () => {
  let at = 10_000;
  const spot = spotGuard(() => at);
  assert.equal(spot.down(200, 700), false, "the first tap");
  at += 20;
  spot.changed();
  at += 130;
  assert.equal(spot.down(204, 697), true, "150 ms later, where Delete was");
  at += 200;
  assert.equal(spot.down(200, 700), true, "a refused tap ends nothing");
  at = 10_020 + BOUNCE_MS;
  assert.equal(spot.down(200, 700), false, "a refused tap did not extend the wait");
  // Another control, at any time after the change: it can only have been meant.
  spot.changed();
  at += 1;
  assert.equal(spot.down(200, 700 + SAME_SPOT + 1), false);
  assert.equal(spot.down(200, 700), false, "and the wait is over");
  // Nothing changed under the finger: a double tap is two taps (a tick taken back, a stepper).
  at += 5_000;
  assert.equal(spot.down(50, 50), false);
  at += 90;
  assert.equal(spot.down(50, 50), false);
});

test("S-409 to S-416: only the tap that made the change starts the wait, and a clock set back never locks a control out", () => {
  let at = 10_000;
  const spot = spotGuard(() => at);
  spot.changed();
  assert.equal(spot.down(10, 10), false, "nothing was tapped before");
  const first = spot.last();
  at += 300;
  spot.down(300, 300);
  spot.changed(first);
  assert.equal(spot.down(300, 300), false, "the button tapped first went; the last tap was on another");
  at += 1_000;
  spot.changed();
  assert.equal(spot.down(300, 300), false, "a page that changes by itself later is not that tap's doing");
  spot.changed();
  at = 0;
  assert.equal(spot.down(300, 300), false);
});

test("S-409 to S-416: the root view asks the guard at every touch; a kit button that leaves, and a page that opens, tell it", () => {
  assert.match(code("app/_layout.tsx"), /const bounceGuard = useBounceGuard\(\);[\s\S]*<GestureHandlerRootView [^>]*\{\.\.\.bounceGuard\}>/);
  const root = code("features/useBounceGuard.ts");
  // C3.7 (S-888 item 61), table procedure: was without the number of fingers.
  // S-951, table procedure: was pageX and pageY; on an iPhone it is the place on the screen, the same under a page sheet as before it.
  assert.match(root, /onStartShouldSetResponderCapture: \(e\) => \{ [^{}]*\{[^{}]*\}; const ios = Platform\.OS === "ios"; spot\.down\(\(ios && at\.screenX\) \|\| at\.pageX, \(ios && at\.screenY\) \|\| at\.pageY, at\.touches\?\.length\);/);
  assert.match(root, /useLayoutEffect\(\(\) => spot\.changed\(\), \[path\]\)/, "S-416: Crisis and All tools");
  assert.match(root, /if \(!spot\.refused\(\) \|\| !e\.detail\) return;/, "a click from the keyboard or a screen reader is never stopped");
  assert.match(code("components/ui/useLeaveGuard.ts"), /useLayoutEffect\( \(\) => \(\) => \{ if \(pressed\.current\) spot\.changed\(pressed\.current\); \}, \[\], \)/);
  // C3.2 (T-C3.2), table procedure (program §4.4): Button had a guard of its own; it is the kit's press now, which
  // tells the guard before the caller's own press-in, with the engine and without it.
  assert.match(code("components/ui/Button.tsx"), /<PressableScale\b/, "S-409, S-410, S-411, S-414");
  assert.doesNotMatch(code("components/ui/Button.tsx"), /<Pressable\b|onPressIn/);
  assert.equal(code("components/ui/PressableScale.tsx").split("mayLeave(); onPressIn?.(e);").length - 1, 2, "a Toast's Undo");
  assert.match(code("features/CrisisChip.tsx"), /onPress=\{\(\) => router\.push\(CRISIS_LIST\)\} once \/>/);
});

test("S-409 to S-416: a refused touch presses nothing, and still scrolls the page it lands on (iPhone)", () => {
  let at = 10_000;
  const spot = spotGuard(() => at);
  spot.down(200, 700);
  spot.changed();
  at += 150;
  spot.down(200, 700);
  assert.equal(spot.refused(), true);
  spot.down(200, 500);
  assert.equal(spot.refused(), false, "each touch has its own answer");
  // iOS stops every scroll view under a view that takes the touch, so the root only looks; each Pressable asks.
  assert.match(code("features/useBounceGuard.ts"), /spot\.down\(\(ios && at\.screenX\) \|\| at\.pageX, \(ios && at\.screenY\) \|\| at\.pageY, at\.touches\?\.length\); return false; \},/);
  const pressable = code("components/ui/Pressable.tsx");
  assert.match(pressable, /refused\.current = spot\.refused\(\); if \(!refused\.current\) onPressIn\?\.\(e\);/);
  assert.match(pressable, /if \(!refused\.current \|\| !\("changedTouches" in e\.nativeEvent\)\) act\(e\);/, "VoiceOver's press is not a touch");
  assert.match(pressable, /onPress=\{unlessRefused\(onPress\)\} onLongPress=\{unlessRefused\(onLongPress\)\}/);
  const root = resolve(__dirname, "..");
  const own = ["app", "components", "features"].flatMap((d) =>
    readdirSync(resolve(root, d), { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => `${d}/${f}`),
  );
  assert.ok(own.length > 100);
  const unasked = own.filter((f) =>
    [...fileText(f).matchAll(/import [^;]*?from ["']react-native["']/g)].some((m) => /\b(Pressable|Touchable\w+)\b/.test(m[0])),
  );
  assert.deepEqual(unasked, ["components/ui/Pressable.tsx"], "a press that does not ask the guard");
});

test("S-409: a bounce onto a hidden word in the identifier review does not keep the word", () => {
  // The words are nested Text, not Pressables, so they ask the guard themselves.
  assert.match(
    code("features/DeidReview.tsx"),
    /if \(!spot\.refused\(\) \|\| !\("changedTouches" in e\.nativeEvent\)\) toggle\(s\.text\);/,
  );
});

test("S-409 to S-416: the wait ends when the time of day stands still", (t) => {
  t.mock.method(Date, "now", () => 1_000);
  let ticks = 10_000;
  t.mock.method(performance, "now", () => ticks);
  const spot = spotGuard();
  spot.down(200, 700);
  spot.changed();
  ticks += BOUNCE_MS - 1;
  assert.equal(spot.down(200, 700), true);
  ticks += 1;
  assert.equal(spot.down(200, 700), false);
});

test("S-412: deleting, moving, ticking, dismissing or accepting a line tells the guard", () => {
  const list = code("features/CaseSections.tsx");
  assert.match(list, /spot\.changed\(\); if \(\(await run\(\{ kind: "remove", index: k \}, ""\)\) === "saved"\)/);
  assert.match(list, /spot\.changed\(\); run\(\{ kind: "move", index: k, with: w \}, ""\);/);
  assert.match(list, /if \(ticked \|\| was\.some\(\(i\) => i\.suggested && !now\(i\)\?\.suggested\)\) spot\.changed\(\);/);
});

test("S-416, from the sweep: an answer in the log sheet, its Other, a linked tool's button and the row under a closed fold are not tapped by a bounce", () => {
  const card = code("components/flow/QuestionCard.tsx");
  assert.match(card, /spot\.changed\(\); onAnswer\(next\.answer\);/);
  assert.match(card, /onPress=\{\(\) => \{ spot\.changed\(\); setOther\(true\); \}\}/);
  assert.match(code("features/case/AddToCase.tsx"), /<Button key="open" subtle title=\{`On the case · open/);
  assert.match(code("features/case/Details.tsx"), /if \(opened\[f\.title\]\) spot\.changed\(\);/, "a fold that closes shortens the page");
});

test("S-413: the dantrolene dose is revealed as the refusal is, once per Calculate, and spoken", () => {
  const page = code("app/(tabs)/or/crisis/[protocolId].tsx");
  assert.match(page, /<Revealed key=\{`dose-\$\{bolus\.tries\}`\} say=\{dose \? `Initial bolus amount \$\{dose\.doseMg\} mg\. Vials required to supply this amount: \$\{dose\.vials\}\.` : undefined\} > \{dose && \(/);
  const revealed = code("features/Refused.tsx");
  assert.match(revealed, /if \(say && Platform\.OS !== "web"\) AccessibilityInfo\.announceForAccessibility\(say\);/);
  assert.match(revealed, /aria-live=\{say && Platform\.OS === "web" \? "polite" : undefined\}/);
  assert.match(revealed, /spot\.changed\(\);/, "the page moves under the finger");
});

/** Synthetic case: a setup's three items, and one field the plan filled. */
function planned(): GasCase {
  const c = newCase("case-1", { kind: "procedure", caseId: "G-7K3Q9", date: "2026-12-22" } as unknown as AcgmeCase, "manual", "x", now);
  const item = (text: string, source: string) => ({ text, phase: "Before", source, done: false }) as GasCase["checklist"][number];
  return {
    ...c,
    draft: { ...c.draft, site: "Main OR" } as AcgmeCase,
    checklist: [item("Warmer on", "manual"), item("Suction on", "setup:a"), item("Blood in the room", "setup:a"), item("Second IV", "setup:a")],
    setupIds: ["setup:a"],
    status: "prepared",
    history: [
      ...c.history,
      { at: now.toISOString(), input: "manual", added: "+3 items from Setup A", source: "setup:a", fields: [{ field: "site", before: undefined, after: "Main OR" }] },
    ] as GasCase["history"],
  };
}

test("S-414: Redo after undoing a setup gives back the case as it was, and keeps what was done in between", () => {
  const was = planned(), k = undoable(was)[0];
  const off = undoEvent(was, k, later);
  assert.deepEqual(off.checklist.map((i) => i.text), ["Warmer on"]);
  assert.deepEqual({ ...redoEvent(off, was, k, later), updatedAt: "" }, { ...was, updatedAt: "" });
  // A line ticked and a site typed before Redo stay.
  const busy = { ...toggleCaseItem(off, 0, later), draft: { ...off.draft, site: "Endoscopy" } as AcgmeCase };
  const back = redoEvent(busy, was, k, later);
  assert.deepEqual(back.checklist.map((i) => `${i.text} ${i.done}`), ["Warmer on true", "Suction on false", "Blood in the room false", "Second IV false"]);
  assert.equal(back.draft.site, "Endoscopy");
  assert.deepEqual(undoable(back), [k], "it can be undone again");
  assert.equal(redoEvent(back, was, k, later), back, "a second Redo does nothing");
});

test("S-414: Redo after undoing a removal takes the same lines off again", () => {
  const was = removeItems(planned(), [1, 3], "removed 2 items", now).case, k = undoable(was)[0];
  const off = undoEvent(was, k, later);
  assert.equal(off.checklist.length, 4);
  assert.deepEqual({ ...redoEvent(off, was, k, later), updatedAt: "" }, { ...was, updatedAt: "" });
});

test("S-414, S-417: the case page's message carries its way back", () => {
  // S-595: each way back is handed to its own save too, so it is still offered when the phone refused it.
  assert.match(code("features/case/CaseHistory.tsx"), /const redo: WayBack = \{ title: "Redo", onPress: \(\) => void save\(\(x\) => redoEvent\(x, c, k, new Date\(\)\), redo\), \}; say\(fontScale >= ACCESSIBILITY_SCALE \? "Undone\." : `Undone: \$\{c\.history\[k\]\.added\}\.`, redo\)/);
  assert.match(code("features/CaseSections.tsx"), /const ticked = view\.stage === "room" \? [^;]*: undefined;[\s\S]*const undo: WayBack = \{ title: "Undo",[\s\S]*, undo\), \}; say\([^;]*, undo, true\);/);
  const page = code("features/case/CasePage.tsx");
  assert.match(page, /<CaseSay\.Provider value=\{say\}>/);
  // C3.2 (T-C3.2), table procedure (program §4.4): was drawn in the footer at once and gone at once. It leaves in
  // 120 ms on the page; on the OR tab still at once, so two are never there over the Crisis row (D-74).
  assert.match(page, /const message = shown\.message \? <Toast \{\.\.\.shown\} \/> : null;/);
  assert.match(page, /<ScreenFooter> (?:\{\/\*[^}]*\*\/\} )?\{place === "or" \? message : <MotionLeave>\{message\}<\/MotionLeave>\}/);
});

test("S-417: a ticked line is named short enough to sit beside Undo", () => {
  assert.equal(tickedNote("Suction on."), "Ticked “Suction on.”.");
  assert.equal(tickedNote("Acute cholecystitis: if septic, treat first"), "Ticked “Acute cholecystitis…”");
});

test("S-415: a calculator in a sheet over the case gives its answers to the page, which forgets them on Close and on lock", () => {
  const held = code("features/useHeldAnswers.ts");
  assert.match(held, /const \{ locked \} = useLock\(\); const held = useState<HeldAnswers>\(null\); if \(locked && held\[0\]\) held\[1\]\(null\);/);
  assert.doesNotMatch(held.replace(/\/\*\*.*?\*\//g, ""), /[sS]tore\b|AsyncStorage/, "memory only");
  for (const f of ["features/CaseTools.tsx", "features/case/CaseSuggestions.tsx"]) {
    const src = code(f);
    assert.match(src, /onCancel=\{\(\) => \{ setInPlace\(null\); held\[1\]\(null\); \}\}/, f);
    assert.match(src, /<ToolPanel [^<]*held=\{held\} \/>/, f);
  }
  assert.match(code("features/ToolPanel.tsx"), /\[changed, setValues\] = held \?\? own,/);
});

test("S-418: tomorrow's case logged today is on the OR tab's 'Logged today'; one logged on an earlier evening is not", () => {
  const today = "2026-12-21";
  const c = (id: string, date: string, loggedAt?: Date): GasCase =>
    ({ ...planned(), id, draft: { ...planned().draft, date }, loggedAt: loggedAt?.toISOString() }) as GasCase;
  const evening = new Date(2026, 11, 21, 21, 40); // local time, whatever zone the test runs in
  const cases = [
    c("tomorrow", "2026-12-22", evening),
    c("not logged", "2026-12-22"),
    c("logged yesterday", "2026-12-22", new Date(2026, 11, 20, 21, 40)),
    c("next week", "2026-12-28", evening),
    c("an old case", "2026-12-14", evening),
    c("today", today, new Date(2026, 11, 20, 21, 40)),
  ];
  assert.deepEqual(loggedToday(cases, today).map((x) => x.id), ["tomorrow", "today"]);
  const tab = code("app/(tabs)/or/index.tsx");
  assert.match(tab, /if \(c\.draft\.date !== today\) card\.when = "Tomorrow";/);
  assert.match(tab, /<Screen key=\{current\.id\} title=\{current\.draft\.procedure \?\? "Your case"\}/, "the tab starts at its top");
  assert.match(code("features/V1Frame.tsx"), /\(\) => \(\) => \{ if \(!shown\.current\) return; shown\.current = false; navigation\.setOptions\(\{ headerTitle: "" \}\); \}, \[navigation, title\]/);
});
