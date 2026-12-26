/**
 * U1.6b design review fixes: hierarchy (Plan's one focal element), density (no box inside a box on Log), dose type
 * (only the number is the hero), colour meaning (purple is Suggested only, D-60), a segmented Cases/Progress control and
 * one way of writing a day. Style only: the joined dose text is the string the page showed before (D-12).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AX1, categoryTone, roleCap, roleStyle, textRoles, typeScale, type TextRole } from "../constants/theme";
import { doseLineParts, doseLineRuns, highlightParts, keepTogether, unbreakable, wholeUnit } from "../utils/highlight";
import { dayTitle } from "../utils/dayTitle";
import { propofolDoses } from "../content/drugDetails";
import { checkedDrugs } from "../content/drugChecks";
import { source } from "./helpers/source";

const root = path.join(__dirname, "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8");
const flat = (...p: string[]) => read(...p).replace(/\s+/g, " ");

test("U1.6b rule 3: a dose string has at most one hero, its first dose range; the parts join back to the text unchanged", () => {
  assert.deepEqual(doseLineParts("approximately 1–1.5 mg/kg · IV"), [
    { text: "approximately ", kind: "plain" },
    { text: "1–1.5", kind: "hero" },
    { text: " mg/kg", kind: "plain" },
    { text: " · IV", kind: "plain" },
  ]);
  // A later dose on the same string is a smaller numeral with a plain unit, never a second hero.
  assert.deepEqual(doseLineParts("0.02–0.04 mg/kg IV/IM (max 4 mg per dose)"), [
    { text: "0.02–0.04", kind: "hero" },
    { text: " mg/kg", kind: "plain" },
    { text: " IV/IM (max ", kind: "plain" },
    { text: "4", kind: "numeral" },
    { text: " mg", kind: "plain" },
    { text: " per dose)", kind: "plain" },
  ]);
  // A compound dose stays one string: the separators stay inside plain text, never at the end of a split row.
  const compound = "1–2 mg/kg IV; 4–6 mg/kg IM (induction)";
  assert.deepEqual(
    doseLineParts(compound).map((p) => [p.text, p.kind]),
    [
      ["1–2", "hero"],
      [" mg/kg", "plain"],
      [" IV; ", "plain"],
      ["4–6", "numeral"],
      [" mg/kg", "plain"],
      [" IM (induction)", "plain"],
    ],
  );
  // D-12: every propofol label line and every v1 dose joins back to the exact string, with at most one hero.
  const texts = [
    ...propofolDoses.map((d) => `${d.amount} ${d.unit} · ${d.route}`),
    ...checkedDrugs.map((d) => d.dose),
  ];
  const CEILING_ONLY = "Periop premedication: no more than 300 mg PO in most opioid-naive patients (100–300 mg over 65 years);";
  const noHero: string[] = [];
  for (const text of texts) {
    const parts = doseLineParts(text);
    assert.equal(parts.map((p) => p.text).join(""), text, text);
    assert.ok(parts.filter((p) => p.kind === "hero").length <= 1, text);
    // U1.6c: a string with numerals has exactly one hero when it carries a dose (a number with a dose unit), else none.
    const hasDose = /\d\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)(?!\w)/.test(text);
    // C1.3 (S-123), table procedure: was `hasDose ? 1 : 0` for every string. A line whose only amounts are a written
    // ceiling and its band in brackets carries a dose unit and no dose to draw as the hero (a ceiling is never the
    // hero): the checked gabapentin line, and no other, named below.
    const ceilingOnly = text.startsWith(CEILING_ONLY);
    if (ceilingOnly) noHero.push(text);
    if (parts.some((p) => p.kind === "numeral"))
      assert.equal(parts.filter((p) => p.kind === "hero").length, hasDose && !ceilingOnly ? 1 : 0, text);
  }
  assert.equal(noHero.length, 1, "the gabapentin line is read");
  assert.equal(checkedDrugs.find((d) => d.dose === noHero[0])?.name, "Gabapentin");
  assert.deepEqual(doseLineParts(noHero[0]).filter((p) => p.kind !== "plain").map((p) => [p.text, p.kind]), [["300", "numeral"], ["100–300", "numeral"]]);
});

test("U1.6c rule 3: the dose hero is a dose, never a threshold: a dose unit follows it and no comparison sign precedes it", () => {
  const texts = [
    ...propofolDoses.map((d) => `${d.amount} ${d.unit} · ${d.route}`),
    ...checkedDrugs.map((d) => d.dose),
  ];
  const doseUnit = /^\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)(?:\/(?:kg|min|hr|h|mL))?(?!\w)/;
  let heroes = 0;
  for (const text of texts) {
    const parts = doseLineParts(text);
    const i = parts.findIndex((p) => p.kind === "hero");
    if (i < 0) continue;
    heroes++;
    const before = parts.slice(0, i).map((p) => p.text).join("");
    const after = parts.slice(i + 1).map((p) => p.text).join("");
    // C1.3 (S-123), table procedure: was `assert.match(after, doseUnit, ...)` alone. A count whose strength follows in
    // brackets ("4–6 puffs (100 mcg each)") is a dose too; every other hero is still followed by a dose unit.
    const counted = /^ (?:puffs?|tablets?|drops?) \(\d[\d.,–-]*\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol) each\)/.test(after);
    if (!counted) assert.match(after, doseUnit, `hero "${parts[i].text}" is not followed by a dose unit: ${text}`);
    assert.doesNotMatch(before, /[≥≤<>]\s*$/, `hero "${parts[i].text}" is a threshold: ${text}`);
    // C1.3 (S-123): nor is it a written ceiling.
    assert.doesNotMatch(before, /\b(?:no more than|max(?:imum)?\.?|up to)\s*$/i, `hero "${parts[i].text}" is a ceiling: ${text}`);
  }
  // The counted heroes are the albuterol inhaler's puffs, and no other line's.
  assert.deepEqual(
    texts.map((text) => doseLineParts(text)).flatMap((parts) => {
      const i = parts.findIndex((p) => p.kind === "hero");
      return i >= 0 && /^ puffs \(/.test(parts.slice(i + 1).map((p) => p.text).join("")) ? [parts[i].text] : [];
    }),
    ["4–6"],
  );
  assert.ok(heroes >= 60, `only ${heroes} dose strings have a hero`);
  // "≥ 50 kg" is the weight band; the dose is 1000 mg.
  const acetaminophen = checkedDrugs.find((d) => d.name === "Acetaminophen IV (Ofirmev)");
  assert.ok(acetaminophen);
  assert.equal(doseLineParts(acetaminophen.dose).find((p) => p.kind === "hero")?.text, "1000");
  assert.deepEqual(
    doseLineParts("≥ 50 kg: 1000 mg IV q6h").map((p) => [p.text, p.kind]),
    [
      ["≥ ", "plain"],
      ["50 kg", "plain"],
      [": ", "plain"],
      ["1000", "hero"],
      [" mg", "plain"],
      [" IV q6h", "plain"],
    ],
  );
  // An inhaled agent's MAC percentage is not a dose: its line has no hero (the percentages stay numerals).
  for (const name of ["Sevoflurane", "Desflurane", "Isoflurane", "Nitrous Oxide"]) {
    const drug = checkedDrugs.find((d) => d.name === name);
    assert.ok(drug, name);
    assert.equal(doseLineParts(drug.dose).filter((p) => p.kind === "hero").length, 0, drug.dose);
  }
});

test("U1.6b rule 3: a number range never breaks across lines, and only invisible joiners are added", () => {
  assert.equal(unbreakable("100–200"), "100\u2060–\u2060200");
  assert.equal(unbreakable("2 to 4"), "2\u00A0to\u00A04");
  assert.equal(unbreakable("4"), "4");
  for (const p of checkedDrugs.flatMap((d) => doseLineParts(d.dose)).filter((p) => p.kind !== "plain"))
    assert.equal(unbreakable(p.text).replace(/\u2060/g, "").replace(/\u00A0/g, " "), p.text);
});

test("U1.6b rule 3: every v1 dose on a drug page is drawn by DoseLine, whole or one row per use (drug-1's label rows are NumberChips); one focal number", () => {
  const drug = flat("features", "DrugDetail.tsx");
  // U2.8c (S-080): drug-1's structured label rows show their amount, unit and route as given in a number chip (numeral
  // role), any word before the amount in the same line of text (S-153); never computed, never split. A dose string is one DoseLine, or one row
  // per use cut at its own semicolons (S-361, tests/dose-rows.test.ts); on a page with any chip it draws no hero (the
  // chip is the one focal number), and a chip cut from it is drawn in place of its span.
  assert.match(drug, /<DoseLine text=\{`\$\{d\.amount\} \$\{d\.unit\} \$\{d\.route\}`\} noHero chip=\{<NumberChip testID="dose-chip" value=\{d\.value\} unit=\{d\.unit\} route=\{d\.route\} \/>\} \/>/);
  // U2.8c fix: the chip's number is held together (unbreakable) and kept to its unit by a no-break space.
  assert.match(
    flat("components", "flow", "NumberChip.tsx"),
    /const numeric = \/\^\\d\/\.test\(value\); const shown = numeric \? unbreakable\(value\) : value;/,
  );
  // U2.8c fix 4: a tappable chip's number is the numeral role, a static chip's the large numeral role (no box).
  // U2.8c fix 5 (critic, Typography 3): the numeral roles are for numbers; a static worded value ("Supine") is the body
  // role at 600, after its field label in the body role, muted.
  assert.match(
    flat("components", "flow", "NumberChip.tsx"),
    /const valueRole = onPress \? textRoles\.numeral : numeric \? textRoles\.numeralLarge : \{ \.\.\.textRoles\.body, fontWeight: "600" as const \};/,
  );
  assert.match(
    flat("components", "flow", "NumberChip.tsx"),
    /\{field \? \( <> <Text style=\{\{ \.\.\.textRoles\.body, color: t\.muted \}\}>\{field\}<\/Text> \{"\\u00A0\\u00A0"\} <\/> \) : null\} <Text style=\{\{ \.\.\.valueRole, color: t\.text \}\}>\{shown\}<\/Text> \{after \? \( <> \{"\\u00A0"\}/,
  );
  assert.match(
    drug,
    /<DoseLine text=\{v1\.dose\} noHero=\{page\.labelRows\.length > 0 \|\| page\.chipOn !== null\} chip=\{page\.chipOn === "v1" \? chipView : undefined\} \/>/,
  );
  assert.doesNotMatch(drug, /doseLines|\.split\(/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{22\}`; re-aimed so it still guards after the sweep: the line must not come back as a size or as a role.
  assert.doesNotMatch(drug, /<Txt bold (?:role="\w+"|size=\{22\})>/);
  assert.doesNotMatch(drug, /<Txt bold>\{v1\.dose\}<\/Txt>/);
  const line = flat("features", "DoseLine.tsx");
  assert.match(line, /const hero = useRoleStyle\("numeralLarge"\); const heroProps = useRoleProps\("numeralLarge"\);/);
  assert.match(line, /style=\{\{ \.\.\.hero, fontWeight: "700", color: t\.text \}\}/);
  assert.match(line, /useRoleStyle\("numeral"\)/);
  assert.equal(line.match(/\{unbreakable\(p\.text\)\}/g)?.length, 2);
  // C1.3 (T-C1.3), table procedure: was /<Text style=\{\{ \.\.\.textRoles\.body, color: t\.text \}\}>/. The line also
  // reads back its own width at accessibility sizes (useMeasuredRoom), so a dose leaves its unit only when the two are
  // too long for the line's real column.
  assert.match(line, /<Text onLayout=\{onLayout\} style=\{\{ \.\.\.textRoles\.body, color: t\.text \}\}>/);
});

test("U1.6b rule 3: at every text size the dose hero renders at least as large as the numerals and text beside it", () => {
  // The roles DoseLine gives the hero, the later numerals and the running text, read from the component.
  const line = flat("features", "DoseLine.tsx");
  const roleOf = (name: string) => line.match(new RegExp(`const ${name} = useRoleStyle\\("(\\w+)"\\)`))?.[1] as TextRole;
  const hero = roleOf("hero");
  const numeral = roleOf("numeral");
  assert.ok(hero in textRoles && numeral in textRoles, `${hero} / ${numeral}`);
  // C1.3 (T-C1.3), table procedure: was /<Text style=\{\{ \.\.\.textRoles\.body, color: t\.text \}\}>/. The line also
  // reads back its own width at accessibility sizes (useMeasuredRoom), so a dose leaves its unit only when the two are
  // too long for the line's real column.
  assert.match(line, /<Text onLayout=\{onLayout\} style=\{\{ \.\.\.textRoles\.body, color: t\.text \}\}>/);
  // Rendered size on iOS: the role's size at that scale times min(scale, cap); no cap means no limit.
  const px = (role: TextRole, scale: number) =>
    roleStyle(role, scale).fontSize * Math.min(scale, roleCap(role, scale) ?? Infinity);
  // The default size, XXXL and the accessibility sizes AX1, AX2, AX3 and AX5 (RCTAccessibilityManager.mm).
  for (const scale of [1, 1.353, AX1, 2.143, 2.643, 3.571]) {
    const body = textRoles.body.fontSize * scale; // the running text has no role cap
    assert.ok(px(hero, scale) >= px(numeral, scale), `hero ${px(hero, scale)} px >= numeral ${px(numeral, scale)} px at ${scale}`);
    assert.ok(px(hero, scale) >= body, `hero ${px(hero, scale)} px >= running text ${body} px at ${scale}`);
  }
  // No new rendered size: the hero is the 22 pt the propofol amount line had before (Txt bold size={22}), never smaller
  // than that line at any text size.
  assert.equal(textRoles[hero].fontSize, typeScale.title2.size);
  assert.equal(px(hero, 3.571), typeScale.title2.size * 3.571);
});

test("U1.6b rule 4 (D-60): no category or drug section is purple; calculator results take the neutral numeral colour", () => {
  for (const c of ["Induction / sedation", "Neuromuscular blocker", "Sedation", "Body weight", "Dilution"])
    assert.notEqual(categoryTone(c), "purple", c);
  assert.equal(categoryTone("Induction / sedation"), "slate");
  assert.doesNotMatch(read("features", "DrugDetail.tsx"), /tone: "purple"/);
  const calc = read("app", "appstore", "calculators.tsx");
  assert.doesNotMatch(calc, /<ResultRow [^>]*color=/);
  assert.match(calc, /<Text style=\{\[styles\.resultValue, small && \{ \.\.\.textRoles\.body \}\]\}>\{value\}<\/Text>/);
  assert.match(calc, /resultValue: \{ \.\.\.textRoles\.numeralLarge, color: Colors\.textPrimary \}/);
});

test("U1.6b rule 6: Log's Cases and Progress are one segmented control, not two buttons", () => {
  const log = source("log").replace(/\s+/g, " ");
  assert.match(
    log,
    /<Segmented label="Show" options=\{\["cases", "progress"\] as const\} value=\{segment\} onChange=\{setSegment\} display=\{\(k\) => \(k === "cases" \? "Cases" : "Progress"\)\} \/>/,
  );
  assert.doesNotMatch(log, /title=\{k === "cases" \? "Cases" : "Progress"\}/);
});

test("U1.6b rule 2: the last case and its copies are rows of one surface; a panel is a fill without a border", () => {
  const quick = source("quicklog").replace(/\s+/g, " ");
  // C2.R (S-863 item 10), table procedure: was `<Row title={ tally > 1`; the same choice of words is named first, so the
  // row can break it between facts and still be spoken as one line.
  assert.match(quick, /const lastTitle = last \? named\(tally > 1 \? `Log \$\{tally\} like last case` : "Same as last case", last\) : "";/);
  assert.match(quick, /<RowGroup> <Row title=\{factLines\(lastTitle\)\} label=\{lastTitle\}/);
  // Touch (round 2): the copy count is a value cell, a trailing value and a chevron that opens the choice in place.
  assert.match(
    quick,
    /<Row title="Copies of the last case" value=\{`× \$\{tally\}`\} expanded=\{copiesOpen\} label=\{`Copies of the last case: \$\{tally\}`\}/,
  );
  assert.match(quick, /onPress=\{\(\) => setCopiesOpen\(\(open\) => !open\)\}/);
  assert.match(quick, /Array\.from\(\{ length: TALLY_CAP \}, \(_, i\) => i \+ 1\)\.map\(\(n\) => \( <Button key=\{n\} title=\{`\$\{n\}`\}/);
  assert.doesNotMatch(quick, /chevron=\{false\}/);
  assert.doesNotMatch(quick, /title=\{`× \$\{tally\}`\}/);
  const row = flat("components", "ui", "Row.tsx");
  assert.match(row, /expanded === undefined \? "chevron-right" : expanded \? "chevron-up" : "chevron-down"/);
  assert.match(row, /<PressableScale accessibilityRole="button"/);
  const panel = flat("components", "ui", "clinical.tsx");
  const box = panel.slice(panel.indexOf("// U1.6b (rule 2, 04 §2.5)"));
  assert.match(box, /^\/\/ U1\.6b[^<]*<View style=\{\{ borderRadius: 22, borderCurve: "continuous", backgroundColor: t\.surface, overflow: "hidden", borderWidth: t\.containerEdge, borderColor: t\.line, \}\} >/);
});

test("U1.6b rule 8: a day is written as Today writes it, on Plan and on the case date banner", () => {
  assert.equal(dayTitle("2026-12-19"), "Sat 19 Dec");
  assert.equal(dayTitle("2026-12-18"), "Fri 18 Dec");
  assert.equal(dayTitle("2027-01-04", true), "Mon 4 Jan 2027");
  assert.equal(dayTitle("not a day"), "not a day");
  for (const file of [
    // U4.1 (S-085): Plan's case cards take their day from features/plan/planModel.ts (was the Plan screen's own card).
    ["features", "plan", "planModel.ts"],
    ["components", "ui", "CaseDateBanner.tsx"],
  ]) {
    const src = read(...file);
    assert.match(src, /dayTitle\(/, file.join("/"));
    assert.doesNotMatch(src, /toLocaleDateString/, file.join("/"));
  }
});

// U3.5 (S-007): the list is named Logged, the third of the Log tab's lists (To finish, Ready to file, Logged).
test("U1.6c rule 2: Logged on Log is one kit row with a chevron, not a filled and bordered +/− accordion", () => {
  const list = flat("features", "CaseList.tsx");
  assert.doesNotMatch(list, /<Accordion title=\{`(Your cases|Logged)/);
  assert.match(
    list,
    // S-176: the count waits for the case log and leaves the sample out (was `Logged (${cases.data.length})`).
    /<RowGroup> <Row title=\{cases\.loaded && !cases\.error \? `Logged \(\$\{withoutSamples\(cases\.data\)\.length\}\)` : "Logged"\} detail=\{short \|\| undefined\} expanded=\{open\} hint=\{[^}]*\} onPress=\{\(\) => setOpen\(\(o\) => !o\)\} \/> <\/RowGroup>/,
  );
  assert.match(list, /\{open \? \( <Appear> <Choice label="Show"/);
  // The scripts open the list by its button name, which is the row's visible text.
  for (const script of ["shift-audit.js", "swipe-check.js"]) {
    const src = fs.readFileSync(path.join(root, "..", "scripts", script), "utf8");
    assert.match(src, /getByRole\("button", \{ name: \/Logged \\\(\/ \}\)/, script);
    assert.doesNotMatch(src, /\+ (Your cases|Logged)/, script);
  }
});

test("S-503: a unit's slash is held on the phone, a marked break stays, and the words are unchanged", () => {
  assert.equal(wholeUnit("\u00A0mg/kg"), "\u00A0mg/\u2060kg");
  assert.equal(wholeUnit("\u200Bmcg/\u200Bkg/\u200Bmin"), "\u200Bmcg/\u200Bkg/\u200Bmin");
  assert.equal(wholeUnit("mcg/kg/min IV").replace(/\u2060/g, ""), "mcg/kg/min IV");
  // Too wide for the column: the unit goes to the next line whole. With no space to break at, it keeps its slashes.
  const room = { line: 180, numberSize: 17, scale: 1.353 };
  assert.equal(wholeUnit("\u00A0mcg/kg/min", "50\u2060–\u2060100", room), " mcg/\u2060kg/\u2060min");
  assert.equal(wholeUnit("\u00A0mcg/kg/min", "50\u2060–\u2060100", { ...room, line: 300 }), "\u00A0mcg/\u2060kg/\u2060min");
  assert.equal(wholeUnit("mcg/kg/min IV", "50\u2060–\u2060100", room), "mcg/kg/min IV");
  // Every "per" belongs to the unit: "18 units/kg/hr" was held at its first slash only.
  assert.ok(keepTogether(highlightParts("18 units/kg/hr")).some((p) => p.strong && p.unit === "\u00A0units/kg/hr"));
  assert.ok(doseLineRuns("18 units/kg/hr").some((x) => x.kind === "unit" && x.text === "\u00A0units/kg/hr"));
});

test("S-649: what a fold opens is spaced as the page around it is, in both kinds of fold", () => {
  const src = flat("components", "ui", "Appear.tsx");
  assert.match(src, /<Animated\.View style=\{\{ opacity, gap \}\}>/);
  assert.equal(src.match(/\{open && <Appear gap=\{space\.md\}>\{children\}<\/Appear>\}/g)?.length, 2);
});
