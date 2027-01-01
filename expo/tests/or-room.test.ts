import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileText, ROOT } from "./helpers/source";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { caseRoomChecklist } from "../content/caseRoom";
import { addRoomChecklist, startFromText, toggleCaseItem } from "../content/caseWorkspace";
import { increasedContrast, orDim, orDimOn, orPalette, palettes } from "../constants/theme";
import { loggedCaseCard, otherCaseCard } from "../features/case/orCaseCards";
import { preferencesStore } from "../services/data";
import { orTabShown, roomBarShown, roomWords } from "../content/shell";
import { checklistProgress } from "../content/caseSections";
import { batchParts, batchTitle } from "../features/log/logBatch";

// U4.2 (S-086 OR tab root and in-room view, S-108 no filled primary on OR). Synthetic cases only.

const or = fileText("app/(tabs)/or/index.tsx");
const noCase = or.slice(or.indexOf('title="In the OR"'), or.indexOf("function RoomRow("));
const withCase = or.slice(or.indexOf("if (current)"), or.indexOf('title="In the OR"'));

test("U4.2: OR-dim follows dark by default; the resident can set it on or off", () => {
  assert.equal(orDimOn(undefined, true), true, "absent follows dark");
  assert.equal(orDimOn("auto", true), true);
  assert.equal(orDimOn("auto", false), false);
  assert.equal(orDimOn("on", false), true);
  assert.equal(orDimOn("off", true), false);
  // The OR tab's palette: OR-dim when on, the app's own palette (the same object) when off.
  assert.equal(orPalette(palettes.dark, undefined, undefined), orDim);
  assert.equal(orPalette(palettes.light, "auto", "standard"), palettes.light);
  assert.equal(orPalette(palettes.light, "on", "standard"), orDim);
  assert.equal(orPalette(palettes.dark, "off", "standard"), palettes.dark);
  // Increased contrast raises OR-dim as it raises the app's palettes (Y-06a), and the object is kept.
  assert.equal(orPalette(palettes.dark, "auto", "increased"), increasedContrast(orDim));
  assert.equal(orPalette(palettes.dark, "auto", "increased"), orPalette(palettes.dark, "on", "increased"));
});

test("U4.2: the stored OR-dim setting is one of auto, on or off; absent stays readable", () => {
  const valid = (preferencesStore as unknown as { validate: (v: unknown) => boolean }).validate;
  const base = { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "" };
  assert.equal(valid(base), true);
  for (const orDim of ["auto", "on", "off"]) assert.equal(valid({ ...base, orDim }), true, orDim);
  for (const orDim of ["dim", true, 1, null]) assert.equal(valid({ ...base, orDim }), false, String(orDim));
});

test("U4.2 fix pass 2: the whole OR stack draws inside the OR-dim provider, so its tools and crisis pages match its root", () => {
  const stack = fileText("app/(tabs)/or/_layout.tsx");
  assert.match(stack, /<PaletteContext\.Provider value=\{palette\}>\s*<ThemeProvider value=\{theme\}>\s*<SafetyNet>\s*<MotionStack \/>/);
  // Y-02: the stack's cards take a navigation theme built from the same palette, so no light ground sits behind them.
  assert.match(stack, /const theme = useMemo\(\(\) => navTheme\(palette, palette\.dark \? DarkTheme : DefaultTheme\), \[palette\]\);/);
  // The stack's bar and ground come from MotionStack's own useTheme, inside the provider: no per-screen override.
  assert.doesNotMatch(or, /PaletteContext|navigation\.setOptions|orPalette/);
});

test("S-108: no filled action button on the OR tab without a case; Start a case is the kit's unfilled button", () => {
  for (const m of noCase.matchAll(/<Button\b[^>]*?(\/>|>)/g)) assert.match(m[0], /\b(subtle|plain)\b/, m[0]);
  // The room settings are the kit's Choice (subtle chips); the room row draws no button of its own.
  assert.doesNotMatch(or.slice(or.indexOf("function RoomRow(")), /<Button\b/);
  // Lead decision (Q1, option b): the same control as the case view's Start another case, with its title, hint and route.
  assert.match(
    noCase,
    // S-940, table procedure: was /case/new, a page that the sheet took the place of while it was still coming in.
    /<Button\s+subtle\s+title="Start a case \(plan, checklist, log\)"\s+hint="Your case opens here: checklist, drugs, calculators, notes and logging\."\s+onPress=\{\(\) => router\.push\("\/capture"\)\}\s*\/>/,
  );
  assert.match(withCase, /<Button\s+subtle\s+title="Start another case"/);
  assert.doesNotMatch(noCase, /<RowGroup>|<Row\b/);
  // Log today's cases is drawn without the fill on both views, through the kit's FilledButtons rule (Today keeps its
  // own); the button's file is unchanged, its D-51 batch rules included.
  assert.equal(or.split("<LogTodayButton").length - 1, 2);
  assert.match(withCase, /<FilledButtons\.Provider value=\{false\}>\s*<LogTodayButton min=\{2\} \/>\s*<\/FilledButtons\.Provider>/);
  assert.match(noCase, /<FilledButtons\.Provider value=\{false\}>\s*<LogTodayButton \/>\s*<\/FilledButtons\.Provider>/);
  const log = fileText("features/log/LogTodayButton.tsx");
  assert.doesNotMatch(log, /FilledButtons/, "the button sets no fill rule of its own");
  // The no-case subtitle keeps its safety wording verbatim (no source was read for a change).
  assert.match(
    or,
    /const meta =\s*"Crisis references first\. Call for help\. Use the locally adopted emergency pathway\.";/,
  );
});

test("S-108 fix pass 1: no filled action button on the OR tab with a case; the case's log bar is subtle there", () => {
  // The OR tab's own buttons around the case.
  for (const m of withCase.matchAll(/<Button\b[\s\S]*?\/>/g)) assert.match(m[0], /\b(subtle|plain)\b/, m[0]);
  assert.match(withCase, /<CasePage\s+initialStage=\{stage\}\s+place="or"/);
  // CasePage's log bar (W-17, "Case done · log it") keeps its fill on the case page and is subtle in the OR place.
  const page = fileText("features/case/CasePage.tsx");
  const footer = page.slice(page.indexOf("<ScreenFooter>"), page.indexOf("</ScreenFooter>"));
  assert.match(footer, /<Button\s+title=\{view\.action\}\s+subtle=\{place === "or"\}/);
  assert.equal(footer.split("<Button").length - 1, 1, "one button in the log bar");
});

const now = new Date("2026-12-10T12:00:00Z");
const start = startFromText(
  "Lap chole",
  "2026-12-10",
  { yearInProgram: 1, site: "Main OR" },
  [],
  "case-or-1",
  now,
  checklistFor,
  (id) => id,
  (l) => checklistsForLabel(l).map((k) => k.setupId),
)!.case;
const c = addRoomChecklist(start, caseRoomChecklist(start), now).case;

test("U4.2: another case on the OR tab is drawn as Today draws it, with the shared case card", () => {
  const today = otherCaseCard(c, "2026-12-10");
  assert.equal(today.title, "Lap chole");
  assert.equal(today.when, "Today");
  assert.equal(today.stage, "room");
  assert.ok(today.total > 0 && today.done === 0);
  // Fix pass 2 (density): the switcher card carries no next-step line on the OR tab.
  assert.equal(today.next, undefined);
  // B04 (S-093): the case still asks for its ASA class and age, so neither placeholder is drawn; answered, both are.
  assert.deepEqual(today.facts, []);
  assert.deepEqual(otherCaseCard({ ...c, asks: undefined }, "2026-12-10").facts, ["ASA 2", "12 to <65 years"]);
  const tomorrow = otherCaseCard(c, "2026-12-09");
  assert.equal(tomorrow.when, "Tomorrow");
  assert.equal(tomorrow.stage, "planned");
  assert.equal(otherCaseCard(toggleCaseItem(c, 0, now), "2026-12-09").stage, "preparing");
  // Fix pass 8 (rule 2): grouped cards (fill, no border) in one surface with hairlines between them, as on Plan.
  assert.match(withCase, /<RowGroup>\s*\{others\.map\(\(c\) => \(\s*<CaseCard\s+key=\{c\.id\}\s+\{\.\.\.otherCaseCard\(c, today, cases\)\}\s+grouped\s+onPress=\{\(\) => router\.push\(`\/case\/\$\{c\.id\}\?stage=room`\)\}\s*\/>\s*\)\)\}\s*<\/RowGroup>/);
  assert.doesNotMatch(or, /Switch to \$\{/);
});

test("U4.2: a case logged today says what it owes on the caution line, or its status word first", () => {
  const owes = loggedCaseCard(c, "done", undefined, ["Attending"]);
  assert.equal(owes.stage, "toFinish");
  assert.deepEqual(owes.owed, ["Attending"]);
  assert.ok(!owes.facts.includes("Ready to file"));
  const ready = loggedCaseCard(c, "ready", "Ready to file", []);
  assert.equal(ready.stage, "ready");
  assert.equal(ready.facts[0], "Ready to file");
  assert.ok(ready.facts.length <= 4);
  assert.equal(loggedCaseCard(c, "filed", "Filed", []).stage, "filed");
  // ADR-001: a case changed since filing never looks ready to file again; nor does a date not yet fileable.
  assert.equal(loggedCaseCard(c, "changed", "Changed since filing", []).stage, "planned");
  assert.equal(loggedCaseCard(c, "ready", "Can be filed from Mon 14 Dec", []).stage, "planned");
  assert.equal(loggedCaseCard(c, "ready", "Logged", []).facts[0], "Logged");
  // Fix pass 8 (rule 2): grouped, in one surface with hairlines between the cards (RowGroup), as on Plan.
  assert.match(or, /<CaseCard\s+key=\{c\.id\}\s+\{\.\.\.card\}\s+wrap\s+grouped\s+onPress=\{\(\) => router\.push\(`\/case\/\$\{c\.id\}`\)\}/);
  assert.match(or, /<Txt bold>\{`Logged today \(\$\{doneToday\.length\}\)`\}<\/Txt>\s*<RowGroup>\s*\{doneToday\.map\(/);
  const cards = or.split("<CaseCard").slice(1).map((x) => x.slice(0, x.indexOf("/>")));
  assert.equal(cards.length, 2);
  for (const x of cards) assert.match(x, /^\s[\s\S]*\bgrouped\b/, "every case card on OR is grouped");
  // Fix pass 4 (states): a logged case carries no checklist count (no "0/19" beside "Ready to file"), as on the Log tab.
  for (const card of [owes, ready, loggedCaseCard(c, "filed", "Filed", []), loggedCaseCard(c, "changed", "Changed since filing", [])])
    assert.deepEqual([card.done, card.total], [0, 0]);
  assert.ok(checklistProgress(c.checklist).total > 0, "the synthetic case has a checklist, so the count is dropped on purpose");
  // Its facts line wraps there instead of being cut, through U4.1's wrap (CaseCard unchanged; one line elsewhere).
  const card = fileText("components/flow/CaseCard.tsx");
  // C2.R (S-852 item 6, S-863 item 10), table procedure: was `wrap ? undefined : 1` and the joined facts; the hero wraps
  // too, and a wrapped line breaks between facts. A plain row still keeps one line.
  assert.match(card, /const wraps = wrap \|\| hero;/);
  assert.match(card, /<Text\s+numberOfLines=\{wraps \? undefined : 1\}\s+style=\{\{ color: t\.muted, fontSize: typeScale\.subhead\.size/);
  // A logged card has no next line, so wrap changes only its facts.
  for (const card of [owes, ready]) assert.equal(card.next, undefined);
});

test("U4.2: in the OR tab's in-room view the checklist lines are larger, for gloved hands", () => {
  const page = fileText("features/case/CasePage.tsx");
  assert.match(page, /<CaseSections c=\{c\} save=\{save\} view=\{view\} place=\{place\} \/>/);
  const sections = fileText("features/CaseSections.tsx");
  assert.match(sections, /const large = place === "or";/);
  assert.match(sections, /onOpenChange=\{\(v\) => setOpen\(g\.section, v\)\}\s*large=\{large\}/);
  // C3.3 (T-C3.3), table procedure: was the same without `dim`; a ticked line's ink is the muted one (tests/tick-fold-c33.test.ts).
  assert.match(sections, /rich=\{<Highlighted text=\{it\.text\} tone="slate" size=\{large \? 17 : 16\} dim=\{it\.done\} \/>\}\s*large=\{large\}/);
  const item = fileText("components/flow/TodoItem.tsx");
  assert.match(item, /const min = glove \|\| large \? metrics\.gloveTarget : metrics\.target;/);
  assert.match(item, /large\s*\?\s*\{ \.\.\.textRoles\.body, fontSize: typeScale\.body\.size, lineHeight: typeScale\.body\.line \}/);
  const section = fileText("components/flow/ChecklistSection.tsx");
  assert.match(section, /minHeight: glove \|\| large \? metrics\.gloveTarget : metrics\.target,/);
});

test("U4.2: the native tab bar's accessory names the case in the room, never while locked, and opens the OR tab", () => {
  const ios = fileText("components/shell/NativeShellTabs.ios.tsx");
  const hook = ios.slice(ios.indexOf("function useRoomCaseTitle"), ios.indexOf("export default function NativeShellTabs"));
  assert.match(hook, /const \{ locked, hidden \} = useLock\(\);\s*if \(locked \|\| hidden\) return undefined;/);
  assert.ok(hook.indexOf("if (locked || hidden)") < hook.indexOf("roomCase("), "the lock check comes first");
  // S-948, table procedure: was currentCase and `current.draft.date <= today` here. The rule is roomCase's now (content/caseNow.ts;
  // tests/room-page-s948.test.ts: tomorrow's case is none), which Today's and Plan's cards ask too.
  assert.match(hook, /const current = roomCase\(cases, today\);\s*return current\s*\?/);
  assert.match(ios, /\{room \? \(\s*<NativeTabs\.BottomAccessory>/);
  // S-527: never over the steps of a crisis page or over Today's Crisis chip.
  assert.match(ios, /const shown = roomBarShown\(usePathname\(\)\);/);
  assert.match(ios, /const room = shown \? title : undefined;/);
  for (const p of ["/", "/today", "/today/", "/or", "/or/tools", "/or/crisis/mh", "/or/crisis/last"]) assert.equal(roomBarShown(p), false, p);
  for (const p of ["/plan", "/log", "/library", "/log/rotations", "/today/about", "/orders/x"]) assert.equal(roomBarShown(p), true, p);
  assert.match(ios, /router\.navigate\("\/\(tabs\)\/or"\)/);
  // The web and JavaScript shells are unchanged: the stub imports nothing.
  assert.doesNotMatch(fileText("components/shell/NativeShellTabs.tsx"), /BottomAccessory/);
  // No keep-awake (D-97).
  assert.doesNotMatch(or + ios, /keep-awake|KeepAwake/);
});

test("U4.2 fix pass 2: the JavaScript tab bar takes OR-dim while any screen of the OR tab is in front, and only then", () => {
  for (const p of ["/or", "/or/", "/or/tools", "/or/crisis/malignant-hyperthermia", "/or/block-checklist"]) assert.equal(orTabShown(p), true, p);
  for (const p of ["/today", "/", "/order", "/orders/x", "/log", "/tool/x"]) assert.equal(orTabShown(p), false, p);
  const layout = fileText("app/(tabs)/_layout.tsx");
  // Fix pass 3: the palette and the test are the shared chrome hook's (components/shell/orChrome.ts, pinned below).
  assert.match(layout, /const \{ chrome: dim, room \} = useOrChrome\(\);/);
  // The bar reads the focused tab's options (BottomTabBar's focusedOptions), so the OR tab's own options carry the dim
  // ground, line and tints; every other tab keeps screenOptions.
  const or = layout.slice(layout.indexOf('name="or"'), layout.indexOf('name="log"'));
  assert.match(or, /\.\.\.\(room\s*\?\s*\{\s*tabBarActiveTintColor: dim\.accent,\s*tabBarInactiveTintColor: dim\.muted,\s*tabBarStyle: \{ \.\.\.tabBarStyle, backgroundColor: dim\.chrome, borderTopColor: dim\.line \}/);
  // C2.1 (T-C2.1), table procedure: was `<HeartPulse color=`; the same heart through the icon map. C2.5 (T-C2.5), table
  // procedure: was the heart; it is the iPhone tab bar's own monitor trace.
  assert.match(or, /<Icon name="room" size=\{24\} color=\{room \? dim\.danger : t\.danger\} \/>/);
  assert.match(layout, /screenOptions=\{\{\s*headerShown: false,\s*tabBarActiveTintColor: t\.accent,\s*tabBarInactiveTintColor: t\.muted,\s*tabBarStyle,/);
});

test("U4.2 fix pass 2: the panel's words match what OR-dim covers", () => {
  // The provider wraps the OR stack, so "this tab" is true: the root, its tools and its crisis pages all dim.
  assert.match(or, /Auto dims this tab whenever Gas is dark\./);
  assert.match(fileText("app/(tabs)/or/_layout.tsx"), /PaletteContext\.Provider/);
});

/** The app's own source files a file imports (relative imports only), resolved as Metro would on the web or iOS. */
function localImports(rel: string): string[] {
  const out: string[] = [];
  for (const m of fileText(rel).matchAll(/from "(\.{1,2}\/[^"]+)"/g)) {
    const base = normalize(join(dirname(rel), m[1]));
    const hit = [".tsx", ".ts", "/index.tsx", "/index.ts"].map((x) => base + x).find((f) => existsSync(join(ROOT, f)));
    if (hit) out.push(hit);
  }
  return out;
}

test("S-108 fix pass 3: no button of the case on the OR tab is a filled primary, its nested parts included", () => {
  // The kit Button: under FilledButtons false a would-be filled button draws as subtle; plain and danger keep their look.
  const theme = fileText("components/ui/theme.tsx");
  assert.match(theme, /export const FilledButtons = React\.createContext\(true\);/);
  const button = fileText("components/ui/Button.tsx");
  assert.match(button, /const filled = useContext\(FilledButtons\);\s*if \(!filled && !plain && !danger\) subtle = true;/);
  // S-236: the ground is worked out once (`ground`) and drawn on the button, or on the iOS bar button's inner face.
  const at = button.indexOf("const ground = plain");
  assert.ok(at > 0 && button.indexOf("subtle = true;") < at, "decided before the style");
  // AsyncButton draws the kit Button, so it follows the same rule.
  assert.match(fileText("components/ui/Appear.tsx"), /<Button\s+title=\{busy \? busyTitle : title\}[\s\S]*?subtle=\{subtle\}/);
  // The OR tab draws its one CasePage inside the provider.
  assert.equal(or.split("<CasePage").length - 1, 1);
  assert.match(withCase, /<FilledButtons\.Provider value=\{false\}>\s*<CasePage\s+initialStage=\{stage\}\s+place="or"[^>]*\/>\s*<\/FilledButtons\.Provider>/);
  // Everything the case draws on the OR tab, followed through its imports: the board's class confirmation
  // (BoardAsks) and the inline edit's Save (CaseSections) are inside, and no part turns fills back on.
  const seen = new Set<string>();
  const queue = ["features/case/CasePage.tsx"];
  while (queue.length) {
    const f = queue.pop()!;
    if (seen.has(f) || f.startsWith("components/ui/")) continue;
    seen.add(f);
    queue.push(...localImports(f).filter((x) => /\.tsx$/.test(x)));
  }
  for (const f of ["features/case/BoardAsks.tsx", "features/CaseSections.tsx", "features/case/AskChoice.tsx", "features/case/FinishCase.tsx"])
    assert.ok(seen.has(f), `${f} is drawn by the case`);
  for (const f of seen) assert.doesNotMatch(fileText(f), /FilledButtons\.Provider/, `${f} sets its own fill rule`);
});

test("U4.2 fix pass 3: the status bar and both tab bars follow OR-dim while a screen of the OR tab is in front", () => {
  const chrome = fileText("components/shell/orChrome.ts");
  // K1, table procedure: was `dim !== t && orTabShown(pathname)`. Start a case over the OR tab is a sheet with a path of its own.
  assert.match(
    chrome,
    /const t = useTheme\(\);\s*const dim = orPalette\(t, usePreference\("orDim"\), usePreference\("contrast"\)\);\s*const pathname = usePathname\(\);\s*const sheet = openedFromOr\(useRootNavigationState\(\) as NavStateLike, "capture"\) && pathname === "\/capture";\s*const room = dim !== t && \(orTabShown\(pathname\) \|\| sheet\);\s*return \{ chrome: room \? dim : t, room \};/,
  );
  // The status bar: drawn from the chrome palette, so OR-dim set on while Gas is light gives light status-bar text.
  const root = fileText("app/_layout.tsx");
  assert.match(root, /const \{ chrome \} = useOrChrome\(\);/);
  assert.match(root, /<StatusBar style=\{chrome\.dark \? "light" : "dark"\} \/>/);
  assert.doesNotMatch(root, /<StatusBar style=\{t\.dark/);
  // The native tab bar and its accessory: every colour comes from the chrome palette; the app's own palette is not read.
  const ios = fileText("components/shell/NativeShellTabs.ios.tsx");
  // S-166, table procedure (program §4.4): was `const { chrome: t } = useOrChrome();`. The same palette, held until a tab appears.
  assert.match(ios, /export default function NativeShellTabs\(\) \{[\s\S]*?const \{ chrome \} = useOrChrome\(\);[\s\S]*?useFirstLayout\(chrome, /);
  assert.doesNotMatch(ios, /useTheme/);
  // C2.5 (T-C2.5), table procedure: was `backgroundColor={t.chrome}` on every iPhone; iOS 26 draws its glass and no ground.
  assert.match(ios, /const TAKES_GROUND = iosMajor\(Platform\.Version\) < 26;/);
  assert.match(ios, /backgroundColor=\{TAKES_GROUND \? t\.chrome : undefined\}/);
  // OR-dim on and Gas light: the chrome is dim on the OR tab only.
  assert.equal(orPalette(palettes.light, "on", "standard").dark, true);
  assert.equal(orTabShown("/or/tools"), true);
  assert.equal(orTabShown("/case/case-or-1"), false, "a case page pushed over the tab is outside the OR stack");
});

test("U4.2 fix pass 8 (copy, density): the room control, closed, is one word at the defaults and names only a changed setting", () => {
  // Both defaults (glove off, OR-dim auto): one plain word, so the control costs the first screen one word (D-61).
  assert.equal(roomWords(false, "auto"), "Display");
  // A changed setting is named in full; a default one is not named at all.
  assert.equal(roomWords(true, "auto"), "Glove mode on");
  assert.equal(roomWords(false, "on"), "OR-dim on");
  assert.equal(roomWords(false, "off"), "OR-dim off");
  assert.equal(roomWords(true, "on"), "Glove mode on · OR-dim on");
  // Never the shorthand that reads as an instruction ("Glove off") or the jargon ("Dim auto").
  for (const g of [false, true])
    for (const d of ["auto", "on", "off"] as const) {
      const w = roomWords(g, d);
      assert.doesNotMatch(w, /Glove off|Dim auto|\bauto\b/, w);
      assert.ok(w.split(/\s+/).filter((x) => x !== "·").length <= 6, w);
    }
  assert.doesNotMatch(or, /"Glove · Dim"/);
});

test("U4.2 fix pass 4 (hierarchy): with a case, Other cases follow the active case's page, never between its title and its meta and tools", () => {
  const page = withCase.indexOf("<CasePage");
  const other = withCase.indexOf("<Txt bold>Other cases</Txt>");
  const picker = withCase.indexOf("{...otherCaseCard(c, today, cases)}");
  const batch = withCase.indexOf("<LogTodayButton min={2} />");
  assert.ok(page > 0 && other > page && picker > other && batch > page, "other cases and the batch button after the case");
  assert.ok(withCase.indexOf("<CrisisChip />") < page, "the Crisis chip stays first");
});

test("U4.2 fix pass 4 (rule 11): without a case, the chip's row, then the AX subtitle, then Start a case", () => {
  const chip = noCase.indexOf("<RoomRow>\n        <CrisisChip />");
  const meta = noCase.indexOf("{early ? <Txt muted>{meta}</Txt> : null}");
  // C2.2 (round 3 read), table procedure: the button is now under the tab's unfilled rule, so it stands two spaces deeper.
  const start = noCase.indexOf('<Button\n          subtle\n          title="Start a case');
  assert.ok(chip > 0, "the Crisis chip in its row");
  assert.ok(meta > chip, "the subtitle at AX sizes follows the chip");
  assert.ok(start > meta, "Start a case follows the subtitle");
  assert.ok(noCase.indexOf("<Button") === start, "no button of the tab before Start a case");
});

test("U4.2 fix pass 7 (hierarchy): with nothing filled on OR, Case done · log it alone carries the action colour's label and hairline", () => {
  const button = fileText("components/ui/Button.tsx");
  assert.match(button, /const ring = focal && subtle && !danger && !plain && !selected;/);
  assert.ok(button.indexOf("subtle = true;") < button.indexOf("const ring"), "decided after the OR tab's subtle rule");
  assert.match(button, /const line = selected \|\| ring\s*\? t\.accent\s*: plain\s*\? "transparent"/);
  assert.match(button, /borderColor: line,/);
  // The label: the plain button's first (pinned in log-flow.test.ts), then the focal one's, its line's. C2.2 (round 3 read),
  // table procedure: a plain button here takes the text colour, so the focal button alone carries the action colour.
  assert.match(button, /color: plain\s*\? filled\s*\? t\.accent\s*: t\.text\s*: ring\s*\? line\s*: subtle/);
  const page = fileText("features/case/CasePage.tsx");
  const footer = page.slice(page.indexOf("<ScreenFooter>"), page.indexOf("</ScreenFooter>"));
  assert.match(footer, /<Button\s+title=\{view\.action\}\s+subtle=\{place === "or"\}\s+focal=\{place === "or"\}/);
  // The one focal button: no other button in the app sets it (Confirm ASA, Before logging ASA, Start another case and
  // Start a case stay neutral).
  for (const f of ["app/(tabs)/or/index.tsx", "features/case/BoardAsks.tsx", "features/case/CasePrep.tsx", "features/CaseSections.tsx", "features/log/LogTodayButton.tsx"])
    assert.doesNotMatch(fileText(f), /\bfocal=/, f);
  assert.equal(page.split("focal=").length - 1, 1);
});

test("S-086 (critic, OR at 375 pt): the batch button's drawn title is one line; Finish later is its caption", () => {
  // The drawn head carries no clause; the clause is the caption, and the spoken name is still the whole title.
  assert.deepEqual(batchParts("today", 2, 2, 0, 1), { head: "Log all of today's cases (2)", detail: "Finish later for 1" });
  assert.doesNotMatch(batchParts("today", 2, 2, 0, 1).head, /·/);
  assert.deepEqual(batchParts("earlier", 2, 2, 0, 1), { head: "Log earlier cases (2)", detail: "Finish later for 1" });
  // No caption with nothing to finish later, with cases left for a look, or with nothing to log.
  assert.deepEqual(batchParts("today", 3, 3, 0, 0), { head: "Log all of today's cases (3)" });
  assert.deepEqual(batchParts("today", 2, 1, 1, 1), { head: "Log 1 of today's cases · 1 to check" });
  assert.deepEqual(batchParts("today", 2, 0, 2, 0), { head: "Check today's cases (2)" });
  assert.equal(batchTitle("today", 2, 2, 0, 1), "Log all of today's cases (2) · Finish later for 1");
  // The caption is drawn from parts.detail, muted at 13 pt, and hidden from screen readers (the label says it).
  const src = fileText("features/log/LogTodayButton.tsx").replace(/\s+/g, " ");
  assert.match(src, /const parts = batchParts\(group, rows\.length, split\.log\.length, split\.check\.length, incomplete\);/);
  assert.match(
    src,
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; the same 13/19 text, now through the secondary role.
    /if \(!parts\.detail\) return button; return \( <View style=\{\{ gap: 4 \}\}> \{button\} <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden> <Txt muted role="secondary"> \{parts\.detail\} <\/Txt>/,
  );
});

test("S-086 (critic, rule 2): the four Tools in the room tiles are plain, a fill and no border", () => {
  const tools = or.slice(or.indexOf("<Txt bold>Tools in the room</Txt>"), or.indexOf("</Grid>"));
  const tiles = tools.split("<Tile").slice(1).map((x) => x.slice(0, x.indexOf("/>")));
  assert.equal(tiles.length, 4);
  for (const t of tiles) assert.match(t, /\n\s+plain\n/, t);
});
