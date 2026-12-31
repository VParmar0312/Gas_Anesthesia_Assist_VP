/**
 * U4.5 (S-089): the crisis list and protocol page. All 13 v1.0.0 protocols are rows on /or/crisis; a step ticks
 * without Start (the tick starts the clock); the elapsed timer is pinned below the page; Copy summary copies the ticked
 * step titles with their clock times and writes nothing.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { Store } from "../services/store";
import type { CrisisSession } from "../services/data";
import {
  STRAY_TICK_WINDOW_MS,
  clockTitle,
  crisisSummary,
  dropStrayTick,
  elapsedLabel,
  overEarlier,
  startedTitle,
  tickStep,
  type StrayTick,
} from "../utils/crisisSteps";
import { dateTitle, datesInWords } from "../utils/dayTitle";
import { sources } from "../content/sources";
import { v1CrisisTo2, v1OnlyCrisisEntries, isV1OnlyCrisis } from "../content/crisisList";
import { crisisEntries } from "../content/catalog";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { crises } from "../content/crises";
import { roleCaps as textRoleCaps } from "../constants/theme";
import * as steps from "../utils/crisisSteps";
import { highlightParts } from "../utils/highlight";
import { screen } from "./helpers/screen";

const root = join(__dirname, "..");
const page = readFileSync(join(root, "app", "(tabs)", "or", "crisis", "[protocolId].tsx"), "utf8");
const list = readFileSync(join(root, "app", "(tabs)", "or", "crisis", "index.tsx"), "utf8");

test("S-089: ticking a step with no event starts one at that time with the step ticked", () => {
  const t0 = Date.UTC(2026, 0, 1, 9, 0, 0);
  const other: CrisisSession = { protocol: "last", startedAt: 1, checked: ["2"] };
  const out = tickStep([other], "mh", "3", t0);
  assert.deepEqual(out, [other, { protocol: "mh", startedAt: t0, checked: ["3"] }]);
  // A second tick on the same step unticks it; the start time stays.
  const again = tickStep(out, "mh", "3", t0 + 5000);
  assert.deepEqual(again.find((s) => s.protocol === "mh"), { protocol: "mh", startedAt: t0, checked: [] });
  assert.deepEqual(again[0], other, "another protocol's event is untouched");
  // The page no longer hides the tick until Start is pressed, and keeps the storage-loading guard.
  assert.doesNotMatch(page, /\{session && \(\s*<Check/);
  assert.match(page, /tickStep\(v, id, step, at\)/);
  assert.match(page, /if \(!loaded\)\s*return setFailure\(/);
});

test("S-089: the summary lists ticked step titles verbatim with their tick times; untimed after a reload", () => {
  const mh = crises.find((c) => c.id === "mh")!;
  const time = (ms: number) => `T+${(ms - 1000) / 1000}s`;
  const text = crisisSummary(
    { title: "Malignant hyperthermia", actions: mh.actions },
    { startedAt: 1000, checked: ["3", "1", "2"] },
    new Map([
      ["1", 31000],
      ["3", 91000],
    ]),
    time,
    time,
  );
  assert.equal(
    text,
    [
      "Malignant hyperthermia",
      "Event started T+0s",
      `1. ${mh.actions[0].title}, ticked T+30s`,
      `2. ${mh.actions[1].title}, ticked (time not kept)`,
      `3. ${mh.actions[2].title}, ticked T+90s`,
    ].join("\n"),
  );
  assert.match(
    crisisSummary({ title: "X", actions: mh.actions }, { startedAt: 0, checked: [] }, new Map(), time, time),
    /No steps ticked\.$/,
  );
});

test("S-089: Copy summary writes nothing to storage (a counting store) and the session gains no field", async () => {
  const data = new Map<string, string>();
  let writes = 0;
  const kv = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      writes += 1;
      data.set(k, v);
    },
  };
  const valid = (v: unknown): v is CrisisSession[] => Array.isArray(v);
  const store = new Store<CrisisSession[]>(kv, "gas:crisis:v1", [], valid);
  await store.load();
  await store.update((v) => tickStep(v, "mh", "1", 5000));
  const afterTick = writes;
  assert.ok(afterTick > 0, "the tick itself is saved");
  const tickedAt = new Map([["1", 5000]]);
  const session = store.snapshot().data[0];
  assert.deepEqual(Object.keys(session).sort(), ["checked", "protocol", "startedAt"], "no new stored field");
  const mh = crises.find((c) => c.id === "mh")!;
  crisisSummary({ title: "Malignant hyperthermia", actions: mh.actions }, session, tickedAt);
  assert.equal(writes, afterTick, "building the summary wrote nothing");
  // The page's copy handler reads and copies only.
  const start = page.indexOf("const copySummary = () => {");
  assert.ok(start > 0);
  const body = page.slice(start, page.indexOf("\n  };\n", start));
  assert.match(body, /Clipboard\.setStringAsync\(/);
  assert.doesNotMatch(body, /\.update\(|setItem/);
  assert.match(page, /title=\{copied \? "Summary copied" : "Copy summary"\}/);
});

test("S-089: the elapsed timer and Copy summary are pinned in the screen footer, not the header", () => {
  // S-235: iOS takes a line's height from its first span, so the label carries the time's line height; with its own
  // (19 pt) the time's digits were cut off at the top on the iPhone.
  assert.match(
    page,
    /<ScreenFooter>[\s\S]*<Text\s+style=\{\{\s*color: t\.muted,\s*fontSize: textRoles\.secondary\.fontSize,\s*lineHeight: textRoles\.numeralLarge\.lineHeight,\s*\}\}\s*>\s*Elapsed\s*<\/Text>\s*<Txt role="numeralLarge">\s*\{Math\.floor\(elapsed \/ 60\)\}[\s\S]*<Txt size=\{12\} muted>\s*Wall clock, not a dosing alarm\s*<\/Txt>[\s\S]*onPress=\{copySummary\}[\s\S]*<\/ScreenFooter>/,
    "a muted Elapsed label, the time alone in the numeral role, and the caveat beside the pinned timer",
  );
  // The step tick and the dantrolene confirm tick are flat rows inside the step panel (Y-05a), not boxes in a box.
  const flatPage = page.replace(/\s+/g, " ");
  assert.ok(flatPage.includes('<Check label="Action acknowledged (clinical reassessment still required)" flat'));
  assert.ok(flatPage.includes('<Check label="I confirmed measured weight and the available formulation." flat'));
  assert.doesNotMatch(page, /actions=\{/, "no header-right item (S-160)");
});

test("S-089: the dantrolene helper sits inside MH step 3's panel with its three gates", () => {
  assert.equal(crises.find((c) => c.id === "mh")!.actions[2].title, "Give dantrolene and reassess");
  assert.match(page, /\{id === "mh" && a\.id === "3" && dantroleneHelper\}\s*<\/Step>/);
  const helper = page.slice(page.indexOf("const dantroleneHelper = ("), page.indexOf("  return (\n    <Screen title={entry.title}"));
  for (const gate of ['label="Confirmed patient weight"', 'label="I confirmed measured weight', 'title="Calculate 2.5 mg/kg initial bolus"', "if (!confirmed || !form)"])
    assert.ok(helper.includes(gate), gate);
  assert.match(page, /<Highlighted text=\{a\.detail\} tone="slate" size=\{17\} numeral \/>/, "step text at the body size (17 pt), its doses as on drug pages (S-350)");
  // Inside step 3 the helper's title is a heading in the running-text size, bold (16 pt 700): as large as its own field
  // labels (Field: <Txt bold>, 16 pt 700), below the step title (cardTitle, 17 pt) and not a section heading (20 pt)
  // that would outrank the step it sits in; a hairline sets it off from the step's tick.
  assert.doesNotMatch(helper, /<Heading>/);
  assert.doesNotMatch(helper, /<Txt role="label">Dantrolene/, "not the 12 pt label role, smaller than its own fields");
  assert.match(
    helper.replace(/\s+/g, " "),
    /<View accessible=\{false\} style=\{\{ height: StyleSheet\.hairlineWidth, backgroundColor: t\.line \}\} \/> <SubHeading>Dantrolene initial bolus arithmetic<\/SubHeading>/,
  );
  // U4.5 fix (VoiceOver): the header role sits on the Text itself, in the body role's size, bold; iOS skips a header
  // role on a View that is not accessible, so no View carries it.
  const sub = page.slice(page.indexOf("function SubHeading("), page.indexOf("export default function Protocol")).replace(/\s+/g, " ");
  assert.ok(sub.includes('const body = useRoleStyle("body"); const bodyProps = useRoleProps("body");'));
  assert.ok(sub.includes('<Text accessibilityRole="header" {...bodyProps} style={{ ...body, fontWeight: "700", color: t.text }}> {children} </Text>'));
  assert.doesNotMatch(page, /<View accessibilityRole="header">/);
  const field = readFileSync(join(root, "components", "ui", "Field.tsx"), "utf8");
  assert.match(field, /<Txt bold>\s*\{label\}/, "field labels are the default 16 pt size, bold");
});

test("S-089: Calculate is the protocol page's one filled primary; Start new event is subtle (a tick starts it too)", () => {
  const flatPage = page.replace(/\s+/g, " ");
  assert.match(flatPage, /<Button title="Start new event" subtle onPress=\{\(\) => setStarting\(true\)\} \/>/);
  // Every <Button> on the page but Calculate is subtle. The confirm steps (AsyncButton) show only after a tap.
  // The props before onPress of every <Button> (titles may be a {…} expression; an arrow's => is never reached).
  const buttons = [...flatPage.matchAll(/<Button((?: (?:title="[^"]*"|title=\{[^}]*\}|subtle|danger))*)/g)].map((m) => m[1]);
  assert.ok(buttons.length >= 6, `found ${buttons.length} buttons`);
  const filled = buttons.filter((b) => !/\bsubtle\b/.test(b));
  assert.equal(filled.length, 1, filled.join("\n"));
  assert.match(filled[0], /title="Calculate 2\.5 mg\/kg initial bolus"/);
});

test("S-089: all 13 v1.0.0 protocols are rows on /or/crisis; the six v1-only rows open their v1.0.0 screen", () => {
  const ids = new Set(crisisEntries.map((e) => e.id));
  const reached = crisisProtocols.filter((p) => ids.has(v1CrisisTo2[p.id] ?? p.id) || isV1OnlyCrisis(p.id));
  assert.equal(crisisProtocols.length, 13);
  assert.equal(reached.length, 13);
  assert.deepEqual(
    v1OnlyCrisisEntries.map((e) => e.id),
    ["high-spinal", "pulmonary-embolism", "or-fire", "bronchospasm-severe", "difficult-extubation", "venous-air-embolism"],
  );
  for (const e of v1OnlyCrisisEntries) {
    const v1 = crisisProtocols.find((p) => p.id === e.id)!;
    assert.equal(e.title, v1.title, "v1.0.0 title verbatim");
    assert.equal(e.summary, v1.subtitle, "v1.0.0 subtitle verbatim");
    assert.equal(e.kind, "crisis");
  }
  assert.match(list, /v1OnlyCrisisEntries\.map\(\(entry\) => \(\s*<EntryRow entry=\{entry\} flat hideKind key=\{entry\.id\} href=\{v1CrisisHref\(entry\.id\)\} \/>/);
  // One grouped list (rule 2): the 13 protocol rows are flat on one surface (a fill, no border), so they are not 13
  // cards of equal weight.
  const flatList = list.replace(/\s+/g, " ");
  const group = 'style={{ borderRadius: 22, backgroundColor: t.surface, paddingHorizontal: 16, overflow: "hidden" }}';
  assert.ok(flatList.includes(`<View ${group}> <PanelRows> {crisisEntries.map`), "the 13 protocols in one group");
  assert.doesNotMatch(flatList, /borderWidth/, "a fill, never a border as well");
  assert.match(flatList, /<PanelRows> \{crisisEntries\.map[\s\S]*v1OnlyCrisisEntries\.map[^}]*\}[^}]*\}[^}]*\} \/> \)\)\} <\/PanelRows> <\/View>/);
  assert.equal(flatList.match(/<EntryRow\b/g)?.length, 3);
  assert.equal(flatList.match(/<EntryRow\b[^>]*\bflat\b/g)?.length, 3, "every row flat");
  // The screen is titled Crisis scenarios, so no row repeats a CRISIS kind line (about 28 px a row on an SE).
  assert.equal(flatList.match(/<EntryRow\b[^>]*\bhideKind\b/g)?.length, 3, "no kind line on any row");
});

test("S-089: the App Store set's row is last, in its own group below a gap, slate and not styled as a protocol", () => {
  const flatList = list.replace(/\s+/g, " ");
  const panelEnd = flatList.indexOf("</PanelRows>");
  const appstore = flatList.indexOf("{appstoreCrisis && (");
  assert.ok(panelEnd > 0 && appstore > panelEnd, "after and outside the protocol group");
  assert.ok(
    flatList.includes(
      '<View style={{ marginTop: 12, borderRadius: 22, backgroundColor: t.surface, paddingHorizontal: 16, overflow: "hidden" }}> {appstoreCrisis && ( <EntryRow entry={{ ...appstoreCrisis, ...appstoreCrisisRow }} flat hideKind /> )} </View>',
    ),
    "a second group, a section gap above it, a topic (book icon, slate) row with no kind line",
  );
  // Its displayed title and summary say it is the v1.0.0 layout of the same 13, not a fourteenth protocol or a
  // duplicate list; the catalog entry (content-hash.test.ts) keeps its own title.
  assert.ok(
    flatList.includes(
      'const appstoreCrisisRow = { kind: "topic", title: "Version 1.0 crisis cards", summary: "The same 13, as laid out in Gas 1.0", } as const;',
    ),
  );
  assert.doesNotMatch(flatList, /\.\.\.appstoreCrisis, kind: "crisis"/, "not a fourteenth crisis row");
  // The row still opens /appstore/crisis: App Store ids resolve before kind (S-009).
  const discovery = readFileSync(join(root, "features", "Discovery.tsx"), "utf8");
  assert.ok(discovery.indexOf("if (appstoreRoutes[entry.id])") < discovery.indexOf('entry.kind === "crisis"'));
  assert.match(discovery, /topic: "book"/);
  // hideKind drops the kind line, and so its words from the row's spoken name (B-25: named by its visible text).
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{12\}`; the 12 pt tag is the label role now (12/17, 600, capped at 2.0x).
  assert.match(discovery, /\{!hideKind && \(\s*<Txt role="label" muted>\s*\{entry\.kind\.toUpperCase\(\)\}\s*<\/Txt>\s*\)\}/);
  assert.doesNotMatch(discovery.slice(discovery.indexOf("export function EntryRow"), discovery.indexOf("/** One of the resident's own cases")), /accessibilityLabel/);
  // The two v1.0.0 ids with a 2.0 page under another id resolve to it, and the v1-only ids redirect to v1.0.0.
  assert.match(page, /mtp: "hemorrhage",\s*"cardiac-arrest-or": "arrest",/);
  assert.match(page, /isV1OnlyCrisis\(protocolId\)\)\s*return <Redirect href=\{v1CrisisHref\(protocolId\)\} \/>;/);
  // The flow audit walks every one of the 13 from /or in two taps.
  const audit = readFileSync(join(root, "..", "scripts", "flow-audit.js"), "utf8");
  for (const p of crisisProtocols) assert.ok(audit.includes(`"${p.id}"`), `flow-audit names ${p.id}`);
});

test("S-089: no haptics and no header Crisis on the crisis pages", () => {
  for (const src of [page, list]) {
    assert.doesNotMatch(src, /feel\(|expo-haptics/);
    assert.match(src, /crisis=\{false\}/);
  }
});

test("S-089 fix (copy, rule 8): the event start and tick times read 'Mon 21 Dec, 8:15 AM' and '8:16 AM', on the card and in the summary", () => {
  // Local clock times, so the words are the same in every time zone the test runs in.
  const start = new Date(2026, 11, 21, 8, 15, 15).getTime();
  const tick = new Date(2026, 11, 21, 8, 16, 40).getTime();
  assert.equal(startedTitle(start), "Mon 21 Dec, 8:15 AM");
  assert.equal(clockTitle(tick), "8:16 AM");
  assert.equal(clockTitle(new Date(2026, 11, 21, 0, 5).getTime()), "12:05 AM");
  assert.equal(clockTitle(new Date(2026, 11, 21, 13, 0).getTime()), "1:00 PM");
  const mh = crises.find((c) => c.id === "mh")!;
  assert.equal(
    crisisSummary({ title: "Malignant hyperthermia", actions: mh.actions }, { startedAt: start, checked: ["1"] }, new Map([["1", tick]])),
    ["Malignant hyperthermia", "Event started Mon 21 Dec, 8:15 AM", `1. ${mh.actions[0].title}, ticked 8:16 AM`].join("\n"),
  );
  // The event card writes the start as the summary does: no numeric date and no seconds (toLocaleString).
  assert.match(page, /<Txt bold>Started \{startedTitle\(session\.startedAt\)\}<\/Txt>/);
  assert.doesNotMatch(page, /toLocaleString\(|toLocaleTimeString\(/);
  assert.ok(page.includes("Elapsed wall-clock time, not a dosing alarm."), "the full caveat stays in the event card");
});

test("S-089 fix (states): a ticked step shows 'Ticked <time>' under its title, from the page's own tick times", () => {
  assert.match(page, /title=\{`\$\{i \+ 1\}\. \$\{a\.title\}`\}\s*(?:\/\/[^\n]*\n\s*)?subtitle=\{stepDone\(a\.id\)\}/);
  const fn = page.slice(page.indexOf("const stepDone = (step: string) => {"), page.indexOf("const dantroleneHelper = ("));
  assert.match(fn, /if \(!session\?\.checked\.includes\(step\)\) return undefined;/);
  assert.match(fn, /return at === undefined \? "Ticked" : `Ticked \$\{clockTitle\(at\)\}`;/);
  // Tick times are state (re-render on a tick), still memory only: never written to the store.
  assert.match(page, /const \[tickedAt, setTickedAt\] = useState<ReadonlyMap<string, number>>\(\(\) => new Map\(\)\);/);
  assert.doesNotMatch(page, /useRef\(/);
});

test("S-089 fix (typography): the dantrolene results are numeral rows inside step 3, unit lighter, not cards in the card", () => {
  const helper = page.slice(page.indexOf("const dantroleneHelper = ("), page.indexOf("  return (\n    <Screen title={entry.title}"));
  assert.doesNotMatch(page, /<Result\b/, "no bordered result card nested in the step panel");
  const flatHelper = helper.replace(/\s+/g, " ");
  const hairline = '<View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />';
  assert.ok(
    flatHelper.includes(
      `{dose && ( <> ${hairline} <NumeralRow label="Initial bolus amount" value={dose.doseMg} unit="mg" /> ${hairline} <NumeralRow label="Vials required to supply this amount" value={dose.vials} unit="vial(s)" /> <Txt> {\`Reconstitute each vial with \${dose.diluentPerVialMl} mL sterile water according to the exact product instructions. A vial count is not the dose to administer.\`} </Txt> </> )}`,
    ),
  );
  const row = page.slice(page.indexOf("function NumeralRow("), page.indexOf("export default function Protocol"));
  assert.match(row, /useRoleStyle\("numeralLarge"\)/, "the number in the tabular numeral role");
  assert.match(row, /<Text style=\{\{ \.\.\.textRoles\.body, fontWeight: "400", color: t\.muted \}\}> \{unit\}<\/Text>/, "the unit regular and muted");
});

test("S-089 fix (native feel): Sources on the protocol page is a grouped disclosure row, not a +/− fold", () => {
  assert.match(page, /<CitationPanel ids=\{entry\.sources\} row \/>/);
  const cite = readFileSync(join(root, "components", "ui", "CitationPanel.tsx"), "utf8").replace(/\s+/g, " ");
  // S-200: the opened sources are rows of the same RowGroup (one surface: a fill, no border), not cards below it.
  assert.ok(
    cite.includes('return ( <RowGroup> <Row title="Sources" expanded={open} onPress={() => setOpen(!open)} /> {opened} </RowGroup> ); }'),
    "one surface (RowGroup: a fill, no border), a chevron that turns with the expanded state, the sources inside it",
  );
  const rowMode = cite.slice(cite.indexOf("if (row) {"), cite.indexOf('<Accordion title="Sources"'));
  assert.doesNotMatch(rowMode, /<Card\b|<Button\b|\{body\}/, "no source card with a border and a fill, no outlined button");
  // S-200 fix (hierarchy): a source's link sits inside its own source's block, under the "Source checked" line, in the
  // same RowGroup child (Appear), so no hairline falls between a source and its link; hairlines fall only between sources.
  assert.ok(
    rowMode.includes(
      "<Appear key={id}> <View style={source.url ? { ...SOURCE_ROW, paddingBottom: 0 } : SOURCE_ROW}> <Txt bold>{source.title}</Txt> <Txt>{datesInWords(source.version)}</Txt> <Txt muted> {source.scope}. Source checked {dateTitle(source.checked)}. </Txt> </View> {source.url ? <SourceLink url={source.url} /> : null} </Appear>",
    ),
    "title, version, checked date, then the source's own link, all in one RowGroup child",
  );
  assert.doesNotMatch(rowMode, /<Row title="Open authoritative source|rows\.push\(/, "the link is not a row of its own");
  // S-200 fix (colour meaning, rule 4): the link is drawn in the teal tint of the header Back control (t.accent), the
  // text colour only (no fill, no border), on a pressable line at least 48 pt tall (64 in glove mode).
  const link = cite.slice(cite.indexOf("function SourceLink("), cite.indexOf("export function CitationPanel("));
  assert.ok(
    link.includes(
      '<PressableScale accessibilityRole="button" onPress={() => void Linking.openURL(url)} style={{ minHeight: glove ? metrics.gloveTarget : metrics.target, justifyContent: "center", paddingHorizontal: 16 }} > <Text style={{ ...textRoles.body, color: t.accent }}>Open authoritative source ↗</Text> </PressableScale>',
    ),
    "a teal (t.accent) link line, at least the touch target tall",
  );
  assert.doesNotMatch(link, /backgroundColor|border/, "the link draws no fill and no border");
  const stack = readFileSync(join(root, "components", "ui", "MotionStack.tsx"), "utf8");
  assert.match(stack, /headerTintColor: t\.accent,/, "the header Back control's tint is the same t.accent");
  // Every other page keeps the fold (drug pages pin it).
  assert.ok(cite.includes('<Accordion title="Sources" tone="slate" icon={icon}> {body} </Accordion>'));
});

test("S-089 fix (hierarchy): the crisis list's source notice stays the amber caution notice, words unchanged, directly above the grouped list", () => {
  const flatList = list.replace(/\s+/g, " ");
  // D-60: amber caution states a page's limits; the same sentence is <Notice caution> on /or (colour-meaning.test.ts).
  assert.ok(
    flatList.includes(
      '<Notice caution> These summaries are checked against their sources. They do not replace the full algorithms, your training or the emergency team. </Notice> <View style={{ borderRadius: 22',
    ),
    "the caution notice, then the one grouped list of 13",
  );
});

test("S-089 fix (VoiceOver): the pinned timer is one accessible element whose label is the elapsed time and its caveat", () => {
  assert.equal(elapsedLabel(185), "Elapsed 3 minutes 5 seconds. Wall clock, not a dosing alarm.");
  assert.equal(elapsedLabel(61), "Elapsed 1 minute 1 second. Wall clock, not a dosing alarm.");
  assert.equal(elapsedLabel(0), "Elapsed 0 minutes 0 seconds. Wall clock, not a dosing alarm.");
  assert.equal(elapsedLabel(3725.9), "Elapsed 62 minutes 5 seconds. Wall clock, not a dosing alarm.");
  const flatPage = page.replace(/\s+/g, " ");
  assert.ok(
    flatPage.includes('<View style={{ flexGrow: 1, flexShrink: 1 }} accessible accessibilityRole="timer" accessibilityLabel={elapsedLabel(elapsed)} >'),
    "accessible, so iOS reads its role and label",
  );
  // No hint left on a View that iOS never reads.
  assert.doesNotMatch(page, /accessibilityHint=/);
});

test("S-089 fix (large text): the pinned bar wraps, so Copy summary moves under the timer instead of squeezing it", () => {
  const footer = page.slice(page.indexOf("<ScreenFooter>"), page.indexOf("</ScreenFooter>")).replace(/\s+/g, " ");
  assert.ok(footer.includes('<View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>'));
  // The timer column takes its content's width (flexBasis auto, not flex: 1's zero basis), so a wide time wraps the row.
  assert.ok(footer.includes("style={{ flexGrow: 1, flexShrink: 1 }}"));
  assert.doesNotMatch(footer, /style=\{\{ flex: 1 \}\}/);
  assert.ok(footer.includes('<View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>'));
  assert.match(footer, /<Button title=\{copied \? "Summary copied" : "Copy summary"\} subtle capText onPress=\{copySummary\} \/>/);
});

test("S-089 fix (footer at large text): the footer caps its own text, the time at 2.5 and the caveat at 2", () => {
  // Measured on an SE at scale 3.571 (scratch states script): uncapped, the footer took 300 of 667 px.
  assert.match(page, /const FOOTER_TIME_MAX_SCALE = 2\.5;/);
  assert.match(page, /const FOOTER_CAVEAT_MAX_SCALE = 2;/);
  // iOS reads the cap; the web export writes it as data-fscap for scripts/dynamic-type-check.js and the like.
  const helper = page.slice(page.indexOf("function footerCap("), page.indexOf("export default function Protocol("));
  assert.match(helper, /if \(Platform\.OS !== "web"\) return \{ maxFontSizeMultiplier: scale \};/);
  assert.match(helper, /return \{ maxFontSizeMultiplier: scale, dataSet: \{ fscap: String\(scale\) \} \} as TextProps;/);
  // The secondary and numeralLarge roles set no cap of their own, so the nested Txt inherits the enclosing Text's.
  assert.equal(textRoleCaps.secondary, undefined);
  assert.equal(textRoleCaps.numeralLarge, undefined);
  const footer = page.slice(page.indexOf("<ScreenFooter>"), page.indexOf("</ScreenFooter>")).replace(/\s+/g, " ");
  assert.match(
    footer,
    /<Text \{\.\.\.footerCap\(FOOTER_TIME_MAX_SCALE\)\} [^>]*> (\{\/\*[^]*?\*\/\} )?<Text\s+style=\{\{\s*color: t\.muted,\s*fontSize: textRoles\.secondary\.fontSize,\s*lineHeight: textRoles\.numeralLarge\.lineHeight,\s*\}\}\s*> Elapsed <\/Text> <Txt role="numeralLarge">[^]*?<\/Txt> <\/Text>/,
    "the label and the time inside the time cap",
  );
  assert.match(
    footer,
    /<Text \{\.\.\.footerCap\(FOOTER_CAVEAT_MAX_SCALE\)\} [^>]*> <Txt size=\{12\} muted> Wall clock, not a dosing alarm <\/Txt> <\/Text>/,
    "the caveat inside the caveat cap",
  );
});

test("S-089 fix (rule 2): each step is one surface: the shield and bold numbered title on the step's ground, a hairline, no tinted band", () => {
  assert.doesNotMatch(page, /<Panel\b/, "no Panel (its tone fills a header band over the white body)");
  const step = page.slice(page.indexOf("function Step("), page.indexOf("function SubHeading(")).replace(/\s+/g, " ");
  assert.ok(step.includes('<View style={{ borderRadius: 22, backgroundColor: t.surface, padding: 16, ...(stacked ? { paddingHorizontal: 8, marginHorizontal: -10 } : null), gap: 12 }}>'), "one fill");
  assert.doesNotMatch(step, /fill|borderWidth/, "no tint and no border");
  assert.ok(step.includes('<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"> <SymbolGlyph icon="crisis" tone="rose" /> </View>'));
  assert.ok(step.includes('<Text accessibilityRole="header" {...titleProps} style={{ ...titleStyle, fontWeight: "700", color: t.text }}> {title} </Text>'));
  assert.ok(step.includes('<View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} /> {children}'));
  assert.equal(page.match(/<Step\b/g)?.length, 1, "every action drawn by the one map");
});

test("S-089 fix (copy, rule 8): Sources writes dates in words and no build label", () => {
  assert.equal(dateTitle("2026-09-24"), "24 Sep 2026");
  assert.equal(dateTitle("2026-12-03"), "3 Dec 2026");
  assert.equal(dateTitle("2026-13-03"), "2026-13-03", "not a day: as given");
  assert.equal(datesInWords("SPL version 14; effective 2025-05-26; label revised May 2025"), "SPL version 14; effective 26 May 2025; label revised May 2025");
  // Every stored checked date is a day the helper writes in words.
  for (const s of Object.values(sources)) assert.notEqual(dateTitle(s.checked), s.checked, `${s.id}: ${s.checked}`);
  const cite = readFileSync(join(root, "components", "ui", "CitationPanel.tsx"), "utf8");
  assert.ok(cite.includes("<Txt>{datesInWords(source.version)}</Txt>"));
  assert.match(cite, /Source checked \{dateTitle\(source\.checked\)\}\./);
  assert.doesNotMatch(cite, /contentVersion|\{source\.checked\}/);
});

test("S-214: a tick and its untick leave no saved event; a real event (Start, a second step, a reload) is never cleared", async () => {
  // A counting store, driven the way the page's toggle drives it: the stray step is the one whose tick started the event,
  // and any other action sets it back to null (page memory, never stored).
  const data = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => void data.set(k, v),
  };
  const valid = (v: unknown): v is CrisisSession[] => Array.isArray(v);
  const fresh = async () => {
    data.clear();
    const store = new Store<CrisisSession[]>(kv, "gas:crisis:v1", [], valid);
    await store.load();
    let stray: StrayTick = null;
    let clock = Date.UTC(2026, 0, 1, 9, 0, 0);
    const toggle = async (step: string) => {
      let started: StrayTick = null;
      await store.update((v) => {
        const at = (clock += 1000);
        started = v.some((s) => s.protocol === "mh") ? null : { step, at };
        return dropStrayTick(tickStep(v, "mh", step, at), "mh", step, stray, at);
      });
      stray = started;
    };
    const start = async () => {
      await store.update((v) => [...v.filter((s) => s.protocol !== "mh"), { protocol: "mh", startedAt: (clock += 1000), checked: [] }]);
      stray = null;
    };
    const saved = () => (JSON.parse(data.get("gas:crisis:v1")!) as { data: CrisisSession[] }).data;
    return { store, toggle, start, saved, reload: () => (stray = null) };
  };
  // A stray tick: tick step 1, untick it. Nothing is left saved, so the OR tab has no Active events panel.
  {
    const s = await fresh();
    await s.toggle("1");
    assert.equal(s.saved().length, 1, "the tick starts the event");
    await s.toggle("1");
    assert.deepEqual(s.saved(), [], "the untick takes it away again");
    assert.deepEqual(s.store.snapshot().data, []);
  }
  // Started with Start: an untick leaves the event and its start time.
  {
    const s = await fresh();
    await s.start();
    const startedAt = s.saved()[0].startedAt;
    await s.toggle("1");
    await s.toggle("1");
    assert.deepEqual(s.saved(), [{ protocol: "mh", startedAt, checked: [] }]);
  }
  // A second step: tick A, tick B, untick B, untick A keeps the event.
  {
    const s = await fresh();
    await s.toggle("1");
    const startedAt = s.saved()[0].startedAt;
    await s.toggle("2");
    await s.toggle("2");
    await s.toggle("1");
    assert.deepEqual(s.saved(), [{ protocol: "mh", startedAt, checked: [] }]);
  }
  // Loaded after a reload: the page's memory starts empty, so an untick keeps the event.
  {
    const s = await fresh();
    await s.toggle("1");
    s.reload();
    await s.toggle("1");
    assert.equal(s.saved().length, 1);
  }
  // The pure helper: only the stray step's untick, within the window, that leaves nothing ticked drops the event, and
  // only that protocol's.
  const other: CrisisSession = { protocol: "last", startedAt: 1, checked: ["2"] };
  const empty: CrisisSession = { protocol: "mh", startedAt: 5, checked: [] };
  const stray1 = { step: "1", at: 5 };
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", stray1, 6), [other]);
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", stray1, 5 + STRAY_TICK_WINDOW_MS), [other], "at the edge");
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", stray1, 6 + STRAY_TICK_WINDOW_MS), [other, empty], "late");
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", stray1, 4), [other, empty], "a clock set back");
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", null, 6), [other, empty]);
  assert.deepEqual(dropStrayTick([other, empty], "mh", "1", { step: "2", at: 5 }, 6), [other, empty]);
  const ticked: CrisisSession = { protocol: "mh", startedAt: 5, checked: ["1"] };
  assert.deepEqual(dropStrayTick([other, ticked], "mh", "1", stray1, 6), [other, ticked], "a re-tick is kept");
});

test("S-214 fix: an untick after the stray window keeps a real event and its start time", async () => {
  // The window is short (a product value on the owner's list), so a stray tap is a quick tick and untick; a real event
  // that a tick started minutes ago has a start time and a tick time, and a late untick (a gloved tap at 09:10 on the
  // step ticked at 09:00) never clears it.
  assert.ok(STRAY_TICK_WINDOW_MS > 0 && STRAY_TICK_WINDOW_MS <= 30_000, `${STRAY_TICK_WINDOW_MS} ms`);
  const data = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => void data.set(k, v),
  };
  const store = new Store<CrisisSession[]>(kv, "gas:crisis:v1", [], (v: unknown): v is CrisisSession[] => Array.isArray(v));
  await store.load();
  let stray: StrayTick = null;
  let clock = Date.UTC(2026, 0, 1, 9, 0, 0);
  const toggle = async (step: string) => {
    let started: StrayTick = null;
    await store.update((v) => {
      const at = clock;
      started = v.some((s) => s.protocol === "mh") ? null : { step, at };
      return dropStrayTick(tickStep(v, "mh", step, at), "mh", step, stray, at);
    });
    stray = started;
  };
  await toggle("1");
  const startedAt = store.snapshot().data[0].startedAt;
  clock += 10 * 60_000;
  await toggle("1");
  const saved = (JSON.parse(data.get("gas:crisis:v1")!) as { data: CrisisSession[] }).data;
  assert.deepEqual(saved, [{ protocol: "mh", startedAt, checked: [] }], "the event and its start time stay");
  // Just past the window is late too: a fresh event, ticked, then unticked 1 ms after the window.
  await store.update(() => []);
  stray = null;
  await toggle("1");
  const second = store.snapshot().data[0].startedAt;
  clock += STRAY_TICK_WINDOW_MS + 1;
  await toggle("1");
  assert.deepEqual(store.snapshot().data, [{ protocol: "mh", startedAt: second, checked: [] }]);
  // Within the window it is a stray tap and goes.
  await store.update(() => []);
  stray = null;
  await toggle("1");
  clock += STRAY_TICK_WINDOW_MS;
  await toggle("1");
  assert.deepEqual(store.snapshot().data, []);
});

test("S-214: the protocol page drops a stray tick, and every other action ends the stray state", () => {
  const flatPage = page.replace(/\s+/g, " ");
  // S-229, table procedure (program §4.4): the stray tick was state read at render; it is a ref the update reads and
  // writes, so a tap before the save finishes sees it.
  assert.ok(flatPage.includes("const next = dropStrayTick(tickStep(v, id, step, at), id, step, strayTick.current, at);"));
  assert.ok(flatPage.includes("if (!v.some((s) => s.protocol === id)) strayTick.current = { step, at };"));
  assert.ok(flatPage.includes("else if (!tick.dropped) strayTick.current = null; return next; })"), "written inside the update");
  assert.match(page, /const strayTick = useRef<StrayTick>\(null\);/, "page memory, never stored");
  // Calculate, Confirm end, Confirm start, Confirm new event and Resume (S-237) each set it back to null.
  assert.equal(page.match(/(?<!else if \(!tick\.dropped\) )strayTick\.current = null;/g)?.length, 5);
  const helper = page.slice(page.indexOf("const dantroleneHelper = ("), page.indexOf("  return (\n    <Screen title={entry.title}"));
  assert.match(helper, /strayTick\.current = null;/, "Calculate");
  for (const title of ["Confirm end event", "Confirm start event", "Confirm new event"]) {
    const at = page.indexOf(`title="${title}"`);
    assert.ok(at > 0, title);
    assert.match(page.slice(at, page.indexOf("/>", at)), /strayTick\.current = null;/, title);
  }
});

/**
 * S-229: the page's own toggle, taken from its source and run against a store whose saves take a turn, so taps can come
 * faster than a save. Everything the page keeps outside it is passed in; `asked` is the two open confirmations.
 */
async function pageToggle() {
  const from = page.indexOf("const toggle = (step: string) => {");
  const body = page.slice(from, page.indexOf("\n  };\n", from) + 5);
  assert.ok(from > 0 && body.length < 2500, "the page's toggle");
  const js = ts.transpileModule(body, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const data = new Map<string, string>();
  const kv = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      await new Promise((r) => setTimeout(r, 1));
      data.set(k, v);
    },
  };
  const store = new Store<CrisisSession[]>(kv, "gas:crisis:v1", [], (v: unknown): v is CrisisSession[] => Array.isArray(v));
  await store.load();
  const asked = { ending: false, reset: false };
  const env = {
    loaded: true,
    id: "mh",
    crisisStore: store,
    tickStep,
    dropStrayTick,
    strayTick: { current: null },
    // S-237: no earlier event in these runs (crisis-earlier-event.test.ts has those).
    overEarlier,
    earlier: undefined,
    replaced: { current: undefined },
    setStrayTick: () => {},
    setTickedAt: () => {},
    // A saved tick only takes its own step's reason away.
    setFailure: (f: (was: object) => object) => assert.deepEqual(Object.values(f({})).filter(Boolean), []),
    setEnding: (v: boolean) => void (asked.ending = v),
    setReset: (v: boolean) => void (asked.reset = v),
  };
  const toggle = new Function(...Object.keys(env), `${js}\nreturn toggle;`)(...Object.values(env)) as (step: string) => void;
  // Updates run one after another, so one more that changes nothing ends after every tap's save (a fixed wait was too
  // short on a busy machine); the turn after it lets the last tap's own follow-up run.
  const settled = async () => {
    await store.update((v) => v);
    await new Promise((r) => setTimeout(r, 0));
  };
  return { toggle, store, asked, settled };
}

test("S-229: an untick before the first tick's save finishes still leaves no event", async () => {
  const { toggle, store, settled } = await pageToggle();
  toggle("1");
  toggle("1");
  await settled();
  assert.deepEqual(store.snapshot().data, []);
  // Two quick ticks of two steps are a real event, whatever is unticked after.
  for (const step of ["1", "2", "2", "1"]) toggle(step);
  await settled();
  assert.deepEqual(store.snapshot().data.map((s) => s.checked), [[]]);
});

test("S-229: dropping a stray event closes an open End or Reset question; a kept event leaves it open", async () => {
  const { toggle, asked, settled } = await pageToggle();
  toggle("1");
  await settled();
  asked.ending = asked.reset = true;
  toggle("1");
  await settled();
  assert.deepEqual(asked, { ending: false, reset: false }, "the event is gone, so its questions are too");
  toggle("1");
  await settled();
  asked.ending = asked.reset = true;
  toggle("2");
  await settled();
  assert.deepEqual(asked, { ending: true, reset: true }, "the event is kept, so a question the resident opened stays");
  // Both questions can be open at once, so the two confirms that take the event away close both.
  for (const title of ["Confirm end event", "Confirm new event"]) {
    const at = page.indexOf(`title="${title}"`);
    const action = page.slice(at, page.indexOf("/>", at));
    assert.ok(at > 0 && action.includes("setEnding(false);") && action.includes("setReset(false);"), title);
  }
});

test("S-230: a ticked v1.0.0 step fades only its card's fill; its words and tick are drawn at full opacity", () => {
  const screen = readFileSync(join(root, "app", "appstore", "crisis", "[protocolId].tsx"), "utf8");
  assert.doesNotMatch(screen, /\bopacity:/, "opacity on the card or the badge fades the words or the tick with it");
  const flat = screen.replace(/\s+/g, " ");
  assert.ok(flat.includes("stepCardDone: { backgroundColor: 'transparent', },"));
  assert.ok(flat.includes("stepActionDone: { textDecorationLine: 'line-through' as const, color: Colors.textTertiary, },"));
  assert.ok(flat.includes("{isDone ? ( <CheckCircle2 size={18} color={Colors.textInverse} />"));
});

test("S-352: the button names the first step that gives a drug dose, on the three pages that have one", () => {
  const { FIRST_DOSE, doseStepTitle } = steps;
  assert.deepEqual(Object.keys(FIRST_DOSE).sort(), ["anaphylaxis", "last", "mh"]);
  // An amount of a drug: a marked mg, mcg or mL ("100%" oxygen and "5 cm" are marked too, and are no dose).
  const hasDose = (detail: string) => highlightParts(detail).some((p) => p.strong && /\d.*(mg|mcg|mL)/.test(p.text));
  for (const { id, actions } of crises) {
    const first = FIRST_DOSE[id];
    assert.equal(actions.find((a) => hasDose(a.detail))?.id, first?.step, id);
    if (first) assert.ok(actions.find((a) => a.id === first.step)!.title.toLowerCase().includes(first.drug.toLowerCase()), id);
  }
  assert.deepEqual(
    ["mh", "last", "anaphylaxis"].map((id) => doseStepTitle(FIRST_DOSE[id]!)),
    ["Step 3: dantrolene", "Step 3: 20% lipid emulsion", "Step 2: epinephrine"],
  );
});

test("S-352: the button sits after the badge and before the scope; a tap scrolls, moves VoiceOver and saves nothing", () => {
  const flatPage = page.replace(/\s+/g, " ");
  assert.match(flatPage, /<Badge label="CRISIS REFERENCE · CALL FOR HELP" tone="rose" \/> \{firstDose && \( <DoseJump [^]*?\/> \)\} <Wide> <Notice caution>\{guide\.scope\}<\/Notice> <\/Wide>/);
  const jump = readFileSync(join(root, "features", "DoseJump.tsx"), "utf8");
  assert.doesNotMatch(jump, /services\/|Store|toggle|feel\(|haptics/);

  const did: unknown[] = [];
  const s = screen("features/DoseJump.tsx", {} as never, {
    "components/ui": { Button: "Button", useScreenPlace: () => ({ toTop: (n: unknown) => did.push(["top", n]), fits: () => false }) },
    "react-native": {
      View: "View", Platform: { OS: "ios" },
      AccessibilityInfo: { sendAccessibilityEvent: (n: unknown, what: string) => did.push([what, n]) },
    },
    "utils/tapGuard": { spot: { changed: () => did.push("moved") } },
  });
  const button = s
    .draw("DoseJump", { title: "Step 3: dantrolene", step: { current: "step" }, heading: { current: "heading" }, dose: { current: "dose" }, ready: true, event: false })
    .find((n) => n.type === "Button")!.props;
  assert.equal(button.subtle, true);
  assert.ok(button.textMaxScale <= 2.6, "S-624: epinephrine stays one word on the smallest iPhone at the largest text");
  button.onPress();
  assert.deepEqual(did, [["top", "step"], "moved", ["focus", "heading"]]);
});

test("S-352: the page scrolls to a step once, under the bar, and knows if a node is on the first screen", () => {
  const kit = readFileSync(join(root, "components", "ui", "index.tsx"), "utf8");
  const place = kit.slice(kit.indexOf("const place = useMemo"), kit.indexOf("const revealSoon"));
  assert.match(place, /animated: band\.current\.animated/, "no animation under Reduce Motion, as a reveal");
  assert.doesNotMatch(place, /revealTarget/, "the node is not kept, so the keyboard never scrolls back to it");

  const scrolled: object[] = [];
  const at = (top: number, height: number) => ({ getBoundingClientRect: () => ({ top, height, bottom: top + height }) });
  /** A page under a bar of height `bar`, with `under` of tab bar over its foot; `lay` puts the scroll view and the page's top. */
  const draw = (bar: number, under: number, keyboard = 0) => {
    const createContext = () => ({});
    const tree = screen("components/ui/index.tsx", {} as never, {
      react: {
        __esModule: true, default: { createContext, memo: (part: unknown) => part }, createContext,
        useState: (v: unknown) => [typeof v === "function" ? v() : v, () => {}],
        useReducer: (_: unknown, v: unknown) => [v, () => {}],
        useRef: (current: unknown) => ({ current }),
        useMemo: (f: () => unknown) => f(), useCallback: (f: unknown) => f, useEffect: () => {},
        useLayoutEffect: (f: () => unknown) => void f(), useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
        useContext: (c: unknown) => (c === "HeaderHeightContext" ? bar : undefined),
      },
      "expo-router": {
        useNavigation: () => ({ getState: () => undefined, isFocused: () => true, setOptions: () => {} }),
        usePathname: () => "/or/crisis/mh", useRoute: () => ({ key: "mh" }), useRouter: () => ({}),
      },
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: under }) },
      "features/V1Frame": { useTitleOnScroll: () => ({}) },
      "features/KeyboardDone": { useKeyboardHeight: () => keyboard },
      "components/ui/useReducedMotion": { useReducedMotion: () => true },
      "components/ui/styles": { s: { screen: { gap: 16 } }, BAR_EDGE_INSET: 0 },
    }).draw("Screen", { title: "MH", back: true });
    const ref = tree.find((n) => n.type === "ScrollView")!.props.ref;
    const { toTop, fits } = tree.map((n) => n.props.value).find((v) => typeof v?.toTop === "function");
    const lay = (top: number, height: number, content = top) =>
      (ref.current = { ...at(top, height), getInnerViewRef: () => at(content, 2000), scrollTo: (to: object) => scrolled.push(to) });
    return { toTop, fits, lay };
  };
  // The web page: the scroll view from 64 to 618, below a bar of 64.
  const web = draw(64, 0);
  web.lay(64, 554);
  web.toTop(at(664, 300));
  web.lay(64, 554, -36);
  web.toTop(at(564, 300));
  assert.deepEqual(scrolled, [{ y: 592, animated: false }, { y: 592, animated: false }], "8 above it, from wherever the page is");
  // S-625: React Native's own stop leaves out the tab bar and the In room bar, so it is off and the page has one.
  assert.match(kit, /\n\s+scrollToOverflowEnabled\n/);
  const low = draw(64, 139);
  low.lay(64, 554);
  low.toTop(at(1964, 90));
  low.toTop(at(64, 40));
  low.lay(64, 554, 2064);
  assert.deepEqual(scrolled.splice(2), [{ y: 1585, animated: false }, { y: 0, animated: false }], "to the end and the bars, no further; the top is 0");
  // S-581: with a hardware keyboard only the Done bar comes up, and the rest of the tab bar is still there.
  for (const [keyboard, y] of [[57, 1528], [300, 1446]]) {
    const typing = draw(64, 139, keyboard);
    typing.lay(64, 554);
    typing.toTop(at(1964, 90));
    assert.deepEqual(scrolled.splice(2), [{ y, animated: false }]);
  }
  // Without the 48 button and its 16 gap the node ends 64 higher.
  web.lay(64, 554);
  assert.equal(web.fits(at(582, 100), at(180, 48)), true);
  assert.equal(web.fits(at(583, 100), at(180, 48)), false);
  web.lay(64, 554, 63);
  assert.equal(web.fits(at(200, 100), at(180, 48)), false, "not decided once the page has moved");

  // iPhone 17 Pro Max, anaphylaxis: the detail ends 793 below the page's top without the button; the tab bar starts at 873.
  const detail = (pageTop: number, end = 793) => at(pageTop + end + 64 - 100, 100);
  const phone = draw(116, 83);
  phone.lay(0, 956);
  assert.equal(phone.fits(detail(0), at(100, 48)), false, "first layout: the page is not yet below the bar");
  phone.lay(116, 840);
  assert.equal(phone.fits(detail(116), at(216, 48)), false, "36 past the tab bar's top");
  assert.equal(phone.fits(detail(116, 757), at(216, 48)), true);
  assert.equal(phone.fits(at(0, 0), at(216, 48)), false, "nothing laid out yet");
  const early = draw(0, 83);
  early.lay(0, 956);
  assert.equal(early.fits(detail(0), at(100, 48)), false, "the bar's height is not known yet");
});
