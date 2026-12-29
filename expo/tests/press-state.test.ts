/**
 * U1.7 (B-15): the kit's primitives. Every Pressable in components/ui and components/flow shows that it is pressed
 * (04 §2.7 press token), either as a PressableScale or through a `pressed` style; before this unit 16 of 22 did not.
 * Each primitive is on the catalogue, the glyph controls draw an Icon, and the SF Symbols behind Icon exist on the
 * app's oldest iOS while the web bundle never loads expo-symbols.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const tsx = (dir: string) =>
  readdirSync(join(root, dir))
    .filter((f) => /\.tsx$/.test(f))
    .map((f) => `${dir}/${f}`);
const KIT = [...tsx("components/ui"), ...tsx("components/flow")];

/** Opening tags of Pressable and Touchable* that carry no `pressed` press state, as "file:line". */
function bare(file: string): string[] {
  const s = read(file);
  const out: string[] = [];
  for (const x of s.matchAll(/<(Pressable|Touchable\w+)\b/g)) {
    // The tag runs to the first ">" outside braces that is not the ">" of an arrow.
    let i = x.index! + 1;
    let depth = 0;
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && !depth && s[i - 1] !== "=") break;
    }
    if (!/pressed/.test(s.slice(x.index, i))) out.push(`${file}:${s.slice(0, x.index).split("\n").length}`);
  }
  return out;
}

test("U1.7: every Pressable in components/ui and components/flow shows a press state", () => {
  // PressableScale draws the press state itself; its own inner pressable is the one exemption.
  const files = KIT.filter((f) => f !== "components/ui/PressableScale.tsx");
  assert.ok(files.length >= 30, `found the kit files (${files.length})`);
  // C3.2 (T-C3.2), table procedure (program §4.4): was 15 or more Pressables, each with a `pressed` style of its own. There is
  // one press: the kit's own files hold a bare Pressable only where a motion stands in for the engine's (Motion.tsx).
  const tags = files.flatMap((f) => [...read(f).matchAll(/<(Pressable|Touchable\w+)\b/g)].map(() => f));
  assert.deepEqual(tags, ["components/ui/Motion.tsx"]);
  assert.ok(files.flatMap((f) => [...read(f).matchAll(/<PressableScale\b/g)]).length >= 15, "the controls press through the kit's press");
  assert.deepEqual(files.filter((f) => f !== "components/ui/Motion.tsx").flatMap(bare), []);
  // PressableScale's press state: opacity to the 04 §2.7 token over pressMs on the enter curve, at once with Reduce Motion (the
  // engine's part: tests/motion-kit.test.ts), and every other prop (role, label, state, aria) handed to the one element.
  const scale = read("components/ui/PressableScale.tsx");
  assert.match(scale, /export const PRESSED_OPACITY = 0\.75;/);
  assert.match(scale, /by=\{down \? \{ ms: pressMs, curve: "enter" \} : \{ spring: "press" \}\}/);
  assert.match(scale, /const press: PressableProps = \{\s*\.\.\.rest,/);
  assert.match(scale, /<engine\.Mover\s+press=\{press\}/);
});

test("U1.6c: a disabled row is drawn dimmed: PressableScale owns the opacity, so the dim is applied there", () => {
  // The press's opacity is drawn over a caller's style, so an `opacity` there never shows; the disabled dim (0.5) is where the
  // press rests, and pressing scales it by PRESSED_OPACITY. C3.2 (T-C3.2), table procedure: was `rest.disabled ?
  // DISABLED_OPACITY : 1` and an interpolation; the same two ends, with the exceptions a caller may name.
  const scale = read("components/ui/PressableScale.tsx");
  assert.match(scale, /export const DISABLED_OPACITY = 0\.5;/);
  assert.match(scale, /const up = restOpacity \?\? \(\(busy \?\? rest\.disabled\) \? DISABLED_OPACITY : 1\);/);
  assert.match(scale, /draw=\{\{ opacity: \[up, up \* PRESSED_OPACITY\],/);
  // Row hands `disabled` to PressableScale and draws no opacity of its own (it would lose to the animated one).
  const row = read("components/ui/Row.tsx");
  assert.match(row, /<PressableScale[\s\S]*?\bdisabled=\{disabled\}[\s\S]*?>/);
  assert.doesNotMatch(row, /opacity/);
});

test("U1.7: each primitive is shown on the catalogue", () => {
  const page = read("app/catalogue.tsx");
  const primitives = ["Icon", "PressableScale", "Row", "RowGroup", "Chip", "Segmented", "Toast", "Skeleton", "EmptyState"];
  for (const name of primitives) assert.match(page, new RegExp(`<${name}[\\s>]`), `catalogue lacks ${name}`);
  const index = read("components/ui/index.tsx");
  for (const name of primitives) assert.match(index, new RegExp(`export \\{[^}]*\\b${name}\\b`), `index lacks ${name}`);
  // The states: a selected and an unselected chip, a static chip, a tappable and a plain row, Toast's two actions.
  for (const state of ["selected={", "<Chip label=", "onUndo=", "action={{", "chevron={false}", 'icon="', "<Segmented"])
    assert.ok(page.includes(state), `catalogue lacks ${state}`);
  // New kit files import from their siblings, never from "." (clinical.tsx imports from the index: a cycle).
  for (const f of ["Icon", "Symbol", "Symbol.ios", "PressableScale", "Row", "Chip", "Segmented", "Toast", "Skeleton", "EmptyState"])
    assert.doesNotMatch(read(`components/ui/${f}.tsx`), /from "\."|from "\.\/clinical"/, f);
});

// C1.2 (T-C1.2), table procedure: was `assert.deepEqual(left, ["components/ui/Appear.tsx"])` ("the Accordion sign stays
// for scripts/shift-audit.js"). The Accordion now draws its title and one chevron that turns, so no kit file holds a
// glyph sign; the scripts that open a fold match its title with an optional sign.
test("U1.7: glyph controls draw an Icon (check box and stepper); C1.2: the Accordion draws a chevron, so no kit file holds a glyph sign", () => {
  const glyph = /"(☑|☐)"|\$\{direction > 0 \? "\+" : "−"\}|\{open \? "−" : "\+"\}/;
  const left = KIT.filter((f) => glyph.test(read(f)));
  assert.deepEqual(left, []);
  const fold = read("components/ui/Appear.tsx");
  assert.match(fold, /<FoldChevron open=\{open\} color=\{t\.tones\[tone\]\.ink\} scale=\{fontScale\} \/>/);
  assert.match(fold, /const chevron = <Icon name="chevron-down" color=\{color\} scale=\{scale\} \/>;/);
  assert.match(read("components/ui/Check.tsx"), /<Icon name=\{checked \? "square-check" : "square"\}/);
  assert.match(read("components/ui/AdaptiveSlider.tsx"), /<Icon name=\{direction > 0 \? "plus" : "minus"\}/);
  assert.match(read("components/ui/AdaptiveSlider.tsx"), /\{step\}/, "the stepper keeps its step size");
});

test("U1.7: the check-box mark and the stepper sign grow with the text size, as the glyphs they replace did", () => {
  // Before U1.7 both were Text (fontSize 22 and 28) and so grew with Dynamic Type; a fixed Icon would stay small
  // beside the largest text. Every Icon in the two files passes the window's font scale, as Row and Chip do.
  for (const f of ["components/ui/Check.tsx", "components/ui/AdaptiveSlider.tsx"]) {
    const s = read(f);
    const icons = [...s.matchAll(/<Icon\b[\s\S]*?\/>/g)].map((m) => m[0]);
    assert.ok(icons.length >= 1, `${f}: found the Icon`);
    for (const tag of icons) assert.match(tag, /\bscale=\{fontScale\}/, `${f}: ${tag}`);
    assert.match(s, /const \{ fontScale \} = useWindowDimensions\(\);/, `${f}: reads the font scale`);
  }
});

test("U1.7: Icon is decorative, and only the iPhone file loads expo-symbols", () => {
  const icon = read("components/ui/Icon.tsx");
  assert.match(icon, /accessibilityElementsHidden\s+importantForAccessibility="no-hide-descendants"\s+aria-hidden/);
  // C2.1 (T-C2.1), table procedure: the stroke was 2 at every size and IconSize was 20 | 24 | 28. The stroke follows the weight,
  // and a chevron on the web keeps 2; 16 joins the sizes (tests/icon-family.test.ts draws each).
  assert.match(icon, /Platform\.OS === "ios" \? \(\s*<SystemSymbol/);
  assert.match(icon, /strokeWidth=\{chevron \? 2 : STROKE\[drawn\]\}/);
  assert.match(icon, /const STROKE: Record<IconWeight, number> = \{ regular: 1\.75, medium: 2, semibold: 2\.5 \};/);
  assert.match(icon, /export type IconSize = 16 \| 20 \| 24 \| 28;/);
  // A value import of expo-symbols on the web pulls symbols.json and the Material Symbols font into the bundle.
  const walk = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
    );
  const valueImports = ["app", "components", "features", "services"]
    .flatMap(walk)
    .filter((f) => /import\s+(?!type\b)[^;]*from\s+["']expo-symbols["']/.test(read(f)));
  assert.deepEqual(valueImports, ["components/ui/Symbol.ios.tsx"]);
  assert.doesNotMatch(read("components/ui/Symbol.tsx"), /from\s+["']expo-symbols/);
  // A build without the native module draws the Lucide fallback rather than an unknown native view.
  assert.match(read("components/ui/Symbol.ios.tsx"), /requireOptionalNativeModule\("SymbolModule"\) != null/);
});

test("U1.7: every SF Symbol in Icon's map exists on iOS 16.4 (SF Symbols 4.2 or earlier)", () => {
  const icon = read("components/ui/Icon.tsx");
  const names = [...icon.matchAll(/^\s+"?[\w-]+"?: \{ sf: "([^"]+)", lucide: \w+ \},$/gm)].map((m) => m[1]);
  assert.ok(names.length >= 40, `parsed the map (${names.length})`);
  // sf-symbols-typescript lists each SF Symbols release as its own union; the app's minimum is iOS 16.4.
  const pkg = require.resolve("sf-symbols-typescript/package.json", {
    paths: [dirname(require.resolve("expo-symbols/package.json", { paths: [root] }))],
  });
  const catalogue = readFileSync(join(dirname(pkg), "dist", "index.d.ts"), "utf8");
  const parts = catalogue.split(/export type SFSymbols(\d+)_(\d+) =/);
  const release = new Map<string, number>();
  for (let i = 1; i + 2 < parts.length; i += 3) {
    const version = Number(parts[i]) + Number(parts[i + 1]) / 10;
    for (const m of parts[i + 2].matchAll(/^\s+\| '([^']+)'$/gm)) if (!release.has(m[1])) release.set(m[1], version);
  }
  assert.ok(release.size > 5000, `read the SF Symbols catalogue (${release.size})`);
  const late = names.filter((n) => !(release.get(n)! <= 4.2));
  assert.deepEqual(late, [], "missing from the catalogue or newer than iOS 16.4");
  // C2.1: and every SF name the iPhone's own tab bar asks for.
  const tabs = [...read("components/shell/NativeShellTabs.ios.tsx").matchAll(/\bsf=(?:"[^"]+"|\{\{[^}]*\}\})/g)].flatMap((m) =>
    [...m[0].matchAll(/"([^"]+)"/g)].map((n) => n[1]),
  );
  // C2.5 (T-C2.5), table procedure: was 8, "the five tabs, three with a selected twin".
  assert.equal(tabs.length, 10, "the five tabs, each with a selected twin");
  for (let i = 0; i < tabs.length; i += 2) assert.equal(tabs[i + 1], `${tabs[i]}.fill`, "the same picture, filled");
  assert.deepEqual(tabs.filter((n) => !(release.get(n)! <= 4.2)), [], "a tab's symbol is missing or newer than iOS 16.4");
  assert.equal(new Set(names).size, names.length, "one SF Symbol per meaning");
});
