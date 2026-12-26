/**
 * S-335: a comparison sign never ends a drawn line apart from its number. S-340: at the largest text sizes a ratio
 * ("1:200,000") or a range ("10–40") is held whole when it fits its line and opens only after its colon or dash when it
 * does not. Checked over every string in content/; the drawing itself is measured by scripts/surface-budget.js --ax5.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { doseLineRuns, hasPair, highlightParts, keepSigns, keepTogether, openDoses, spokenIfOpened, type DoseRoom } from "../utils/highlight";

/** Every string the content modules export, however deep. */
async function contentStrings(): Promise<string[]> {
  const texts = new Set<string>();
  const seen = new Set<unknown>();
  const walk = (v: unknown): void => {
    if (typeof v === "string") texts.add(v);
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    for (const x of v instanceof Map || v instanceof Set ? v : Object.values(v)) walk(x);
  };
  const root = join(__dirname, "..", "content");
  for (const file of readdirSync(root, { recursive: true, encoding: "utf8" }))
    if (/\.tsx?$/.test(file)) walk({ ...(await import(join(root, file))) });
  return [...texts];
}

// useDoseRoom's line: the window less 140.
const room = (width: number, scale = 3.571): DoseRoom => ({ line: width - 140, numberSize: 16, unitSize: 16, scale });
const joined = (parts: { text: string }[]) => parts.map((p) => p.text).join("");
const asBody = (text: string, r?: DoseRoom) => joined(keepTogether(highlightParts(text), r));
const plain = (drawn: string) => drawn.replace(/[\u200B\u2060]/g, "").replace(/\u00A0/g, " ");
/** A drawn text with its marks shown: "|" where it may open, "_" for a no-break space, "=" for a word joiner. */
const marks = (drawn: string) => drawn.replace(/\u200B/g, "|").replace(/\u2060/g, "=").replace(/\u00A0/g, "_");

test("S-335, S-340: over all content no line can end in a comparison sign or open inside a number, and every word is unchanged", async () => {
  const texts = (await contentStrings()).filter((t) => /\d/.test(t));
  assert.ok(texts.length > 5000, `${texts.length} strings with a number`);
  let signs = 0, held = 0, opened = 0;
  for (const text of texts) {
    if (/[≤≥<>~±≈] \d/.test(text)) signs++;
    const big = [320, 375, 440].map((w) => room(w));
    const drawn = [keepSigns(text), openDoses(text, room(375, 1)), ...[undefined, ...big].flatMap((r) => [asBody(text, r), joined(doseLineRuns(text, r))])];
    for (const d of drawn) {
      assert.doesNotMatch(d, /[≤≥<>~±≈][ \u200B][\u200B]?[−-]?\d/, text);
      assert.doesNotMatch(d, /\d[.,]?\u200B[.,]?\d/, text);
      assert.equal(plain(d), text.replace(/\u00A0/g, " "));
    }
    for (const r of big) {
      const d = asBody(text, r);
      // Every dash and colon between two numbers is held, whether or not a mark after it lets a long one open. One line
      // ("50:50 N₂O/O₂") has "50 N" marked as a dose, so its colon is outside the running text; a colon holds by itself.
      assert.doesNotMatch(d.replace("50:50\u00A0", ""), /\d[:–-]\u200B?\d/, text);
      if (/\d\u2060:/.test(d)) held++;
      if (/\u2060:\u2060\u200B/.test(d)) opened++;
    }
    // At the standard sizes only the sign's space changes in the running text.
    for (const p of keepTogether(highlightParts(text))) if (!p.strong) assert.doesNotMatch(p.text.replace(/([≤≥<>~±≈])\u00A0/g, "$1 "), /[\u200B\u2060]/, text);
  }
  assert.ok(signs > 100 && held > 100 && opened > 50, `${signs} signs, ${held} ratios held, ${opened} opened`);
});

test("S-335: a sign holds to a number without a unit, in a dose line, a body line and plain text", () => {
  assert.equal(marks(asBody("deep block (post-tetanic count ≥ 1): 4 mg/kg")), "deep block (post-tetanic count ≥_1): 4_mg/kg");
  assert.equal(marks(joined(doseLineRuns("4 mg/kg (post-tetanic count ≥ 1)"))), "4_mg/kg (post-tetanic count ≥_1)");
  assert.equal(marks(keepSigns("INR ≤ 1.5, base excess < −5")), "INR ≤_1.5, base excess <_−5");
  // "±" between two words is no comparison.
  assert.equal(keepSigns("GETA ± arterial line"), "GETA ± arterial line");
  assert.match(readFileSync(join(__dirname, "../components/ui/Txt.tsx"), "utf8"), /const children = typeof given === "string" \? keepSigns\(given\) : given;/);
});

test("S-335: every App Store v1 screen draws its text with the signs held", () => {
  const root = join(__dirname, "../app/appstore");
  const screens = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
  let drawn = 0;
  for (const f of screens) {
    const src = readFileSync(join(root, f), "utf8");
    if (!/<Text\b/.test(src)) continue;
    drawn++;
    assert.match(src, /\bV1Text as Text\b[^\n]*V1Frame/, f);
    assert.doesNotMatch(src, /import \{[^}]*\bText\b(?!:)[^}]*\} from ["']react-native["']/, f);
  }
  assert.equal(drawn, 6);
  assert.match(readFileSync(join(__dirname, "../features/V1Frame.tsx"), "utf8"), /typeof c === "string" \? keepSigns\(c\) : c/);
  // "Maximum: ... < " / "50 kg" was the fault at the default size.
  assert.equal(marks(keepSigns("120 mg/day (60 mg/day if ≥ 65 y, < 50 kg)")), "120 mg/day (60 mg/day if ≥_65 y, <_50 kg)");
  assert.equal(marks(keepSigns("1 g ≈ 4 mmol")), "1 g ≈_4 mmol");
});

test("S-340: a ratio, a range and a percentage are whole when they fit and open only after the colon or dash", () => {
  const at = (text: string, width: number) => marks(asBody(text, room(width)));
  assert.equal(at("epinephrine 1:200,000 or", 440), "epinephrine 1=:=200,000 or");
  assert.equal(at("epinephrine 1:200,000 or", 375), "epinephrine 1=:=|200,000 or");
  assert.equal(at("aged 10–40, rule 4-2-1", 375), "aged 10=–=40, rule 4=-=2=-=1");
  // The bracket and the percent sign count in the width: "(10–40%)" read "(10–4" / "0%)" on an iPhone SE.
  assert.equal(at("fibrillation 10–40% later", 375), "fibrillation 10=–=40% later");
  assert.equal(at("fibrillation (10–40%), heart", 375), "fibrillation (10=–=|40%), heart");
  assert.equal(at("needle (25–27 G, 5/8 inch)", 320), "needle (25=–=|27_|G, 5/8_|inch)");
  assert.equal(at("injury 0.2–0.4/1000, bowel", 375), "injury 0.2=–=|0.4/1000, bowel");
  // No line breaks after a slash, so "5/" counts in the width: at 402 "8–1 inch" read "5/8–1 inc" / "h".
  assert.equal(at("needle (25–27 G, 5/8–1 inch, just above", 402), "needle (25=–=27_|G, 5/8=–=1_|inch, just above");
  // A unit that goes on after the token opens at the slash between them: it read "mL/kg/%TBS" / "A".
  assert.equal(at("LR 4 mL/kg/%TBSA over 24 h", 320), "LR 4_|mL/|kg/|%TBSA over 24_h");
  assert.equal(marks(joined(doseLineRuns("LR 4 mL/kg/%TBSA over", room(320)))), "LR 4_|mL/|kg/|%TBSA over");
  assert.equal(at("give 18 U/kg/h IV", 390), "give 18_|U/kg/h IV");
  // Two amounts written as one part at their slash, so each is judged alone and stays whole.
  assert.equal(at("add 1 g/250 mL", 375), "add 1_g/|250_mL");
  assert.equal(at("epinephrine (1 mg/3 L) in", 402), "epinephrine (1_mg/|3_L) in");
  // Below the accessibility sizes nothing but the sign changes.
  assert.equal(asBody("epinephrine 1:200,000, aged 10–40", room(320, 1.353)), "epinephrine 1:200,000, aged 10–40");
});

test("S-340: a plain line (Txt) with a ratio or a range is drawn for the text size too, as a source line's pages are", () => {
  const cite = "Reg Anesth Pain Med 2026;51:1233–1261)";
  assert.equal(marks(openDoses(cite, { ...room(320), numberSize: 12, unitSize: 12 })), "Reg Anesth Pain Med 2026;51=:=|1233=–=|1261)");
  assert.equal(openDoses(cite, room(320, 1.353)), cite);
  assert.deepEqual([cite, "epinephrine 1:200,000", "INR ≤ 1.5", "Supine"].map(hasPair), [true, true, false, false]);
  const txt = readFileSync(join(__dirname, "../components/ui/Txt.tsx"), "utf8");
  // C1.3 (T-C1.3), table procedure: was /if \(typeof given === "string" && hasPair\(given\)\)\s+return <PairTxt text=\{given\}/.
  // A line with a number and its unit ("Cefazolin 2 g IV") goes the same way, so at the largest sizes the two stay
  // together; on a crisis screen only the ratio or range does, as before.
  assert.match(txt, /if \(typeof given === "string" && \(hasPair\(given\) \|\| \(!crisis && hasDose\(given\)\)\)\)\s+return <PairTxt text=\{given\}/);
  assert.match(txt, /accessibilityLabel=\{Platform\.OS === "web" \? undefined : spokenIfOpened\(text, room\)\}\s+>\s+\{openDoses\(text, room\)\}/);
});

test("S-340: a line drawn differently at the largest text is spoken as written", () => {
  for (const text of ["epinephrine 1:200,000 or", "aged 10–40", "(10–40%)"]) assert.equal(spokenIfOpened(text, room(375)), text);
  assert.equal(spokenIfOpened("epinephrine 1:200,000", room(375, 1.353)), undefined);
  assert.equal(spokenIfOpened("post-tetanic count ≥ 1", room(375)), undefined, "drawn as at the standard sizes");
});

type Cut = { kind: string; text: string; width: number; column: number };
type Row = { fail: string[]; cut?: Cut[]; wide?: Cut[] };
const m = createRequire(__filename)("../../scripts/screen-measures.js") as {
  NUMBER_SIZES: Record<string, { w: number; h: number }>;
  NUMBER_SCREENS: string[];
  inDepthSeed: (seed: Record<string, string>) => Record<string, string>;
  numberRows: (read: unknown[]) => Row[];
  ax5Rows: (read: unknown[]) => Row[];
  ax5Table: (rows: Row[]) => string;
};

test("S-340: --ax5 fails a cut number and a parted sign anywhere on a page, a number wider than its line too", () => {
  assert.deepEqual(m.NUMBER_SIZES, { "320x568": { w: 320, h: 568 }, "375x667": { w: 375, h: 667 }, "402x874": { w: 402, h: 874 } });
  assert.ok(m.NUMBER_SCREENS.length >= 10 && m.NUMBER_SCREENS.every((r) => r.startsWith("/library/setup-")));
  const cut = { kind: "cut", text: "200,000", width: 219, column: 243, y: 4000 };
  const sign = { kind: "sign", text: "≥ 1", width: 72, column: 243, y: 4000 };
  const wide = { ...cut, column: 188 };
  const read = (cutNumbers: Cut[]) => ({ route: "/library/setup-cataract", size: "375x667", screen: { fold: 595, column: 335, controls: [], broken: [], cutNumbers } });
  for (const rows of [m.numberRows, m.ax5Rows]) {
    assert.deepEqual(rows([read([cut, sign])])[0].fail, ["numbers cut: 200,000, ≥ 1"]);
    assert.deepEqual(rows([read([])])[0].fail, []);
    const [row] = rows([read([wide])]);
    assert.deepEqual([row.fail, row.wide?.length], [["numbers cut, wider than their line: 200,000"], 1]);
  }
  // A unit broken on a setup page fails too: "5/8–1 inc" / "h" at 402 px passed while only numbers were read there.
  const inch = { word: "inch", width: 102, y: 4000, px: 57, in: "inch" };
  const clean = read([]);
  assert.deepEqual(m.numberRows([{ ...clean, screen: { ...clean.screen, broken: [inch, { ...inch, word: "just" }] } }])[0].fail, ["dose units broken: inch"]);
  assert.equal(m.numberRows([{ route: "/library/setup-cataract", size: "375x667", screen: null }])[0].fail.length, 1, "not measured is not passed");
  assert.match(m.ax5Table(m.numberRows([read([cut, wide])])), /Cut numbers: 2, of which 1 are wider than their line/);
  const seed = { "gas:preferences:v1": JSON.stringify({ version: 1, data: { mode: "quick", role: "resident" } }) };
  assert.deepEqual(JSON.parse(m.inDepthSeed(seed)["gas:preferences:v1"]).data, { mode: "learn", role: "resident" });
  assert.match(readFileSync(join(__dirname, "../../scripts/review-pack.js"), "utf8"), /m\.numberRows\(await readScreens\(browser, bigBase, m\.NUMBER_SIZES, m\.NUMBER_SCREENS, m\.inDepthSeed\(seed\)/);
});
