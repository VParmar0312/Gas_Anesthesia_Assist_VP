/**
 * C1.3 (T-C1.3, craft program §3.1 item 2 and §3.2 "Rhythm"): the type and rhythm tokens, the Section component, the
 * numeral face of a screen, the screen title that never splits a word (S-131), a dose held to its unit in its real
 * column, and the unit-wrap check in the gate. Token arithmetic and source reads only; no data.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import ts from "typescript";
import { fileText, ROOT } from "./helpers/source";
import { AX1, leading, lineFor, numeralFace, roleCap, roleCaps, roleStyle, space, stack, textRoles, typeScale, type TextRole, type TypeSize } from "../constants/theme";
import { screenTitleFitCap, TITLE_EM, TITLE_ROOM_SHARE, titleFitCap } from "../content/toolLive";
import { drawnWidth, EARLIER_EM, hasDose, hasPair, highlightParts, keepPlain, keepTogether, MARK_EM, openDoses, openTooLong, type DoseRoom } from "../utils/highlight";
import { widestRead } from "../components/ui/useMeasuredRoom";

const flat = (file: string) => fileText(file).replace(/\s+/g, " ");
function under(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? under(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
}

test("C1.3: the groupLabel and unit roles, with no cap of their own; the numeral roles hold no font family", () => {
  assert.deepEqual(textRoles.groupLabel, { fontSize: 13, lineHeight: 19, fontWeight: "600" });
  assert.deepEqual(textRoles.unit, { fontSize: 16, lineHeight: 23, fontWeight: "400" });
  for (const role of ["groupLabel", "unit"] as const) {
    assert.equal(roleCaps[role], undefined, role);
    for (const scale of [1, AX1, 3.571]) {
      assert.equal(roleCap(role, scale), undefined, role);
      assert.deepEqual(roleStyle(role, scale), textRoles[role], role);
    }
  }
  // Byte-identical numeral roles: the rounded face is never part of a role (Library, tools, crisis and v1 pages spread them).
  assert.deepEqual(textRoles.numeral, { fontSize: 17, lineHeight: 25, fontWeight: "600", fontVariant: ["tabular-nums"] });
  assert.deepEqual(textRoles.numeralLarge, { fontSize: 22, lineHeight: 28, fontWeight: "600", fontVariant: ["tabular-nums"] });
  for (const [role, style] of Object.entries(textRoles)) assert.ok(!("fontFamily" in style), role);
  assert.deepEqual(numeralFace, { rounded: { fontFamily: "ui-rounded" }, system: {} });
  // No role sets dynamicTypeRamp (constants/theme.ts says why): nothing in the app writes the prop.
  const users = ["app", "components", "features"].flatMap(under).filter((f) => /dynamicTypeRamp/.test(fileText(f)));
  assert.deepEqual(users, []);
  assert.match(fileText("constants/theme.ts"), /C1\.3, dynamicTypeRamp: no role sets it/);
});

test("C1.3: the tiers are 8, 12 and 24 (20 tight), and Section draws them over the screen's own 16", () => {
  assert.deepEqual(stack, { tight: 8, related: 12, section: 24, sectionTight: 20 });
  assert.deepEqual([stack.tight, stack.related, stack.section, stack.sectionTight], [space.sm, space.md, space.xxl, space.xl]);
  const section = flat("components/ui/Section.tsx");
  // C3.6d (T-C3.6), table procedure: was `- SCREEN_GAP`, which is now what `within` is unless a sheet, with a gap of 12, says its own.
  assert.ok(section.includes("const above = first ? 0 : (tight ? stack.sectionTight : stack.section) - within;"));
  assert.ok(section.includes("within = SCREEN_GAP,"));
  assert.ok(section.includes("const SCREEN_GAP = 16;"));
  // The screen's gap is still 16 (this unit does not change it), so a Section sits 24 or 20 under what is above it.
  assert.match(fileText("components/ui/styles.ts"), /screen: \{\s+padding: 20,\s+gap: 16,/);
  assert.ok(section.includes("<View style={{ marginTop: above, gap: stack.tight }}>"));
  assert.ok(section.includes('<Text accessibilityRole="header" {...capProps} style={{ ...style, color: t.muted }}> {label} </Text>'));
  assert.ok(section.includes('const style = useRoleStyle("groupLabel"); const capProps = useRoleProps("groupLabel");'));
  assert.ok(section.includes("<View style={{ gap: stack.related }}>{children}</View>"));
  // Exported from the kit and shown on the catalogue, with both numeral faces.
  const kit = fileText("components/ui/index.tsx");
  assert.match(kit, /export \{ Section \} from "\.\/Section";/);
  assert.match(kit, /export \{ NumeralFace, useNumeralFace \} from "\.\/NumeralFace";/);
  const catalogue = flat("app/catalogue.tsx");
  assert.ok(catalogue.includes('<Section label="A section with a label" first>'));
  assert.ok(catalogue.includes('<Section label="A tight section, 20 pt below" tight>'));
  assert.ok(catalogue.includes('<NumeralFace> <Txt role="numeralLarge">12/19</Txt> </NumeralFace>'));
});

test("C1.3: the rounded numeral face is opt-in, iOS only, on five screens, and never on Library, a tool, a crisis page, a v1 screen or a dose", () => {
  const face = flat("components/ui/NumeralFace.tsx");
  assert.ok(face.includes('const Face = createContext<NumeralFaceName>("system");'), "the default is the system face");
  assert.ok(face.includes('<Face.Provider value={Platform.OS === "ios" ? face : "system"}>{children}</Face.Provider>'), "rules-block rule 7");
  assert.ok(face.includes("return numeralFace[useContext(Face)];"));
  // Who mounts it: Today, Plan, Log (with Progress), the case page, the weekly review; the catalogue shows it.
  const routes = under("app").filter((f) => /<NumeralFace\b/.test(fileText(f)));
  assert.deepEqual(routes.sort(), ["app/(tabs)/log/index.tsx", "app/(tabs)/plan/index.tsx", "app/(tabs)/today/index.tsx", "app/case/[id].tsx", "app/catalogue.tsx", "app/weekly-review.tsx"]);
  assert.deepEqual(["components", "features"].flatMap(under).filter((f) => /<NumeralFace\b/.test(fileText(f))), []);
  for (const f of routes.filter((r) => r !== "app/catalogue.tsx")) {
    const src = flat(f);
    assert.equal(src.split("<NumeralFace>").length - 1, 1, f);
    assert.match(src, /<NumeralFace> <Screen\b/, `${f}: round the whole screen`);
    assert.match(src, /<\/Screen> <\/NumeralFace> \); \}/, f);
  }
  // Who reads it: a count, a fraction, a chart number. Nothing else.
  const readers = ["app", "components", "features"].flatMap(under).filter((f) => /useNumeralFace\(\)/.test(fileText(f)));
  // C2.7 (T-C2.7), table procedure: the case card read it itself; its count is Fraction now, as the section's and the case
  // heading's are. The weekly review reads it for its large number and the line under it.
  assert.deepEqual(readers.sort(), [
    "app/weekly-review.tsx",
    "components/flow/ChecklistSection.tsx",
    "components/flow/Fraction.tsx",
    "components/flow/QuestionCard.tsx",
    "components/ui/NumeralFace.tsx",
    "components/ui/Row.tsx",
    "components/ui/Txt.tsx",
    "features/today/TodayCharts.tsx",
  ]);
  // No dose component, no tool, no Library or crisis file reads or mounts it; nothing under app/appstore or content does.
  const never = [
    "features/DoseLine.tsx", "features/DrugDetail.tsx", "features/CaseChecklist.tsx", "features/ToolPanel.tsx", "features/Discovery.tsx",
    "components/flow/NumberChip.tsx", "components/ui/Result.tsx", "components/ui/clinical.tsx", "utils/highlight.ts",
    "app/(tabs)/library/index.tsx", "app/library/[id].tsx", "app/tool/[id].tsx", "app/(tabs)/or/index.tsx", "app/(tabs)/or/tools.tsx",
    "app/(tabs)/or/crisis/[protocolId].tsx", ...under("app/appstore"),
  ];
  for (const f of never) assert.doesNotMatch(fileText(f), /NumeralFace|ui-rounded/, f);
  // The family is written once, in constants/theme.ts; outside it only the provider's own comment names it.
  assert.deepEqual(["app", "components", "features", "utils", "content"].flatMap(under).filter((f) => /ui-rounded/.test(fileText(f))), ["components/ui/NumeralFace.tsx"]);
  assert.doesNotMatch(fileText("components/ui/NumeralFace.tsx").replace(/\/\*[\s\S]*?\*\//g, ""), /ui-rounded/);
  // The readers add the face after the role, so the role's own style is as it was.
  assert.ok(flat("components/ui/Row.tsx").includes('numeral ? { ...textRoles.numeral, color: t.text } : { ...textRoles.body, color: t.muted, fontVariant: ["tabular-nums"] }, numeral ? face : null, { lineHeight: numeral ? countLine : titleLine }, ]}'));
  // C1.4 (T-C1.4), table procedure: was `role.startsWith("numeral") ? face : null]} {...viewer}>`. The role's Text also
  // takes numberOfLines and the line's own cap after it; the face is still added after the role, for a numeral role only,
  // on the Text and on the role's line with a number and its unit.
  assert.ok(flat("components/ui/Txt.tsx").includes('role.startsWith("numeral") ? face : null]} {...viewer} numberOfLines={numberOfLines} {...own} {...ownViewer}>'));
  assert.ok(flat("components/ui/Txt.tsx").includes('const numeral = role.startsWith("numeral");') && flat("components/ui/Txt.tsx").includes("...(numeral ? face : null) }}"));
  assert.ok(flat("features/today/TodayCharts.tsx").includes("style={[large ? textRoles.numeralLarge : textRoles.numeral, { color: t.text }, face]}"));
});

test("S-131 (C1.3): from AX1 a screen title is capped where its longest word still fits the page, on 2.0 and v1 screens", () => {
  const txt = flat("components/ui/Txt.tsx");
  assert.ok(txt.includes("return capAt(fontScale >= AX1 ? screenTitleFitCap(title, width - 40, textRoles.cardTitle.fontSize, boldText, tracking) : undefined);"));
  const frame = flat("components/ui/index.tsx");
  assert.ok(frame.includes("const TITLE_TRACKING = -0.7;"));
  assert.ok(frame.includes("const titleFit = useTitleFit(title, TITLE_TRACKING);"));
  assert.ok(frame.includes("letterSpacing: TITLE_TRACKING, }} {...titleFit} > {title} </Text>"), "after the role's props, so the fit wins");
  const v1 = flat("features/V1Frame.tsx");
  assert.ok(v1.includes("const fit = useTitleFit(title);"));
  assert.ok(v1.includes("style={{ ...style, color: t.text, marginBottom: 12 }} {...fit}>"));
  // The arithmetic for the title that split ("Component / s", iPhone SE, the largest text): 375 less the page's sides.
  const se = 375 - 40;
  const largest = 3.571;
  const body = (16 / 17) * largest; // the cap at which a 17 pt title is drawn at body size (16 pt times the scale)
  const cap = (title: string, tracking = -0.7) => screenTitleFitCap(title, se, 17, false, tracking)!;
  assert.ok(cap("Components") >= AX1 && cap("Components") < largest, `Components: ${cap("Components")}`);
  // A short title needs no cap under the largest size; a title with one very long word is never under AX1.
  assert.ok(cap("Plan") > largest);
  assert.equal(screenTitleFitCap("Esophagogastroduodenoscopy", 320 - 40, 17), AX1);
  for (const title of ["Laparoscopic cholecystectomy: case setup", "Weekly review", "Preferences", "Components"]) assert.ok(cap(title) >= AX1, title);
  // A title is under body size only when its longest word does not fit there. The wide estimate (titleFitCap, which a
  // case card keeps) put these under body size on the SE; by the glyph table they fit, and are drawn at body size or over.
  for (const title of ["Flumazenil", "Electrolytes", "Epinephrine", "Clinical calculators", "Resident case log"]) {
    assert.ok(cap(title) >= body, `${title}: ${cap(title)}`);
    if (title.length < 13) assert.ok(titleFitCap(title, se, 17)! < body, `${title}, the wide estimate`);
  }
  // These do not fit at body size (measured: scripts/dynamic-type-check.js on /catalogue, /library/setup-lap-chole and
  // /library/rx-dexmedetomidine), so they are drawn smaller, larger than the wide estimate drew them.
  for (const title of ["Components", "Laparoscopic cholecystectomy: case setup", "Dexmedetomidine"]) {
    assert.ok(cap(title) < body, `${title}: ${cap(title)}`);
    assert.ok(cap(title) > titleFitCap(title, se, 17)!, title);
  }
  // The cap is the word's width by the table: the longest word fills no more than TITLE_ROOM_SHARE of the page.
  const em = (word: string) => [...word].reduce((sum, ch) => sum + TITLE_EM[ch], 0);
  assert.equal(TITLE_ROOM_SHARE, 0.95);
  assert.equal(screenTitleFitCap("Dexmedetomidine", se, 17), Math.floor(((se * 0.95) / (em("Dexmedetomidine") * 17)) * 100) / 100);
  // Negative letter spacing gives a little more room, positive spacing none; every letter and digit is in the table.
  assert.ok(cap("Dexmedetomidine", -0.7) > cap("Dexmedetomidine", 0));
  assert.equal(cap("Dexmedetomidine", 2), cap("Dexmedetomidine", 0));
  for (const ch of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") assert.ok(TITLE_EM[ch] > 0.2 && TITLE_EM[ch] < 1, ch);
  // The table's marks at this weight agree with spike S6's phone widths where both exist (measured at 17 pt there; the
  // table holds the widths at title sizes, a little narrower), and a digit is never under the phone's proportional one.
  assert.ok(TITLE_EM["/"] >= MARK_EM.system.slash && TITLE_EM["/"] - MARK_EM.system.slash < 0.01);
  assert.ok(Math.abs(TITLE_EM["–"] - MARK_EM.system.dash) < 0.02);
  // With Bold Text on, glyphs are wider and letters were not measured: the wide estimate decides.
  for (const title of ["Components", "Flumazenil"]) assert.equal(screenTitleFitCap(title, se, 17, true, -0.7), titleFitCap(title, se, 17));
  // The check that measures it: a heading under body size passes only when its widest word would not fit there.
  const script = fileText("../scripts/dynamic-type-check.js");
  // S-858 (5), table procedure: was `const TITLE_FIT_SHARE = 0.91;` and `const held = scale >= AX1 && atBody >
  // result.room * TITLE_FIT_SHARE && result.px + 0.01 >= AX_TITLE_FLOOR;`. The rule is a function now, run here.
  assert.ok(script.includes("const AX_TITLE_FLOOR = AX_DROP.screenTitle.size * AX1;"));
  assert.doesNotMatch(script, /TITLE_FIT_SHARE|0\.91;/);
  assert.ok(script.includes("titleHold({ px: result.px, wide: widest.wide, room: result.room, body, scale, ax1: AX1, floor: AX_TITLE_FLOOR });"));
  assert.ok(script.includes('if (hold !== "none")'), "only a held title passes");
  const { titleHold, TITLE_ROOM_SHARE: share } = createRequire(__filename)("../../scripts/screen-measures.js");
  assert.equal(share, TITLE_ROOM_SHARE, "the script's share is the app's");
  const on = (atBody: number, more: object = {}) => {
    const px = 50;
    return titleHold({ px, wide: (atBody * px) / (16 * largest), room: se, body: 16 * largest, scale: largest, ax1: AX1, floor: 17 * AX1, ...more }).hold;
  };
  // "Components" fits its room at body size (332.6 px in 335): it is the app's margin that holds it, and the check says
  // so. A word wider than the room is held; a word with the margin to spare (0.91 of the room let 305 px pass) is not.
  assert.equal(on(332.6), "margin");
  assert.equal(on(344), "wide");
  assert.equal(on(310), "none");
  assert.equal(on(313), "none");
  assert.equal(on(344, { scale: 1.353 }), "none", "below AX1 nothing is held");
  assert.equal(on(344, { floor: 51 }), "none", "nor under the floor");
  // The room is never the heading's own box (a heading in a row hugs its text, so any word would pass): the larger of
  // its parent's content width and the page less its sides.
  assert.ok(script.includes("return Math.round(Math.max(inner, window.innerWidth - 40));"));
  assert.ok(script.includes("const inner = parent && ps ? parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) : 0;"));
  assert.doesNotMatch(script, /atBody > result\.width/);
  assert.ok(script.includes("if (result.px + 0.01 < body) {"), "a heading under body size is still looked at");
});

test("C1.3: at accessibility sizes a dose is held to its unit by the width its text was really laid out in", () => {
  const hook = flat("components/ui/useMeasuredRoom.ts");
  assert.ok(hook.includes("return !still && !room.earlier && room.scale >= AX1 ? [measured ? { ...room, measured } : room, onLayout] : [room, undefined];"), "nothing is read below AX1, or where the caller says so");
  // The read settles: for one line and text scale only the widest width is kept. A Text that hugs its content is as
  // wide as its longest line, which changes when a dose is opened or held (296, 259, 296 and so on without this).
  const first = widestRead(undefined, 296, 235, 2.643);
  assert.deepEqual(first, { width: 296, line: 235, scale: 2.643 });
  assert.equal(widestRead(first, 259, 235, 2.643), first, "a narrower later read does not replace a wider one (the same object: no redraw)");
  assert.equal(widestRead(first, 296, 235, 2.643), first);
  assert.deepEqual(widestRead(first, 303, 235, 2.643), { width: 303, line: 235, scale: 2.643 });
  // A new page width or a new text size starts again, and the old read is not used for the new room.
  assert.deepEqual(widestRead(first, 259, 290, 2.643), { width: 259, line: 290, scale: 2.643 });
  assert.deepEqual(widestRead(first, 259, 235, 3.571), { width: 259, line: 235, scale: 3.571 });
  assert.ok(hook.includes("setRead((was) => widestRead(was, width, line, scale));"));
  assert.ok(hook.includes("const measured = read && read.line === line && read.scale === scale ? read.width : 0;"));
  // The narrowest column (a checklist row on an iPhone SE) parts "2.3 mg/kg" at the largest text; its own column holds it.
  const room = { line: 375 - 140, numberSize: 17, scale: 3.571 };
  assert.match(openTooLong("2.3", "\u00A0mg/kg", room).unit, /^\u00A0\u200B/);
  assert.equal(openTooLong("2.3", "\u00A0mg/kg", { ...room, measured: 303 }).unit, "\u00A0mg/kg");
  // A dose too long for its real column still opens, and a measure is never used below AX1.
  assert.match(openTooLong("100–200", "\u00A0mcg/kg/min", { ...room, measured: 303 }).unit, /^\u00A0\u200Bmcg/);
  assert.equal(openTooLong("2.3", "\u00A0mg/kg", { ...room, scale: 1.353, measured: 10 }).unit, "\u00A0mg/kg");
  // A plain line with a number and its unit is drawn the same way (Txt), and so is a section's "Next:" line.
  assert.equal(hasDose("Next: Cefazolin 2 g IV before incision"), true);
  assert.equal(hasPair("Next: Cefazolin 2 g IV before incision"), false);
  assert.equal(hasDose("Plan the case"), false);
  assert.equal(openDoses("Cefazolin 2 g IV before incision", { line: 235, numberSize: 13, unitSize: 13, scale: 3.571 }), "Cefazolin 2\u00A0g IV before incision");
  assert.equal(openDoses("Cefazolin 2 g IV before incision", { line: 235, numberSize: 13, unitSize: 13, scale: 1 }), "Cefazolin 2 g IV before incision");
  assert.ok(flat("components/flow/ChecklistSection.tsx").includes("Next: {openDoses(next, nextRoom)}"));
  // Every site that draws openDoses says the line as written off the web (VoiceOver would stop at the opened break).
  assert.ok(flat("components/flow/ChecklistSection.tsx").includes('accessibilityLabel={Platform.OS === "web" ? undefined : spokenIfOpened(`Next: ${next}`, nextRoom)}'));
  const drawers = ["app", "components", "features"].flatMap(under).filter((f) => /\bopenDoses\(/.test(fileText(f)));
  assert.deepEqual(drawers.sort(), ["app/appstore/crisis/[protocolId].tsx", "components/flow/ChecklistSection.tsx", "components/ui/Txt.tsx", "features/DrugDetail.tsx"].sort());
  for (const f of drawers) assert.ok(fileText(f).includes("spokenIfOpened("), f);
  for (const [file, line] of [
    ["components/ui/Txt.tsx", "const [room, onLayout] = useMeasuredRoom(still ? page : { ...page, textWeight: weight }, still);"],
    ["features/DoseLine.tsx", "const [room, onLayout] = useMeasuredRoom(useDoseRoom("],
    ["features/DrugDetail.tsx", 'const [room, onLayout] = useMeasuredRoom({ ...useDoseRoom(fontSize, fontSize), textWeight: "600" });'],
    ["features/CaseChecklist.tsx", "const [read, onLayout] = useMeasuredRoom(given); const room = numeral === true ? given : read;"],
  ])
    assert.ok(flat(file).includes(line), file);
  // A crisis step (numeral) reads no width: its room stays the page's, as before this unit.
  assert.ok(flat("features/CaseChecklist.tsx").includes("onLayout={numeral === true ? undefined : onLayout}"));
});

test("C1.3: the unit-wrap check runs inside the gate's budget step, fails on a miss and lists what cannot fit", () => {
  const read = (file: string) => readFileSync(join(ROOT, "..", "scripts", file), "utf8");
  const gate = read("gate.sh");
  assert.ok(gate.includes(`step budget sh -c 'node scripts/surface-budget.js "$1"; a=$?; node scripts/unit-wrap-check.js "$1" --port 0; b=$?; [ "$a" = 0 ] && [ "$b" = 0 ]' budget $D &`));
  assert.ok(gate.includes('STEPS="typecheck lint test content e2e web ios journeys flow a11y budget overnight datetext"'), "still thirteen steps");
  assert.ok(gate.includes("GREEN 13 of 13"));
  const check = read("unit-wrap-check.js");
  assert.match(check, /const NEAR = 0\.12;/);
  assert.ok(check.includes("misses: starts.filter((d) => d.needs <= d.column * (1 - NEAR)),"));
  assert.ok(check.includes("exempt: starts.filter((d) => d.needs > d.column + 0.5),"));
  // S-861 (1): the column is the width the text's parent gives it, read with the text made long, never the text's own
  // box: one that hugs a split "2" / "g" was narrower than the dose, so the fault was filed as exempt.
  assert.ok(check.includes("const room = Math.max(own, Math.min(inner(root), inner(root.parentElement)));"));
  assert.match(check, /filler\.textContent = " wide"\.repeat\(200\);\s+root\.append\(filler\);\s+const room = [^;]+;\s+filler\.remove\(\);/, "the words come out again at once");
  assert.doesNotMatch(check, /const column = root\.getBoundingClientRect\(\);/);
  assert.ok(check.includes('process.exit(total("misses") || unmeasured || !read ? 1 : 0);'), "a miss, an unread screen or no dose read at all fails");
  assert.ok(check.includes("const REPORT_ONLY = /^\\/(or|appstore)\\/crisis\\//;"));
  assert.ok(check.includes("serveExport(dist, AX5)") && check.includes("await scaleText(page, AX5);"), "the largest text, as screen-measures emulates it");
  // Every unit the app marks as a dose unit is one the check reads.
  for (const unit of ["mcg/kg/min", "mg/kg", "mcg", "mg", "mL", "mEq", "mmol"]) assert.ok(check.includes(unit.replace(/\//g, "\\\\/")), unit);
  // A counted word is not a dose unit: the app lets it wrap at the largest sizes on purpose (keepPlain, S-148).
  assert.doesNotMatch(check.slice(check.indexOf("const UNIT ="), check.indexOf("const TOKEN =")), /puffs|compressions/);
});

test("C1.3: a row's title and value, a chip's label and a case card's glance line take the iOS leading below AX1, never from AX1 up or on a crisis page", () => {
  // The token: the iOS leading of each size that has one; every other size keeps its reading leading.
  assert.deepEqual(
    Object.fromEntries(Object.values(typeScale).map((v) => [v.size, v.lineTight])),
    { 11: 16, 12: 17, 13: 18, 15: 20, 16: 21, 17: 22, 20: 25, 22: 28, 28: 34, 34: 41 },
  );
  for (const v of Object.values(typeScale)) {
    assert.ok(v.lineTight <= v.line && v.lineTight >= v.size * 1.15, `${v.size}/${v.lineTight}`);
    const size = v.size as TypeSize;
    // Below the first accessibility size: tight. From AX1 up, and wherever the caller says loose: the reading leading.
    for (const scale of [1, 1.353, 1.785]) assert.equal(leading(size, scale), v.lineTight, `${size} at ${scale}`);
    for (const scale of [AX1, 2.643, 3.571]) assert.equal(leading(size, scale), lineFor(size), `${size} at ${scale}`);
    for (const scale of [1, AX1, 3.571]) assert.equal(leading(size, scale, true), lineFor(size), `${size} loose at ${scale}`);
  }
  assert.equal(leading(16), 21);
  assert.equal(leading(17), 22);
  assert.equal(leading(15), 20);
  // The roles themselves are as they were: the running text's 16/23 is not a row's 16/21.
  assert.equal(textRoles.body.lineHeight, 23);
  assert.equal(textRoles.numeral.lineHeight, 25);
  // The hook: the phone's text size, and loose inside a StaticScope (the crisis routes mount one from unit C3.1).
  assert.ok(flat("components/ui/useLeading.ts").includes("const { fontScale } = useWindowDimensions(); return leading(size, fontScale, useStaticScope());"));
  // Who takes it: three components, on these lines only.
  const users = ["app", "components", "features"].flatMap(under).filter((f) => /useLeading\(/.test(fileText(f)));
  assert.deepEqual(users.sort(), ["components/flow/CaseCard.tsx", "components/ui/Chip.tsx", "components/ui/Row.tsx", "components/ui/useLeading.ts"]);
  assert.deepEqual(["app", "components", "features"].flatMap(under).filter((f) => /lineTight/.test(fileText(f))), [], "the token is read through leading() only");
  const row = flat("components/ui/Row.tsx");
  assert.ok(row.includes("const titleLine = useLeading(textRoles.body.fontSize); const countLine = useLeading(textRoles.numeral.fontSize);"));
  assert.ok(row.includes("<Text {...capAt(titleCap)} style={{ ...textRoles.body, lineHeight: titleLine, color: t.text }}>"));
  assert.ok(row.includes("{detail ? <Text style={{ ...textRoles.secondary, color: t.muted }}>{detail}</Text> : null}"), "the detail keeps its own leading");
  const chip = flat("components/ui/Chip.tsx");
  assert.ok(chip.includes("const labelLine = useLeading(textRoles.body.fontSize);"));
  // C2.2 (T-C2.2), table procedure: was `<Text style=`; the label measures its own lines (useCapsule).
  assert.ok(chip.includes('<Text onLayout={onText} style={{ ...textRoles.body, lineHeight: labelLine, flexShrink: 1, color: ink, fontWeight: on ? "600" : "400" }}>'));
  // C2.2 (T-C2.2), table procedure: was `const oneLine = Math.max(target, labelLine + 2 * padV);`, one line at the default text size.
  assert.ok(chip.includes("useCapsule({ line: labelLine * fontScale, floor: target, padding: 2 * padV });"), "one line is measured at the leading drawn");
  const card = flat("components/flow/CaseCard.tsx");
  assert.ok(card.includes("const glanceLine = useLeading(typeScale.subhead.size);"));
  // C2.R (S-852 item 6), table procedure: was `wrap ? undefined : 1`; the hero's facts wrap too.
  assert.ok(card.includes('numberOfLines={wraps ? undefined : 1} style={{ color: t.muted, fontSize: typeScale.subhead.size, lineHeight: glanceLine }}'));
  // Running text is untouched: Txt reads no tight leading.
  assert.doesNotMatch(fileText("components/ui/Txt.tsx"), /useLeading|leading\(/);
  // A crisis page draws none of the three, itself or through the kit parts it uses, so its leading is as it was.
  const crisis = [...under("app/(tabs)/or/crisis"), ...under("app/appstore/crisis")];
  assert.equal(crisis.length, 4);
  for (const f of crisis) {
    const src = fileText(f);
    assert.doesNotMatch(src, /<(Row|RowGroup|Chip|CaseCard)\b/, f);
    assert.doesNotMatch(src, /useLeading|lineTight|leading\(/, f);
    assert.doesNotMatch(src, /<Choice\b[^>]*\blist\b/, `${f}: a listed Choice draws rows`);
  }
  for (const f of ["features/EarlierEvent.tsx", "features/StepsNotSaved.tsx", "features/DoseJump.tsx", "features/Refused.tsx", "features/V1CrisisEvent.tsx", "features/Discovery.tsx", "components/ui/Toast.tsx"])
    assert.doesNotMatch(fileText(f), /<(Row|Chip|CaseCard)\b/, f);
});

/**
 * What reaches a crisis page in this unit. No file under app/(tabs)/or/crisis or app/appstore/crisis is edited, and at
 * the default text size and standard contrast a crisis page draws what it drew. Through the kit it takes three things,
 * each named here so that the record says what is true:
 *   1. the screen title's word fit, from AX1 only, and only for a title whose longest word is wider than the page;
 *   2. the Large Content Viewer props on its capped texts (the Badge label, EarlierEvent and StepsNotSaved in the
 *      footer): iOS only, shown on a long press at accessibility sizes, nothing drawn otherwise;
 *   3. a toned container's returned edge in increased contrast and OR-dim: the palette's line, not the tone's
 *      (C1.2's open point; tests/surface-model.test.ts);
 * The measured digit widths (S-830) do not reach it: a crisis screen's dose room is `earlier` (Txt.tsx useDoseRoom, from
 * the screen's own route), so every width is the estimate before S-830, whatever the weight or Bold Text, and no width
 * is read back. A crisis dose leaves its unit exactly where it did, at every text size (the next test pins four lines
 * against the output of the code before this unit). Crisis break points move in C9, under its rendered pins.
 * The kit's bold does not reach it: on a crisis screen `<Txt bold>` keeps the 700 it had (tests/font-weights.test.ts).
 * Nor does the plain line's new path: on a crisis screen a `<Txt>` with a number and a unit ("60 mL sterile water", a
 * Notice's text) is drawn as written at every text size, with no width read back; only a line with a ratio or a range
 * goes through PairTxt, as before this unit, in the page's room and the weights it had (no textWeight, no measure).
 */
test("C1.3: what reaches a crisis page through the kit is the title fit, the viewer and the edge colour; its bold stays 700 and its dose room keeps the earlier widths", () => {
  const page = fileText("app/(tabs)/or/crisis/[protocolId].tsx");
  const v1 = fileText("app/appstore/crisis/[protocolId].tsx");
  // The bold lines the crisis pages draw through the kit, which keep their weight.
  assert.ok(page.includes("<Txt bold>Local contact: {p.emergencyContact}</Txt>"));
  assert.ok(page.includes("<Txt bold>Started {startedTitle(session.startedAt)}</Txt>"));
  assert.ok(v1.includes("V1CrisisEvent") && flat("features/V1CrisisEvent.tsx").includes("<Txt bold>"));
  assert.ok(fileText("components/ui/Txt.tsx").includes("return boldWeight(isCrisisScreen(useContext(NavigationRouteContext)?.name));"));
  // 1. The title: the kit's Screen on the 2.0 page, V1Title in the v1.0.0 frame.
  assert.ok(page.includes("<Screen title={entry.title} back crisis={false}>"));
  assert.ok(fileText("components/ui/index.tsx").includes("const titleFit = useTitleFit(title, TITLE_TRACKING);"));
  assert.ok(fileText("features/V1Frame.tsx").includes("const fit = useTitleFit(title);"));
  // 2. The viewer: the parts a crisis page imports that carry it.
  for (const [part, file] of [["Badge", "components/ui/clinical.tsx"], ["EarlierEvent", "features/EarlierEvent.tsx"], ["StepsNotSaved", "features/StepsNotSaved.tsx"]]) {
    assert.ok(page.includes(part), part);
    assert.ok(fileText(file).includes("largeContent("), file);
  }
  // 3. The edge: a Card's returned edge is the palette's line.
  // C1.4 (T-C1.4), table procedure: was `borderColor: t.line, borderLeftColor: tone ? t.tones[tone].line : t.line,`. The
  // tone's bar is a strip now (ToneBar), so the card's edge is the palette's line on every side and no side has its own.
  // C2.3 (S-860 item 14), table procedure: was the words of a comment before the two lines; it is the code, and the bar a crisis
  // page's slate card keeps (CrisisLook).
  assert.ok(flat("components/ui/Card.tsx").includes("borderColor: t.line, borderWidth: t.containerEdge, }, // C1.4: the room the leading bar takes"));
  assert.ok(flat("components/ui/Card.tsx").includes('const bar = tone && (tone !== "slate" || crisis) ? tone : undefined;'));
  assert.doesNotMatch(flat("components/ui/Card.tsx"), /borderLeftColor:|borderLeftWidth:/);
  // Not the plain line's dose path: the dantrolene diluent line and a Notice's text are plain <Txt> strings with a
  // number and a unit and no ratio, so on a crisis screen they are a plain Text, as written, at every text size.
  const diluent = "Reconstitute each vial with 60 mL sterile water according to the exact product instructions. A vial count is not the dose to administer.";
  assert.ok(flat("app/(tabs)/or/crisis/[protocolId].tsx").includes("<Txt> {`Reconstitute each vial with ${dose.diluentPerVialMl} mL sterile water according to the exact product instructions. A vial count is not the dose to administer.`} </Txt>"));
  assert.deepEqual([hasDose(diluent), hasPair(diluent)], [true, false]);
  assert.ok(flat("components/ui/Appear.tsx").includes("<Txt>{children}</Txt>"), "a Notice's string is a plain Txt");
  const txt = flat("components/ui/Txt.tsx");
  assert.ok(txt.includes("export function useOnCrisisScreen(): boolean { return isCrisisScreen(useContext(NavigationRouteContext)?.name); }"));
  assert.ok(txt.includes("const crisis = useOnCrisisScreen();"));
  assert.ok(txt.includes('if (typeof given === "string" && (hasPair(given) || (!crisis && hasDose(given))))'), "no dose path on a crisis screen");
  assert.ok(txt.includes("still={crisis}"), "and a ratio's line reads no width there");
  assert.ok(txt.includes("const page = useDoseRoom(size, size, still ? undefined : weight);"), "in the weights it had");
  assert.ok(flat("components/ui/useMeasuredRoom.ts").includes("return !still && !room.earlier && room.scale >= AX1 ?"), "nor does any room of a crisis screen");
  // Not the S-830 digit widths: every room is built by useDoseRoom, which marks a crisis screen's room `earlier`.
  assert.ok(page.includes('<Highlighted text={a.detail} tone="slate" size={17} numeral />'));
  assert.ok(txt.includes("const earlier = useOnCrisisScreen(); const room: DoseRoom = { line: usePageWidth() - 140, numberSize, unitSize, scale: fontScale, numberWeight, boldText }; return earlier ? { ...room, earlier } : room;"));
  // Both crisis stacks take their rooms from that hook and build none by hand: the v1.0.0 page calls it twice and
  // spreads it, the 2.0 steps go through Highlighted. No file in the app writes a room's `scale:` but the hook.
  assert.equal(v1.split("...useDoseRoom(").length - 1, 2);
  assert.doesNotMatch(v1 + page, /numberSize:/);
  assert.ok(flat("features/CaseChecklist.tsx").includes("const given = { ...useDoseRoom(numeral ? textRoles.numeral.fontSize : size, size), column };"));
  const builders = ["app", "components", "features"].flatMap(under).filter((f) => /\bnumberSize: ?[\w.]+,|\bnumberSize,/.test(fileText(f)));
  assert.deepEqual(builders, ["components/ui/Txt.tsx"], "the hook alone writes a room");
});

test("C1.3: a crisis room draws four crisis doses exactly as the code before this unit did; any other room takes the S-830 widths", () => {
  // Each expected string is the output of utils/highlight.ts at 805e65ee (the commit before this unit) for the room the
  // page gives the line, read by running that file. U+00A0 holds the unit; U+200B after it would let the unit leave.
  const action = (width: number, scale: number): DoseRoom => ({ line: width - 66, numberSize: 17, unitSize: 17, scale, numberWeight: "600" });
  const step = (width: number, scale: number): DoseRoom => ({ line: width - 140, numberSize: 17, unitSize: 17, scale, numberWeight: "600" });
  const drawn = (text: string, room: DoseRoom) => keepPlain(openDoses(text, room), room);
  const parts = (text: string, room: DoseRoom) => keepTogether(highlightParts(text), room).map((p) => p.text).join("");
  const mh = "MHAUS initial bolus: 2.5 mg/kg IV rapidly. Repeat according to clinical response. Select and verify the exact formulation below.";
  const lines: [string, (text: string, room: DoseRoom) => string, string, DoseRoom, string][] = [
    // v1.0.0 bronchospasm, 440 pt at the largest text.
    ["v1 bronchospasm", drawn, "Epinephrine IV 10–100 mcg bolus if severe/not responding", action(440, 3.571), "Epinephrine IV 10\u2060–\u2060100\u00A0mcg bolus if severe/not responding"],
    // v1.0.0 malignant hyperthermia, 320 pt at AX4.
    ["v1 MH", drawn, "Dantrolene 2.5 mg/kg IV bolus", action(320, 3.143), "Dantrolene 2.5\u00A0mg/kg IV bolus"],
    // v1.0.0 anaphylaxis, 402 pt at the largest text.
    ["v1 anaphylaxis", drawn, "Epinephrine IM 0.3-0.5 mg (adults)", action(402, 3.571), "Epinephrine IM 0.3\u2060-\u20600.5\u00A0mg (adults)"],
    // 2.0 malignant hyperthermia, 430 pt at the largest text.
    ["2.0 MH", parts, mh, step(430, 3.571), mh.replace("2.5 mg/kg", "2.5\u00A0mg/kg")],
  ];
  for (const [name, draw, text, room, atHead] of lines) {
    for (const boldText of [false, true])
      assert.equal(draw(text, { ...room, boldText, earlier: true, measured: 900 }), atHead, `${name}: a crisis room, Bold Text ${boldText}`);
    // The same room without the mark takes the measured digit width (0.643 em, not 0.62) and lets the unit leave.
    assert.equal(draw(text, room), atHead.replace(/\u00A0(mcg|mg)/, "\u00A0\u200B$1"), `${name}: any other room`);
    assert.notEqual(draw(text, room), atHead, name);
  }
  // The widths themselves: a crisis room counts a digit at 0.62 em in every weight and with Bold Text; any other, S-830's.
  assert.deepEqual(EARLIER_EM, { digit: 0.62, thin: 0.3, wide: 0.9, letter: 0.57, other: 0.62 });
  for (const weight of ["400", "600", "700"] as const)
    for (const boldText of [false, true]) assert.equal(Math.round(drawnWidth("0123456789", 100, 1, { weight, boldText, earlier: true })), 620);
  assert.equal(Math.round(drawnWidth("0123456789", 100, 1, { weight: "600" })), 643);
  assert.equal(Math.round(drawnWidth("0123456789", 100, 1, { weight: "600", boldText: true })), 681);
  // Every mark is the earlier one too: "10–100 mcg/kg, 5%" as it was summed before S-830.
  assert.equal(Math.round(drawnWidth("10–100 mcg/kg, 5%", 1, 1, { weight: "700", boldText: true, earlier: true }) * 1000), Math.round((6 * 0.62 + 0.62 + 2 * 0.3 + 0.9 + 4 * 0.57 + 0.3 + 0.3 + 0.9) * 1000));
});

/** A file's code without its comments, for a count of the props it writes. */
const code = (file: string) => fileText(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

/** A text's cap written as itself, or a label's. */
const CAP = /maxFontSizeMultiplier|roleProps\("label"\)/;
/** The top-level functions and constants a source exports, each with its own text. */
function exported(file: string, src: string): { name: string; text: string }[] {
  return ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX).statements.flatMap((n) => {
    if (!ts.canHaveModifiers(n) || !ts.getModifiers(n)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return [];
    if (ts.isFunctionDeclaration(n) && n.name) return [{ name: n.name.text, text: n.getText() }];
    return ts.isVariableStatement(n) ? n.declarationList.declarations.map((d) => ({ name: d.name.getText(), text: d.getText() })) : [];
  });
}
/**
 * S-858 (3): the helpers that write a cap for whoever calls them: every exported function (a component is walked where it
 * is) whose code writes maxFontSizeMultiplier or calls such a helper. Found in the source, so a new one is walked too.
 */
function capHelpers(read: Record<string, string>): string[] {
  const all = Object.entries(read).flatMap(([f, src]) => exported(f, src)).filter(({ name }) => !/^[A-Z][A-Za-z0-9]*[a-z]/.test(name));
  const found = new Set<string>();
  for (let n = -1; n !== found.size; ) {
    n = found.size;
    for (const { name, text } of all)
      if (/maxFontSizeMultiplier/.test(text) || [...found].some((h) => h !== name && new RegExp(`\\b${h}\\(`).test(text))) found.add(name);
  }
  return [...found].sort();
}
/** The files that write a fixed cap, as themselves or through a helper; a role with no cap at the largest size is none. */
function cappedFiles(read: Record<string, string>): string[] {
  const helpers = capHelpers(read);
  const uncapped = (args: string) => {
    const role = /^"(\w+)"/.exec(args)?.[1];
    return !!role && role in textRoles && roleCap(role as TextRole, 3.571) === undefined;
  };
  const calls = (src: string) => helpers.some((h) => [...src.matchAll(new RegExp(`(?<!function )\\b${h}\\(([^)]*)`, "g"))].some((m) => !uncapped(m[1])));
  return Object.keys(read).filter((f) => CAP.test(read[f]) || calls(read[f]));
}

test("C1.3: every text with a fixed Dynamic Type cap is read through the iOS Large Content Viewer, or is listed with the reason", () => {
  const txt = flat("components/ui/Txt.tsx");
  assert.ok(txt.includes('Platform.OS === "ios" ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title } : {};'), "iOS only, the text as the title");
  // A role with a cap at this text size (a label, the hero numeral, a title below AX1) and a line with its own cap.
  assert.ok(txt.includes('const viewer = capProps.maxFontSizeMultiplier !== undefined && typeof children === "string" ? largeContent(children) : null;'));
  assert.ok(txt.includes('const viewer = maxScale && typeof given === "string" ? largeContent(given) : null;'));
  assert.ok(txt.includes("const ownViewer = maxScale && text !== undefined ? largeContent(text) : null;"));
  assert.ok(txt.includes("const pairViewer = text !== undefined && (capProps.maxFontSizeMultiplier !== undefined || maxScale) ? largeContent(text) : null;"));
  assert.ok(txt.includes("<PairTxt {...capProps} {...own} {...pairViewer} text={text}"));
  assert.ok(txt.includes("<Text numberOfLines={numberOfLines} {...cap} {...viewer} style={style}>"));
  const VIEWER = /largeContent\(|accessibilityShowsLargeContentViewer/;
  // The capped sites with no viewer, each with its reason. Anything else that writes a cap must have the viewer.
  const WITHOUT: Record<string, string> = {
    "app/(tabs)/or/crisis/[protocolId].tsx": "a crisis page: no file under the crisis routes is edited in this unit (the step number and the timer's caveat keep their caps as written)",
    "app/appstore/crisis/[protocolId].tsx": "a v1 crisis page: its file is not edited (the step number in its circle, also read as part of the step)",
    "features/DrugDetail.tsx": "a title's word-fit cap from AX1 (titleFitCap): drawn as large as its longest word has room for, never under the first accessibility size",
    // S-858 (3), table procedure: the walk read two literals and saw only the three files above. These write their cap
    // through a helper (capAt, useTitleFit): each cap is a fit, so the text is already drawn as large as it can be.
    "app/(tabs)/or/tools.tsx": "a tool row's title and summary: the word fit (titleFitCap), never under the first accessibility size",
    "app/appstore/airway.tsx": "a v1 plan card's title: the word fit (wordFitCap)",
    "components/flow/CaseCard.tsx": "a case card's title: the word fit from AX1 (titleFitCap)",
    "components/ui/Heading.tsx": "a section title's `maxScale`, which its one caller sets to the word fit (Progress, wordFitCap)",
    "components/ui/Row.tsx": "a row's title: the word fit from AX1 (titleFitCap), or the caller's word fit for a list (wordFitCap)",
    "components/ui/index.tsx": "the screen title: the word fit from AX1 (useTitleFit), never under the first accessibility size",
    "features/CaseChecklist.tsx": "a checklist line: smaller only where a number would be cut in two (numberCap, wordFitCap)",
    "features/V1Frame.tsx": "a v1 screen's title: the word fit from AX1 (useTitleFit)",
    // C2.2 (T-C2.2), table procedure: new. The cap and its viewer are both in the helper (placeholderProps, asserted below).
    "features/Discovery.tsx": "Library's empty search field: its helper (placeholderProps) writes the viewer with the cap",
  };
  const read = Object.fromEntries(["app", "components", "features"].flatMap(under).map((f) => [f, code(f)]));
  // C2.2 (T-C2.2), table procedure: was the four without placeholderProps (an empty search field's words).
  assert.deepEqual(capHelpers(read), ["capAt", "placeholderProps", "roleProps", "useRoleProps", "useTitleFit"], "the helpers that write a cap");
  const capped = cappedFiles(read);
  // The one caller of Heading's cap is the word fit its reason names.
  assert.deepEqual(Object.keys(read).filter((f) => /<Heading\b[^>]*\bmaxScale=/.test(read[f])), ["features/log/ProgressView.tsx"]);
  assert.match(read["features/log/ProgressView.tsx"], /<Heading maxScale=\{wordFitCap\(/);
  const without = capped.filter((f) => !VIEWER.test(code(f))).sort();
  assert.deepEqual(without, Object.keys(WITHOUT).sort());
  for (const reason of Object.values(WITHOUT)) assert.ok(reason.length > 20);
  // C2.R review: a button's own cap is a prop, which the walk above cannot see. Each <Button textMaxScale> names what the
  // viewer shows (largeTitle), or its cap is a word fit: already as large as its longest word has room for.
  const FIT: Record<string, string[]> = {
    "app/(tabs)/today/index.tsx": ["wholeWords(repeat.title)", 'wholeWords("Preferences,")'],
    "components/ui/Choice.tsx": ["cap"],
    "features/DoseJump.tsx": ["WORD_SCALE"],
    "features/log/QuickLog.tsx": ['beside("Undo save")', 'beside("Undo delete")'],
  };
  const buttons = Object.fromEntries(
    Object.entries(read).flatMap(([f, src]) => {
      const caps = [...src.matchAll(/\btextMaxScale=\{((?:[^{}]|\{[^{}]*\})*)\}\s*(largeTitle=)?/g)];
      return caps.length ? [[f, caps] as const] : [];
    }),
  );
  assert.deepEqual(Object.keys(buttons).sort(), [...Object.keys(FIT), "app/(tabs)/log/index.tsx", "features/KeyboardDone.tsx"].sort());
  for (const [f, caps] of Object.entries(buttons)) assert.deepEqual(caps.filter((m) => !m[2]).map((m) => m[1]), FIT[f] ?? [], `${f}: a cap with no viewer`);
  // C2.2 (S-866 item 18): a pinned footer's cap reaches a button through a context, which neither walk above sees. The
  // screens that set one are these, and Button names itself in the viewer whenever that cap is what holds its label down.
  const providers = Object.keys(read).filter((f) => /<(FooterTextScale|DockedTextScale)\.Provider/.test(read[f])).sort();
  // C3.7 (T-C3.7), table procedure: the catalogue is new here; its sample of a docked button sets the same cap.
  assert.deepEqual(providers, ["app/catalogue.tsx", "components/ui/index.tsx", "features/CaseEditorSheet.tsx", "features/CaseImport.tsx"]);
  assert.ok(flat("components/ui/Button.tsx").includes("const pinnedMaxScale = dockedMaxScale ?? footerMaxScale;"));
  assert.ok(flat("components/ui/Button.tsx").includes("{...(pinnedMaxScale !== undefined && pinnedMaxScale < fontScale ? largeContent(largeTitle ?? title) : {})}"));
  assert.ok(flat("components/ui/useSearchWell.ts").includes("{ ...capAt(cap), ...(fontScale >= AX1 ? largeContent(words) : {}) }"));
  assert.match(read["app/(tabs)/log/index.tsx"], /title="⋯"[^>]*? largeTitle="More"/, "a word, not the mark");
  // The sites, by file: how many times each writes the viewer (a new capped text in one of them must add its own).
  const count = (f: string) => code(f).split(/largeContent\(|accessibilityShowsLargeContentViewer/).length - 1;
  const want: Record<string, number> = {
    "app/catalogue.tsx": 1,
    // C2 close, table procedure: new; it was in WITHOUT above. The week's count, named on its heading.
    "app/weekly-review.tsx": 1,
    "components/ui/BarBack.tsx": 1,
    // C2.R review, table procedure: was 2. The third is largeTitle (a button with its own fixed cap).
    // C2.2 (T-C2.2), table procedure: was 3. The fourth is a label held down by its pinned footer's cap.
    "components/ui/Button.tsx": 4,
    "components/ui/Answers.tsx": 1,
    "components/ui/useSearchWell.ts": 1,
    "components/ui/Choice.tsx": 1,
    "components/ui/Field.tsx": 1,
    "components/ui/Segmented.tsx": 1,
    // C2.4 (T-C2.4), new: the message and each of its actions, capped in the OR tab's footer (utils/toastFit.ts).
    "components/ui/Toast.tsx": 2,
    // C1.4 (T-C1.4), table procedure: was 4. The fifth is a role's line with its own cap (<Txt role maxScale>, ownViewer);
    // the sixth is a role's capped line with a number and its unit (pairViewer), which had the role's viewer before C1.4.
    "components/ui/Txt.tsx": 6,
    "components/ui/clinical.tsx": 2,
    "components/flow/EvidenceBadge.tsx": 1,
    "components/shell/NativeShellTabs.ios.tsx": 1,
    // C2.P (papercuts-c2r 14), table procedure: was 1. The second is the sheet's title where it is drawn on one line.
    // C3.6a (T-C3.6), table procedure: was 2. The third is the title in the bar, capped as the bar's words are.
    "features/CaseEditorSheet.tsx": 3,
    "features/EarlierEvent.tsx": 1,
    // C3.6a (T-C3.6), table procedure: new, with its viewer: "Log case is below" (MoreBelow).
    "features/SheetFooter.tsx": 1,
    "features/StepsNotSaved.tsx": 1,
    "features/ToolPanel.tsx": 3,
    "features/capture/CaptureSheet.tsx": 1,
    // C3.6c (T-C3.6), table procedure: was 2, Skip and the title in a bar of its own. It is CaseEditorSheet's bar now, counted there.
  };
  const have = Object.fromEntries(["app", "components", "features"].flatMap(under).filter((f) => VIEWER.test(code(f))).map((f) => [f, count(f)]));
  assert.deepEqual(have, want);
  // In a file with both, the capped texts left without one, with the reason.
  const tool = flat("features/ToolPanel.tsx");
  assert.ok(tool.includes("<Text {...valueCapProps(labelCap)} {...largeContent(text)} style={{ ...labelStyle, color: t.muted }}>"), "a tray label");
  assert.ok(tool.includes('{...valueCapProps(1.5)} {...largeContent("More below")}'));
  assert.ok(tool.includes("{...largeContent(source)}"), "the tray's source line");
  // A tray value is selectable (its long press is Copy) and its cap is the size at which it fits the tray: no viewer.
  assert.ok(tool.includes("<Text selectable {...(inTray ? fit.props : {})} {...(cap ? valueCapProps(cap) : {})}"));
  // The earlier-event footer: all four capped lines, only where the cap is (the footer).
  const earlier = flat("features/EarlierEvent.tsx");
  assert.ok(earlier.includes("const big = (words: string) => (footer ? largeContent(words) : null);"));
  assert.equal(earlier.split("{...cap} {...big(").length - 1, 4);
  assert.equal(earlier.split("{...cap}").length - 1, 4, "no capped line of the footer without it");
  // The bar's controls carry it on the control, as Button does; a label on its own text.
  assert.ok(flat("components/ui/BarBack.tsx").includes('{...largeContent("Back")}'));
  assert.ok(flat("features/CaseEditorSheet.tsx").includes('{...largeContent(confirm ? "Keep editing" : closeLabel)}'));
  assert.ok(flat("components/ui/clinical.tsx").includes('<Text {...roleProps("label")} {...largeContent(label)} style={{ ...textRoles.label, color: c.ink, flexShrink: 1 }}>'));
  assert.ok(flat("components/flow/EvidenceBadge.tsx").includes('<Text {...roleProps("label")} {...largeContent(word)} style={{ ...textRoles.label, color: c.ink }}>'));
  assert.ok(flat("components/ui/Segmented.tsx").includes("{...(cap === undefined ? null : largeContent(display(o)))}"));
});

test("S-858: a cap written through a helper is walked, in a file with no cap of its own", () => {
  const made = {
    "kit.tsx": 'export const capAt = (n: number) => ({ maxFontSizeMultiplier: n });\nexport function useFit(w: string) {\n  return capAt(w.length);\n}',
    "roles.tsx": 'export function useRoleProps(role: TextRole) {\n  return { maxFontSizeMultiplier: roleCap(role) };\n}',
    "direct.tsx": "<Text {...capAt(1.3)}>Words</Text>",
    "second.tsx": "const fit = useFit(title);\nreturn <Text {...fit}>{title}</Text>;",
    "label.tsx": 'const p = useRoleProps("label");',
    // Not capped: a role with none at the largest size, a helper's name in another word, no helper at all.
    "body.tsx": 'const p = useRoleProps("body");\nconst q = useRoleProps("cardTitle");',
    "other.tsx": "recapAt(3); const capAtlas = 1;",
    "plain.tsx": "<Text>Words</Text>",
  };
  assert.deepEqual(capHelpers(made), ["capAt", "useFit", "useRoleProps"]);
  assert.deepEqual(cappedFiles(made), ["kit.tsx", "roles.tsx", "direct.tsx", "second.tsx", "label.tsx"]);
  // By the two literals alone, as the guard read before, the three screens were not seen.
  assert.deepEqual(Object.entries(made).filter(([, src]) => CAP.test(src)).map(([f]) => f), ["kit.tsx", "roles.tsx"]);
});
