/**
 * C1.3 (T-C1.3, craft program §3.2 "Weights"): the app draws three weights. 400 is running text, 600 is every emphasis
 * (`<Txt bold>`, a label, a card title, a chosen segment) and 700 is the screen title and a hero numeral only.
 *
 *   (a) a fontWeight outside 400, 600 and 700 in app, components, features and constants: 0;
 *   (b) 700 only at the sites listed here, each with its reason;
 *   (c) the kit's `bold` is 600; on a crisis screen it stays the 700 it was (constants/theme.ts boldWeight).
 *
 * The walk is the unit's count rule: every `fontWeight` written in the four folders, ternaries included, in each of
 * the four ways a weight can be written: `fontWeight: x`, a quoted key (`"fontWeight": x`, S-858: `["fontWeight"]: x`
 * too), a JSX prop (`<SvgText fontWeight="500">`) and a shorthand property (`{ fontWeight }`, whose value the walk cannot
 * read, so it is always off the set; S-858: also as the last property of an object over several lines with no comma
 * after it). S-858: the name as a string that is no key where it stands (`const key = "fontWeight"`) is off the set too:
 * the weight it writes is somewhere the walk cannot follow. S-868: a weight assigned to a style (`style.fontWeight = "500"`)
 * is read, and a name joined from two strings on a line (`"font" + "Weight"`) is read as the one it makes. Source text only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileText, ROOT } from "./helpers/source";
import { boldWeight, textRoles } from "../constants/theme";
import { isCrisisScreen } from "../content/routes";

const FOLDERS = ["app", "components", "features", "constants"];
const SOURCE = /\.tsx?$/;
function under(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? under(`${dir}/${e.name}`) : SOURCE.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
}
const FILES = () => FOLDERS.flatMap(under);
const ALLOWED_WEIGHTS = ["400", "600", "700"];
/** A weight that is read from a role rather than written: its value is one of the role weights, checked below. */
const BY_REFERENCE = /^textRoles\.\w+\.fontWeight$/;
/** The kit's bold, read from boldWeight in components/ui/Txt.tsx and nowhere else: `heavy`, and `weight` (heavy or 400). */
const KIT_BOLD = { file: "components/ui/Txt.tsx", values: ["heavy", "weight"] };

type Site = { file: string; line: number; value: string; weights: string[] };
/** A shorthand property (`{ fontWeight }`, `fontWeight,`): the weight is a variable of that name, which the walk cannot read. */
const SHORTHAND = "(shorthand)";
/**
 * The ways a weight is written, each with its value in group 1 (none for a shorthand): a property (`fontWeight: x`,
 * with or without a space before the colon), a quoted key (`"fontWeight": x`), a JSX prop (`fontWeight="500"`,
 * `fontWeight={x}`) and a shorthand property. A read (`textRoles.numeral.fontWeight`, `style.fontWeight`) is no site.
 * S-858: a quoted key may stand in brackets (a computed key), a shorthand may end its line, and the bare name as a string
 * is a site with no value to read. S-868: an assignment is a write (one `=`, or `??=` and its like, never `==` or `===`).
 */
const WRITTEN = [
  /(?<![.\w'"])fontWeight\s*:\s*([^,}\n]*)/g,
  /['"`]fontWeight['"`]\s*\]?\s*:\s*([^,}\n]*)/g,
  /['"`]fontWeight['"`](?!\s*\]?\s*:)/g,
  /(?<![.\w'"])fontWeight\s*=\s*\{?\s*([^}\n>]*?)\s*\}?(?=[\s/>]|$)/g,
  /(?<![.\w'"`])fontWeight(?=\s*(?:[,}]|\/\/|\/\*|$))/g,
  /\.fontWeight\s*(?:\?\?|\|\||&&)?=(?![=>])\s*([^;,}\n]*)/g,
];
/** Strings added together on one line, as the one string they make: `"font" + "Weight"` is `"fontWeight"`. */
const joined = (text: string) => text.replace(/['"`]\s*\+\s*['"`]/g, "");
/** Every `fontWeight` written in the files: its written value and the quoted weights in it (two for a ternary). */
function weightSites(files: string[], read: (f: string) => string = fileText): Site[] {
  const out: Site[] = [];
  for (const file of files)
    read(file)
      .split("\n")
      .forEach((text, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(text)) return;
        for (const written of WRITTEN)
          for (const m of joined(text).matchAll(written)) {
            const value = m[1] === undefined ? SHORTHAND : m[1].trim();
            out.push({ file, line: i + 1, value, weights: [...value.matchAll(/['"]([0-9a-z]+)['"]/g)].map((w) => w[1]) });
          }
      });
  return out;
}
/** A site is in the set when every weight it can draw is 400, 600 or 700 and nothing else is written there. */
function offSet(site: Site): boolean {
  if (BY_REFERENCE.test(site.value)) return false;
  if (site.file === KIT_BOLD.file && KIT_BOLD.values.includes(site.value)) return false;
  if (site.weights.length === 0) return true; // a number, a variable or an expression the walk cannot read
  if (site.weights.some((w) => !ALLOWED_WEIGHTS.includes(w))) return true;
  // Only quoted weights, alone or as the two arms of one ternary, optionally `as const`.
  return !/^(\w[\w.]* \? )?["'](400|600|700)["']( : ["'](400|600|700)["'])?( as const)?$/.test(site.value);
}

/** Where 700 may be written: file, how many times, and why. Anything else that needs emphasis is 600. */
const HEAVY: Record<string, { count: number; why: string }> = {
  "constants/theme.ts": { count: 2, why: "the screenTitle and numeralHero roles (craft program §3.2: 700 for the screen title and hero numerals)" },
  "features/DoseLine.tsx": { count: 1, why: "a drug page's hero dose number (pinned: tests/design-review-fixes.test.ts)" },
  "features/ToolPanel.tsx": { count: 1, why: "a calculator's result, the hero numeral of a tool (pinned: tests/tool-live.test.ts)" },
  "components/ui/Result.tsx": { count: 1, why: "the kit Result's value, a hero numeral" },
  "components/ui/AdaptiveSlider.tsx": { count: 1, why: "the slider's current value, the hero numeral of its control" },
  "app/(tabs)/or/crisis/[protocolId].tsx": {
    count: 2,
    why: "the two crisis step headers: no file under the crisis routes is edited in this unit, and a crisis screen keeps its 700 (pinned: tests/or-crisis-steps.test.ts)",
  },
};

test("C1.3: a fontWeight outside 400, 600 and 700 in app, components, features and constants: 0", () => {
  const files = FILES();
  assert.ok(files.length > 250, `files read: ${files.length}`);
  const sites = weightSites(files);
  assert.ok(sites.length >= 60, `weights read: ${sites.length}`);
  assert.deepEqual(sites.filter(offSet).map((s) => `${s.file}:${s.line}: ${s.value}`), []);
  // The count rule's tally: nothing but the three weights is written anywhere.
  assert.deepEqual([...new Set(sites.flatMap((s) => s.weights))].sort(), ALLOWED_WEIGHTS);
  // None of the other three ways of writing a weight is used in the tree today: every site is a plain `fontWeight: x`.
  // (One that appears is read by the walk above and must be in the set; this line only keeps the record true.)
  const plain = (s: Site) => new RegExp(`(?<![.\\w'"])fontWeight: ?`).test(fileText(s.file).split("\n")[s.line - 1]);
  assert.deepEqual(sites.filter((s) => s.value === SHORTHAND || !plain(s)).map((s) => `${s.file}:${s.line}: ${s.value}`), []);
  // A weight taken from a role is one of the role weights, and every role weight is in the set.
  for (const [role, style] of Object.entries(textRoles)) assert.ok(ALLOWED_WEIGHTS.includes(style.fontWeight), role);
});

test("C1.3: 700 is written only at the listed sites, each with a reason", () => {
  const heavy = weightSites(FILES()).filter((s) => s.weights.includes("700"));
  const byFile: Record<string, number> = {};
  for (const s of heavy) byFile[s.file] = (byFile[s.file] ?? 0) + 1;
  assert.deepEqual(
    Object.entries(byFile).sort(([a], [b]) => a.localeCompare(b)),
    Object.entries(HEAVY).map(([f, v]): [string, number] => [f, v.count]).sort(([a], [b]) => a.localeCompare(b)),
  );
  for (const [file, { why }] of Object.entries(HEAVY)) assert.ok(why.length > 20, file);
  // No 700 hides in a ternary: every listed site writes the weight alone.
  assert.deepEqual(heavy.filter((s) => s.value !== '"700"').map((s) => `${s.file}:${s.line}`), []);
  // The two roles that carry it, and no other role.
  assert.deepEqual(Object.entries(textRoles).filter(([, v]) => v.fontWeight === "700").map(([k]) => k), ["screenTitle", "numeralHero"]);
  // The v1.0.0 screens write no 700 of their own (they take the kit's weights).
  assert.deepEqual(heavy.filter((s) => s.file.startsWith("app/appstore/")), []);
});

test("C1.3: the kit's bold is 600, on a role and on a plain Txt, and stays 700 on a crisis screen; a chosen segment and a chosen answer are 600", () => {
  const txt = fileText("components/ui/Txt.tsx");
  // The weight is read from the screen's own route: 600, and the 700 it was on a crisis screen of either stack.
  assert.equal(boldWeight(false), "600");
  assert.equal(boldWeight(true), "700");
  for (const name of ["crisis/[protocolId]", "crisis/index"]) assert.equal(isCrisisScreen(name), true, name);
  for (const name of [undefined, "index", "tools", "block-checklist", "[id]", "(tabs)", "anticoagulation", "crisis"]) assert.equal(isCrisisScreen(name), false, String(name));
  assert.ok(txt.includes("return boldWeight(isCrisisScreen(useContext(NavigationRouteContext)?.name));"));
  // The two stacks name their crisis screens alike: the v1.0.0 stack by name, the OR tab's by its files.
  const v1 = fileText("app/appstore/_layout.tsx");
  assert.ok(v1.includes('name="crisis/index"') && v1.includes('name="crisis/[protocolId]"'));
  assert.deepEqual(under("app/(tabs)/or/crisis").sort(), ["app/(tabs)/or/crisis/[protocolId].tsx", "app/(tabs)/or/crisis/index.tsx"]);
  // Both of the kit's bold sites take it, and the kit writes no weight of its own for bold.
  assert.equal(txt.split("const heavy = useBoldWeight();").length - 1, 2);
  // C1.4 (T-C1.4), table procedure: the role's Text ended `... ? face : null]} {...viewer}>`. It now also takes the line
  // cut and the line's own cap, after the role's props; the bold weight in its style is as it was. A role's line with a
  // number and its unit (PairTxt) takes the same weight.
  assert.ok(txt.includes('bold ? { fontWeight: heavy } : null, role.startsWith("numeral") ? face : null]} {...viewer} numberOfLines={numberOfLines} {...own} {...ownViewer}>'));
  assert.ok(txt.includes("style={{ ...style, color, ...(bold ? { fontWeight: heavy } : null), ...(numeral ? face : null) }}"));
  assert.ok(txt.includes("weight={bold ? heavy : textRoles[role].fontWeight}"));
  assert.ok(txt.includes('const weight = bold ? heavy : "400";'));
  assert.ok(txt.includes("fontSize: size, lineHeight: lineFor(size), fontWeight: weight };"));
  // 700 is named once in the kit's text file, as the hook's type; the value lives in boldWeight alone.
  assert.equal(txt.split('"700"').length - 1, 1);
  assert.doesNotMatch(txt, /"500"/);
  assert.ok(fileText("constants/theme.ts").includes('export const boldWeight = (crisisScreen: boolean): "600" | "700" => (crisisScreen ? "700" : "600");'));
  // Nothing else in the four folders reads boldWeight or the hook: every other emphasis is a written 600.
  const readers = FILES().filter((f) => /\bboldWeight\b|\buseBoldWeight\b/.test(fileText(f)));
  assert.deepEqual(readers.sort(), ["components/ui/Txt.tsx", "constants/theme.ts"]);
  assert.ok(fileText("components/ui/Segmented.tsx").includes('fontWeight: on ? "600" : "400",'));
  assert.ok(fileText("components/flow/QuestionCard.tsx").includes('fontWeight: on ? "600" : "400",'));
});

test("C1.3: the walk finds an off-set weight however it is written", () => {
  const made: Record<string, string> = {
    "medium.tsx": 'style={{ fontWeight: "500" }}',
    "number.tsx": "style={{ fontWeight: 700 }}",
    "word.tsx": 'style={{ fontWeight: "bold" }}',
    "ternary.tsx": 'fontWeight: on ? "800" : "400",',
    "variable.tsx": "fontWeight: weight,",
    "shorthand.tsx": "const fontWeight = heavy;\nstyle={{ fontSize: 13, fontWeight }}",
    "shorthand-first.tsx": "style={{ fontWeight, fontSize: 13 }}",
    "quoted.tsx": 'style={{ "fontWeight": "800" }}',
    "quoted-single.tsx": "style={{ 'fontWeight': '500' }}",
    "prop.tsx": '<SvgText x={4} fontWeight="500" fill={ink}>',
    "prop-braces.tsx": '<SvgText fontWeight={"800"}>',
    "prop-variable.tsx": "<SvgText fontWeight={weight} />",
    "spaced.tsx": 'fontWeight : "500",',
    // S-858 (2): a computed key, a shorthand last in its object with no comma, and the name kept in a constant.
    "computed.tsx": 'style={{ ["fontWeight"]: "500" }}',
    "computed-template.tsx": "style={{ [`fontWeight`]: 900 }}",
    "shorthand-last.tsx": "const style = {\n  fontSize: 13,\n  fontWeight\n};",
    "shorthand-noted.tsx": "const style = {\n  fontWeight // heavy\n};",
    "key.tsx": 'const key = "fontWeight";\nconst style = { [key]: "500" };',
    // S-868 (2): a weight assigned to a style, and a name joined from two strings.
    "assigned.tsx": 'style.fontWeight = "500";',
    "assigned-default.tsx": 'style.fontWeight ??= "800";',
    "assigned-variable.tsx": "style.fontWeight = heavy;",
    "joined.tsx": 'style={{ ["font" + "Weight"]: "500" }}',
    "joined-key.tsx": "const key = 'fontW' + 'eight';\nstyle[key] = '500';",
    "fine.tsx": 'fontWeight: on ? "600" : "400",\nfontWeight: "700",\nfontWeight: "600" as const };\nfontWeight: textRoles.numeral.fontWeight,\n// fontWeight: "500" was here',
    // The same three ways with a weight of the set are sites and are in it; a read of a weight is no site.
    "fine-ways.tsx": '<SvgText fontWeight="600">\n<SvgText fontWeight={"700"} />\nstyle={{ "fontWeight": "400" }}\nconst w = style.fontWeight;\nconst { fontSize } = textRoles.numeral;\nstyle={{ ["fontWeight"]: "600" }}',
    // S-868 (2): a comparison is a read; an assignment and a joined key with a weight of the set are in it.
    "fine-assigned.tsx": 'if (style.fontWeight === "500" || style.fontWeight == "800") return;\nconst light = style.fontWeight !== "500";\nstyle.fontWeight = on ? "600" : "400";\nstyle={{ ["font" + "Weight"]: "600" }}',
  };
  const sites = weightSites(Object.keys(made), (f) => made[f]);
  assert.deepEqual(
    [...new Set(sites.filter(offSet).map((s) => s.file))],
    ["medium.tsx", "number.tsx", "word.tsx", "ternary.tsx", "variable.tsx", "shorthand.tsx", "shorthand-first.tsx", "quoted.tsx", "quoted-single.tsx", "prop.tsx", "prop-braces.tsx", "prop-variable.tsx", "spaced.tsx", "computed.tsx", "computed-template.tsx", "shorthand-last.tsx", "shorthand-noted.tsx", "key.tsx", "assigned.tsx", "assigned-default.tsx", "assigned-variable.tsx", "joined.tsx", "joined-key.tsx"],
  );
  // Each made-up line is read once, with the value it writes (a shorthand has none to read).
  const read = (file: string) => sites.filter((s) => s.file === file).map((s) => s.value);
  // A variable of that name is read where it is declared too, and is off the set there as well.
  assert.deepEqual(read("shorthand.tsx"), ["heavy;", SHORTHAND]);
  assert.deepEqual(read("shorthand-first.tsx"), [SHORTHAND]);
  assert.deepEqual(read("quoted.tsx"), ['"800"']);
  assert.deepEqual(read("quoted-single.tsx"), ["'500'"]);
  assert.deepEqual(read("prop.tsx"), ['"500"']);
  assert.deepEqual(read("prop-braces.tsx"), ['"800"']);
  assert.deepEqual(read("prop-variable.tsx"), ["weight"]);
  assert.deepEqual(read("spaced.tsx"), ['"500"']);
  assert.deepEqual(read("computed.tsx"), ['"500"']);
  assert.deepEqual(read("computed-template.tsx"), ["900"]);
  for (const file of ["shorthand-last.tsx", "shorthand-noted.tsx", "key.tsx"]) assert.deepEqual(read(file), [SHORTHAND], file);
  assert.equal(sites.filter((s) => s.file === "fine.tsx").length, 4);
  assert.deepEqual(read("fine-ways.tsx"), ['"600"', '"700"', '"400"', '"600"']);
  assert.deepEqual(sites.filter((s) => s.file === "fine-ways.tsx").filter(offSet), []);
  assert.deepEqual(read("assigned.tsx"), ['"500"']);
  assert.deepEqual(read("assigned-default.tsx"), ['"800"']);
  assert.deepEqual(read("assigned-variable.tsx"), ["heavy"]);
  assert.deepEqual(read("joined.tsx"), ['"500"']);
  assert.deepEqual(read("joined-key.tsx"), [SHORTHAND]);
  assert.deepEqual(read("fine-assigned.tsx"), ['on ? "600" : "400"', '"600"']);
  assert.deepEqual(sites.filter((s) => s.file === "fine-assigned.tsx").filter(offSet), []);
  // The one off-set weight this unit removed (the Suggested mark, features/log/IncludeValues.tsx) is found as it was.
  const was = weightSites(["was.tsx"], () => 'lineHeight: typeScale.footnote.line, fontWeight: "500" }}>');
  assert.equal(was.filter(offSet).length, 1);
});
