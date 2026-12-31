/**
 * U2.6 (S-006, S-106): Today's first screen. The filing pill shows whenever a case is ready, the hero opens a case in
 * the room on its room stage, the capture copy no longer offers dictation (D-82), Today has one way into Preferences,
 * and the sections come in the order the first screen at 375×667 needs (capture, next case, pill, Repeat last, Crisis
 * chip). Source reads only; synthetic data nowhere needed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";
import { headerPrefsOnRoot } from "../content/routes";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { repeatLabels, repeatName } from "../features/log/repeat";
import { todayOrder, USE_MODES } from "../content/useModes";

const today = () => fileText("app/(tabs)/today/index.tsx");
const flat = (s: string) => s.replace(/\s+/g, " ");
const between = (s: string, from: string, to: string) => {
  const a = s.indexOf(from);
  const b = s.indexOf(to, a + 1);
  assert.ok(a >= 0, `missing ${from}`);
  assert.ok(b > a, `missing ${to} after ${from}`);
  return s.slice(a, b);
};

test("U2.6: Today's filing pill shows whenever a case is ready to file, in slate, never amber, red or purple", () => {
  const src = fileText("features/FilingReminder.tsx");
  const hook = between(src, "function useTodayReminder", "export function FilingStrip");
  assert.doesNotMatch(hook, /showOnToday/, "no Sunday or week-old gate on Today");
  assert.match(flat(hook), /\? filingReminder\(cases, states, reviews, today\) : null; return reminder;/);
  assert.doesNotMatch(src, /\bshowOnToday\b/, "the gate is not imported either");
  const pill = between(src, "export function FilingStrip", "export function WeeklyReminderOptIn");
  assert.match(pill, /borderRadius: 22,/, "U2.6b: radius.card, not the Crisis chip's pill (design-tokens allows 8, 12, 22, 999)");
  // C1.2 (S-829 point 3): the ground is the surface, not a tone fill alone; the only line it can draw is the palette's
  // edge (0 in light and dark), in the neutral line colour. Slate stays on the clipboard alone.
  assert.match(flat(pill), /borderRadius: 22, (\/\/.*? )?backgroundColor: t\.surface, borderWidth: t\.containerEdge, borderColor: t\.line, \}\}/);
  assert.deepEqual([...pill.matchAll(/border\w*(?:Width|Color): ([^,}]+)/g)].map((m) => m[1]), ["t.containerEdge", "t.line"], "S-134: a fill and no border of its own (04 §2.5)");
  assert.doesNotMatch(pill, /tones\.slate\.(line|fill)/);
  assert.equal([...pill.matchAll(/tones\.slate\b/g)].length, 1, "slate on the clipboard only");
  assert.doesNotMatch(pill, /danger|tones\.(amber|red|rose|purple|violet)|t\.(danger|suggest|warning)|AlertCircle/i);
  assert.match(pill, /minHeight: 48,/, "still a full-size target");
  // U2.6 fix 2: the pill's words are its title alone ("1 case is ready to file"), then a chevron; no second "File".
  assert.doesNotMatch(pill.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /<Txt[^>]*>\s*File\s*<\/Txt>/);
  assert.match(flat(pill), /<Txt bold>\{reminder\.title\}<\/Txt> <\/View> (\{\/\*.*?\*\/\} )?<View style=\{\{ marginTop: inset \}\}> <Icon name="chevron-right" color=\{t\.muted\} scale=\{fontScale\} \/> <\/View>/);
  // U2.6b fix 1: a full-width row led by its icon, then the title. S-141: ready to file is no hazard, so not the caution icon.
  assert.doesNotMatch(pill, /alignSelf: "flex-start"/, "the row spans the width");
  assert.doesNotMatch(pill, /maxWidth/);
  // C2.1 (T-C2.1), table procedure: the strip's two icons were Lucide's own at 18 (ClipboardCheck, and ChevronRight in the text's
  // ink); they are the kit's Icon at 20, the chevron muted, grown and placed as before.
  assert.match(flat(pill), /<View style=\{\{ marginTop: inset \}\}> <Icon name="check" color=\{t\.tones\.slate\.ink\} scale=\{fontScale\} \/> <\/View> <View style=\{\{ flex: 1 \}\}> <Txt bold>\{reminder\.title\}<\/Txt>/);
  assert.ok(pill.indexOf('<Icon name="check"') < pill.indexOf("{reminder.title}"), "the icon comes first");
  assert.match(src, /import \{ Icon, scaledIconSize \} from "\.\.\/components\/ui\/Icon";/);
  assert.doesNotMatch(src, /components\/ui\/icons"/, "no Lucide icon of its own");
  // U2.6b fix 2: both icons grow with the text as Icon.tsx scales a chip's mark, and sit on the title's first line.
  assert.match(pill, /const \{ fontScale \} = useWindowDimensions\(\);/);
  assert.match(pill, /const size = scaledIconSize\(20, fontScale\);/);
  assert.match(pill, /const inset = Math\.max\(0, \(lineFor\(16\) \* fontScale - size\) \/ 2\);/);
  assert.match(pill, /alignItems: "flex-start",/);
  assert.deepEqual([...flat(pill).matchAll(/<Icon [^>]*>/g)].map((m) => / scale=\{fontScale\}/.test(m[0])), [true, true], "both icons take the scaled size");
  assert.equal(flat(pill).split("style={{ marginTop: inset }}").length - 1, 2, "both icons sit on the first line");
  assert.doesNotMatch(pill, /size=\{18\}/);
  // Where it sits: under the next case, inside the first private section.
  const next = between(today(), "function TodayNext", "function TodayMore");
  assert.ok(next.indexOf('card(view.hero, "hero")') < next.indexOf("<FilingStrip />"));
});

test("U2.6: the hero opens a case in the room on the room stage, and every other case on its page", () => {
  const src = flat(today());
  assert.match(
    src,
    // S-948, table procedure: was every case. The case in the room opens on the OR tab; the rule stays for each other one.
    /onPress=\{\(\) => c\.inRoom \? openInRoom\(c\.inRoom\) : router\.push\( \(c\.stage === "room" \? `\$\{c\.href\}\?stage=room` : c\.href\) as never, \)\s?\}/,
  );
  // case/[id].tsx reads the same word.
  assert.match(fileText("app/case/[id].tsx"), /stage === "room" \? "room" : "prep"/);
});

test("U2.6 (D-82): the capture bar says paste or type, and nothing on it offers dictation", () => {
  const bar = between(today(), "function CaptureBar", "/** One of the two small cards");
  // C2.P (S-855 item 4), table procedure: was `<Txt bold>`; the same words, capped from AX1 so they keep to two lines.
  assert.match(bar, /<Txt bold maxScale=\{fontScale >= AX1 \? twoLines : undefined\}>Paste or type a case<\/Txt>/);
  assert.doesNotMatch(bar, /Paste, type or say/);
  // The only "say" or "dictate" left is the hint behind DICTATION_ENABLED, off in 2.0.
  const shown = bar.replace(/\/\/[^\n]*/g, "").replace(/DICTATION_ENABLED\s*\?\s*"[^"]*"/, "");
  assert.doesNotMatch(shown, /\bsay\b|dictat(e|ion)\b(?!_)/i);
});

test("U2.6: Today has exactly one Preferences entry, the foot button; no header gear", () => {
  assert.equal(headerPrefsOnRoot("/today"), false);
  assert.equal(headerPrefsOnRoot("/"), false, "the app's start opens Today");
  for (const root of ["/plan", "/or", "/log", "/library", "/or/tools"]) assert.equal(headerPrefsOnRoot(root), true, root);
  const src = today();
  assert.equal(src.split('title="Preferences, backups & about"').length - 1, 1);
  assert.doesNotMatch(src, /label="Preferences"/, "S-043: the foot button is named by its visible text");
  // Today's Screen takes no prop that could draw a header gear of its own.
  assert.match(src, /<Screen title=\{dayTitle\(today\)\}>/);
});

test("U2.6: Today's sections in first-screen order; the Crisis chip outside the lock, before the first-run cards", () => {
  const home = flat(today().slice(today().indexOf("export default function Home")));
  const order = [
    "<TodayDayLine />",
    "<StoreHealth />",
    "<SiriInboxBanner />",
    "<Private> <TodayNext /> </Private>",
    "<Private fallback={null}> <RepeatLast /> </Private>",
    "<TodayTools />",
    "<WelcomeDemo />",
    "<UseQuestion />",
    "<TrainingQuestion />",
    "todayOrder(p.use).map",
    '<Private key="cases" fallback={null}> <TodayMore /> </Private>',
    '<SearchBar key="search" />',
    "<TodayFavorites />",
    'title="Preferences, backups & about"',
  ];
  const at = order.map((s) => home.indexOf(s));
  order.forEach((s, i) => assert.ok(at[i] >= 0, `missing ${s}`));
  for (let i = 1; i < at.length; i++) assert.ok(at[i - 1] < at[i], `${order[i - 1]} before ${order[i]}`);
  // Inside the sections: capture, hero, pill; then the more row, the batch log and the two stat cards.
  const next = between(today(), "function TodayNext", "function TodayMore");
  assert.ok(next.indexOf("<CaptureBar />") < next.indexOf('card(view.hero, "hero")'));
  const more = between(today(), "function TodayMore", "/**\n * W-09");
  assert.ok(more.indexOf("moreLabel(view.more)") < more.indexOf("<LogTodayButton"));
  assert.ok(more.indexOf("<LogTodayButton") < more.indexOf("<StatCard"));
});

test("U2.6: no Next or Tools headings, and a skeleton while the cases load", () => {
  const src = today();
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{13\}`; re-aimed so it still guards after the sweep: the line must not come back as a size or as a role.
  assert.doesNotMatch(src, /<Txt muted bold (?:role="\w+"|size=\{13\})>\s*Next\s*<\/Txt>/);
  assert.doesNotMatch(src, /"Tools and favorites"|: "Tools"/);
  assert.doesNotMatch(src, /Loading your cases…/);
  assert.match(flat(src), /\{!loaded \|\| !workLoaded \? \( <Skeleton /);
});

test("U2.6: the pace ring and week bars are SVG pictures hidden from assistive tech, teal not red", () => {
  const charts = fileText("features/today/TodayCharts.tsx");
  assert.match(charts, /from "react-native-svg"/);
  assert.match(charts, /importantForAccessibility="no-hide-descendants"\s*accessibilityElementsHidden\s*aria-hidden/);
  assert.match(charts, /stroke=\{t\.accent\}/);
  assert.doesNotMatch(charts, /danger|tones\.(red|rose|purple|violet)/);
  assert.match(charts, /textRoles\.numeralLarge : textRoles\.numeral/);
  assert.doesNotMatch(charts, /reanimated/);
  // The card titles stay on Today, where source("today") reads them (S-044).
  assert.match(today(), /<PaceRing percent=\{pace\.percent\} \/>/);
  assert.match(today(), /<WeekBars days=\{view\.week\.days\} \/>/);
});

test("U2.6 fix: Repeat last shows the procedure name only; the spoken label keeps the rest of the copy", () => {
  // Synthetic cases only.
  const base = {
    kind: "procedure",
    caseId: "G-TEST1",
    date: "2027-01-01",
    yearInProgram: 1,
    ageBand: "18 to <65 years",
    site: "Main OR",
    attending: "Attending A",
    asa: 2,
    emergency: false,
    anesthesia: ["Epidural"],
    category: "Vaginal delivery",
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  } as unknown as AcgmeCase;
  const line = "Vaginal delivery · Epidural · 18 to <65 years · ASA 2";
  assert.equal(repeatName(base), "Vaginal delivery");
  assert.deepEqual(repeatLabels(base, line), {
    title: "Repeat last · Vaginal delivery",
    label: "Repeat last · Vaginal delivery · Epidural · 18 to <65 years · ASA 2",
  });
  // The resident's own short label wins; the label still starts with the visible words (WCAG 2.5.3).
  const own = { ...base, procedure: " Lap chole " } as AcgmeCase;
  const r = repeatLabels(own, line);
  assert.equal(r.title, "Repeat last · Lap chole");
  assert.ok(r.label.startsWith(r.title + " · Vaginal delivery"));
  assert.match(r.title, /^Repeat last ·/);
  // No category: the anesthesia; a pain case: its entry.
  assert.equal(repeatName({ ...base, category: undefined } as AcgmeCase), "Epidural");
  assert.equal(repeatName({ ...base, kind: "pain", pain: "Pain procedure" } as unknown as AcgmeCase), "Pain procedure");
  // Today uses it: the title is the short name and the label carries the summary.
  const src = flat(today());
  assert.match(src, /const repeat = last \? repeatLabels\(last, summary\(last\)\) : undefined;/);
  assert.match(src, /title=\{repeat\.title\} label=\{repeat\.label\}/);
});

test("U2.6 fix 2: only the Crisis chip moved up; the saved favorites stay at the foot of Today, behind the lock", () => {
  const src = today();
  const chip = between(src, "function TodayTools", "/**\n * S-055");
  assert.match(chip, /<CrisisChip \/>/);
  assert.doesNotMatch(chip, /favorites|usePreference|useLock/, "the chip row reads no favorites and never the lock");
  const fav = between(src, "function TodayFavorites", "/** W-13");
  assert.match(flat(fav), /const favorites = locked \? \[\] : shown; if \(!favorites\.length\) return null;/);
  assert.match(fav, /title=\{`All favorites \(\$\{shown\.length \+ more\}\)`\}/);
  assert.doesNotMatch(fav, /CrisisChip/);
  const home = src.slice(src.indexOf("export default function Home"));
  assert.equal(home.split("<TodayFavorites />").length - 1, 1);
  assert.equal(home.split("<TodayTools />").length - 1, 1);
});

test("U2.6 fix 2: a screen bar with nothing in it (Today outside tester builds) is not drawn, and the page keeps the top inset", () => {
  const kit = fileText("components/ui/index.tsx");
  const flatKit = flat(kit);
  assert.match(
    flatKit,
    /const bare = !back && !onBack && !headerPrefsOnRoot\(openedOn\) && !\(crisis && headerCrisisOnRoot\(openedOn\)\) && !feedbackInHeader\(/,
  );
  assert.match(kit, /\.\.\.\(bare \? \{ headerShown: false \} : null\),/);
  assert.match(kit, /paddingTop: bare \? insets\.top : 0/);
  // The path follows the screen only while it is in front, so a push over Today never redraws its bar.
  // C2.5 (T-C2.5), table procedure: was `if (pathname !== openedOn && navigation.isFocused()) setOpenedOn(pathname);` while
  // drawing, where isFocused() can still give the last page's answer; useHeld asks it in a layout effect.
  assert.match(kit, /const inFront = \(\) => navigation\.isFocused\(\);\s*const openedOn = useHeld\(pathname, inFront\);/);
  assert.match(fileText("components/ui/useHeldItems.ts"), /export function useHeld<T>\(now: T, inFront: \(\) => boolean, less: \(held: T\) => T = \(held\) => held, first: T = now\): T \{[\s\S]*?useLayoutEffect\(\(\) => \{\s*const next = inFront\(\) \? now : less\(kept\);\s*if \(next !== kept\) keep\(next\);\s*\}\);\s*return less\(kept\);/);
});

test("U2.6b: Pace and This week wrap by their own words, so no word breaks mid-way at the largest sizes", () => {
  const src = today();
  const more = between(src, "function TodayMore", "/**\n * W-09");
  assert.match(more, /<View style=\{\{ flexDirection: "row", flexWrap: "wrap", gap: 8 \}\}>\s*\{acgme \? \(\s*<StatCard/);
  const card = between(src, "function StatCard", "function useTodayCases");
  assert.match(flat(card), /flexGrow: 1, flexShrink: 1, flexBasis: "auto",/);
  assert.doesNotMatch(card, /\bflex: 1,/, "flex: 1 sets a zero basis, which squeezes both cards to half the row");
  assert.match(card, /minHeight: 48,/);
});

test("U2.6b fix 4 (W-13): a Learner's Today opens on Library search, as the use choice promises; once in every mode", () => {
  // The promise shown on Today's use question and in Preferences.
  const learner = USE_MODES.find((m) => m.id === "learner")!;
  assert.match(learner.firsts, /^Library search first/);
  assert.equal(todayOrder("learner")[0], "search");
  const home = flat(today().slice(today().indexOf("export default function Home")));
  // The screen follows todayOrder: search first comes from it, not from a second rule.
  assert.match(home, /const searchFirst = todayOrder\(p\.use\)\[0\] === "search";/);
  // For a Learner, search is drawn before the capture bar and the hero (TodayNext), so above the first-screen block.
  const first = home.indexOf("{searchFirst ? <SearchBar /> : null}");
  assert.ok(first >= 0, "the Learner's search bar is drawn first");
  assert.ok(first < home.indexOf("<Private> <TodayNext /> </Private>"));
  assert.ok(home.indexOf("<SiriInboxBanner />") < first, "after the storage and Siri notices, as before");
  // Everyone else keeps it after the cases, and a Learner never sees it twice.
  assert.match(home, /\) : searchFirst \? null : \( <SearchBar key="search" \/> \),/);
  assert.equal(home.split("<SearchBar").length - 1, 2, "one search bar per mode: the first-place one or the later one");
  // The first-screen block keeps its order behind search (capture, hero, pill, Repeat last, Crisis chip).
  assert.ok(home.indexOf("<Private> <TodayNext /> </Private>") < home.indexOf("<TodayTools />"));
});

test("U2.6b fix 3: the case card's eyebrow has its own full-width line, and the count drops under a squeezed title", () => {
  const card = flat(fileText("components/flow/CaseCard.tsx"));
  // The eyebrow sits above the title-and-count row, not inside the title column beside the count.
  assert.doesNotMatch(card, /<View style=\{\{ flex: 1 \}\}> \{when/);
  // (No style named, so the pin also holds once U1.6c's count-under-title column style joins the row.)
  // C2.R (design critic), table procedure: was `{when}`; the same line, which on the hero may also name the attending.
  assert.match(card, /const eyebrow = split\?\.when \?\? when;/);
  assert.match(card, /<View> \{when && !compact \? <Text [^>]*>\{eyebrow\}<\/Text> : null\} <View style=/);
  // The title column keeps at least two thirds of the row; a count too wide for the rest wraps under the title.
  assert.match(card, /flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4/);
  assert.match(card, /\{ \.\.\.rowFill, minWidth: "66%" \}/);
});
