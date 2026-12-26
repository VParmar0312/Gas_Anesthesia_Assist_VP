/**
 * C2.2 (T-C2.2; S-855 items 1 and 3, S-860, S-862, S-866 items 7 and 18, S-853): one family of controls. The kit's own code
 * drawn without React Native (tests/helpers/nativeBinary.ts) in the six palettes, at the default and the largest text and in
 * glove mode. What only a laid-out page shows (a label's real lines) is counted by scripts/capsule-check.js.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TITLE_EM } from "../content/toolLive";
import { contrastRatio, increasedContrast, metrics, nestedRadius, orDim, palettes, radius, type Palette } from "../constants/theme";
import { nativeBinary, type Drawn, type El } from "./helpers/nativeBinary";

const SIX: [string, Palette][] = (
  [["light", palettes.light], ["dark", palettes.dark], ["orDim", orDim]] as [string, Palette][]
).flatMap(([name, p]) => [[name, p], [`increased ${name}`, increasedContrast(p)]] as [string, Palette][]);
const AX5 = 3.571;
const file = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const flat = (p: string) => file(p).replace(/\s+/g, " ");

type On = { os?: "ios" | "web"; palette?: Palette; scale?: number; glove?: boolean; docked?: number; sheet?: number; given?: Record<string, unknown> };
/** A kit part, drawn and drawn again after `act` (a layout, a focus), its state kept. */
function kit(on: On = {}) {
  const { os = "ios", palette = palettes.light, glove = false } = on;
  const given: Record<string, any> = {
    "services/data": { usePreference: (k: string) => (k === "glove" ? glove : "standard"), useStoreSelect: () => glove, preferencesStore: {} },
    "services/haptics": { feel: () => {} },
    "components/ui/icons": new Proxy({}, { get: (_, k) => (k === "__esModule" ? true : `Lucide.${String(k)}`) }),
    "components/ui/useReducedMotion": { useReducedMotion: () => true },
    "components/ui/useBoldText": { useBoldText: () => false },
    ...on.given,
  };
  const bin = nativeBinary({ os, present: ["SymbolModule"], given });
  const rn = bin.importPackage("react-native") as Record<string, unknown>;
  given["react-native"] = new Proxy(rn, {
    get: (o, k) => (k === "useWindowDimensions" ? () => ({ width: 375, height: 667, fontScale: on.scale ?? 1 }) : k === "TextInput" ? "TextInput" : o[k as string]),
  });
  // The helper's React has no handle to give; nothing here asks for one.
  const react = bin.importPackage("react") as Record<string, unknown>;
  given.react = { ...react, useImperativeHandle: () => {}, useId: () => ":r0:" };
  const { PaletteContext } = bin.load("components/ui/theme");
  const { DockedTextScale, FooterTextScale } = bin.load("components/ui/Button");
  return {
    bin,
    draw: (path: string, part: string, props: Record<string, any>): Promise<Drawn[]> => {
      let el: El = bin.h(bin.load(path)[part], props);
      if (on.docked) el = bin.h(DockedTextScale.Provider, { value: on.docked }, el);
      if (on.sheet) el = bin.h(FooterTextScale.Provider, { value: on.sheet }, el);
      return bin.render(bin.h(PaletteContext.Provider, { value: palette }, el));
    },
  };
}
const styleOf = (n: Drawn | undefined): Record<string, any> => Object.assign({}, ...[n?.props.style].flat(9).filter(Boolean));
const byRole = (tree: Drawn[], role: string) => tree.filter((n) => n.props.accessibilityRole === role);
const layout = (n: Drawn | undefined, box: object) => n?.props.onLayout?.({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 48, ...box } } });
const noop = () => {};
/** Whether `words` at `size` points fit `room` points on one line, by the measured glyph table (its weight is the wider). */
const placeholderFits = (words: string, room: number, size: number) =>
  [...words].reduce((sum, ch) => sum + (TITLE_EM[ch] ?? (ch === " " ? 0.28 : 1)), 0) * size <= room;
const button = (on: On, props: Record<string, any>) => kit(on).draw("components/ui/Button", "Button", { onPress: noop, ...props });

test("S-853: the chosen segment is a thumb lighter than its track in all six palettes, by 1.3:1 or more in dark and OR-dim", async () => {
  for (const [name, palette] of SIX) {
    const tree = await kit({ palette }).draw("components/ui/Segmented", "Segmented", { label: "Show", options: ["a", "b"], value: "a", onChange: noop });
    const track = styleOf(byRole(tree, "tablist")[0]).backgroundColor;
    const [on, off] = byRole(tree, "tab").map(styleOf);
    const lum = (hex: string) => contrastRatio(hex, "#000000");
    assert.ok(lum(on.backgroundColor) > lum(track), `${name}: ${on.backgroundColor} is lighter than ${track}`);
    const ratio = contrastRatio(on.backgroundColor, track);
    assert.ok(ratio >= (name.endsWith("light") ? 1.2 : 1.3), `${name}: thumb on track ${ratio.toFixed(2)}`);
    assert.equal(off.backgroundColor, "transparent");
    // The words on the thumb, chosen (text), and off it (muted), 4.5:1; with increased contrast the chosen word 7:1.
    assert.ok(contrastRatio(palette.text, on.backgroundColor) >= (name.startsWith("increased") ? 7 : 4.5) && contrastRatio(palette.muted, track) >= 4.5, name);
    // Where shapes have edges the thumb's is a control's line; both segments keep one box, so choosing moves nothing.
    assert.equal(on.borderColor, palette.controlLine);
    assert.deepEqual([on.borderWidth, off.borderWidth], [palette.containerEdge, palette.containerEdge]);
  }
});

test("a segmented control in a row is a capsule in a capsule; stacked it takes the control's and the badge's corner", async () => {
  const props = { label: "Show", options: ["a", "b"], value: "a", onChange: noop };
  const row = await kit().draw("components/ui/Segmented", "Segmented", props);
  assert.deepEqual([styleOf(byRole(row, "tablist")[0]).borderRadius, styleOf(byRole(row, "tab")[0]).borderRadius], [radius.pill, radius.pill]);
  const stack = await kit({ scale: AX5 }).draw("components/ui/Segmented", "Segmented", props);
  assert.deepEqual([styleOf(byRole(stack, "tablist")[0]).borderRadius, styleOf(byRole(stack, "tab")[0]).borderRadius], [radius.control, radius.badge]);
});

test("the edge of a field, a search field and an unchosen control is 3:1 or more on its ground in all six palettes", async () => {
  for (const [name, palette] of SIX) {
    const k = kit({ palette });
    const field = styleOf((await k.draw("components/ui/Field", "Field", { label: "Weight", value: "", onChange: noop })).find((n) => n.type === "TextInput"));
    const well = styleOf((await k.draw("components/ui/clinical", "SearchField", { value: "", onChange: noop }))[0]);
    const option = styleOf(byRole(await k.draw("components/ui/Button", "Button", { title: "Yes", subtle: true, selected: false, onPress: noop }), "button")[0]);
    const check = styleOf(byRole(await k.draw("components/ui/Check", "Check", { label: "Done", checked: false, onPress: noop }), "checkbox")[0]);
    for (const [what, s] of Object.entries({ field, well, option, check })) {
      // Against its own fill and against each ground it can stand on: the page, a card.
      const worst = Math.min(...[s.backgroundColor, palette.bg, palette.surface].map((g) => contrastRatio(s.borderColor, g)));
      assert.ok(worst >= 3, `${name} ${what}: ${worst.toFixed(2)}`);
      assert.equal(s.borderWidth, 1);
    }
    assert.equal(well.backgroundColor, palette.raised);
  }
});

/** The case's tool row as features/CaseTools.tsx draws it, one plain chip, one suggested and "All tools" (its sheet is not opened). */
const toolRow = (on: On) => {
  const none = () => null;
  const k = kit({
    ...on,
    given: {
      "components/flow": { ToolChip: (p: object) => k.bin.h(k.bin.load("components/flow/ToolChip").ToolChip, p) },
      "components/ui/ScrollView": { ScrollView: "ScrollView" },
      "features/case/usePageCase": { useCaseRouter: () => ({ push: noop }) },
      "features/Discovery": { entryRoute: none },
      "features/CaseEditorSheet": { CaseEditorSheet: none },
      "features/ToolPanel": { ToolPanel: none },
      "features/useHeldAnswers": { useHeldAnswers: () => [null, noop] },
      "content/catalog": { catalog: [] },
      "content/tools": { toolDefinitions: [] },
      "content/caseSizing": { choicesFromParams: none, prefillFromParams: none },
    },
  });
  return k.draw("features/CaseTools", "CaseTools", {
    tools: { row: [{ id: "a", name: "Apfel", title: "Apfel score", detail: "2 of 4" }, { id: "b", name: "Local max", title: "Local maximum", suggested: true }], more: 2 },
  });
};

test("the tool chips and All tools take the same 3:1 edge as every outlined control, in all six palettes; a suggested one keeps its purple glyph", async () => {
  for (const [name, palette] of SIX) {
    const chips = byRole(await toolRow({ palette }), "button");
    const named = (word: RegExp) => styleOf(chips.find((n) => word.test(n.props.accessibilityLabel)));
    const drawn = { "a tool": named(/^Apfel/), "a second tool": named(/^Local max/), "All tools": named(/^All tools/) };
    assert.equal(chips.length, 3);
    for (const [what, s] of Object.entries(drawn)) {
      const worst = Math.min(...[s.backgroundColor, palette.bg, palette.surface].map((g) => contrastRatio(s.borderColor, g)));
      assert.ok(worst >= 3, `${name} ${what}: ${worst.toFixed(2)}`);
      assert.deepEqual([s.borderColor, s.borderWidth], [palette.controlLine, 1], `${name} ${what}`);
    }
    // The meaning is in the glyph and the words, not the edge: purple is Suggested only (D-60).
    const words = async (suggested: boolean) => styleOf((await kit({ palette }).draw("components/flow/ToolChip", "ToolChip", { name: "Tool", detail: "70 kg", suggested, onPress: noop })).filter((n) => n.type === "Text")[1]).color;
    assert.deepEqual([await words(false), await words(true)], [palette.tones.teal.ink, palette.tones.purple.ink], name);
  }
  // A suggested item's Accept and Dismiss are two outlined controls side by side: one line for both.
  const item = flat("components/flow/TodoItem.tsx");
  assert.equal(item.match(/borderWidth: 1, borderColor: t\.controlLine,/g)?.length, 2);
  assert.doesNotMatch(item, /action\.line/);
});

test("focus draws the 2-pt action line and moves nothing, in a field and a search field", async () => {
  for (const [path, part, props] of [
    ["components/ui/Field", "Field", { label: "Weight", value: "", onChange: noop }],
    ["components/ui/clinical", "SearchField", { value: "", onChange: noop }],
  ] as const) {
    const k = kit({ os: "web" });
    const box = (tree: Drawn[]) => styleOf(part === "Field" ? tree.find((n) => n.type === "TextInput") : tree[0]);
    const inside = (s: Record<string, any>) => s.borderWidth + (s.paddingHorizontal ?? s.padding);
    const before = await k.draw(path, part, props);
    before.find((n) => n.type === "TextInput")!.props.onFocus();
    const after = await k.draw(path, part, props);
    assert.deepEqual([box(before).borderWidth, box(after).borderWidth, box(after).borderColor], [1, 2, palettes.light.accent], part);
    assert.equal(inside(box(before)), inside(box(after)), `${part}: the text stays where it was`);
    if (part === "SearchField") {
      const tall = (tree: Drawn[]) => box(tree).borderWidth * 2 + styleOf(tree.find((n) => n.type === "TextInput")).minHeight;
      assert.deepEqual([tall(before), tall(after)], [56, 56]);
    }
  }
});

test("every field Gas 2.0 draws has the one teal caret (T-C2.2)", async () => {
  for (const os of ["ios", "web"] as const) {
    const input = (await kit({ os, palette: palettes.dark }).draw("components/ui/Field", "Field", { label: "Weight", value: "", onChange: noop })).find((n) => n.type === "TextInput")!;
    assert.deepEqual([input.props.selectionColor, input.props.cursorColor], [palettes.dark.accent, palettes.dark.accent]);
    assert.equal(styleOf(input).caretColor, os === "web" ? palettes.dark.accent : undefined);
  }
  for (const f of ["components/ui/Field.tsx", "components/ui/clinical.tsx", "components/ui/AdaptiveSlider.tsx", "features/Discovery.tsx"]) {
    const inputs = file(f).match(/<TextInput\b/g)!.length;
    assert.deepEqual([inputs, file(f).match(/\{\.\.\.caret\(t\)\}/g)?.length], [1, 1], f);
  }
});

test("an empty search field's words are drawn on one line at every text size, with their name unchanged; typed text has no cap", async () => {
  for (const words of ["Search drugs, tools, labs…", "Search tools…"]) {
    const k = kit({ scale: AX5 });
    const props = { value: "", placeholder: words, onChange: noop };
    const first = (await k.draw("components/ui/clinical", "SearchField", props)).find((n) => n.type === "TextInput")!;
    // 375 less the page's sides, the well's padding and line, the glass at twice its size and the gap.
    const room = 375 - 40 - 34 - 40 - 12;
    layout(first, { width: room });
    const input = (await k.draw("components/ui/clinical", "SearchField", props)).find((n) => n.type === "TextInput")!;
    const cap = input.props.maxFontSizeMultiplier;
    assert.ok(cap >= 1 && placeholderFits(words, room, 17 * cap), `${words}: ${cap}`);
    assert.equal(input.props.accessibilityLabel, "Search names, aliases or topics");
    assert.equal(input.props.accessibilityLargeContentTitle, words);
    const typed = (await k.draw("components/ui/clinical", "SearchField", { ...props, value: "fent" })).find((n) => n.type === "TextInput")!;
    assert.equal(typed.props.maxFontSizeMultiplier, undefined);
  }
});

test("S-860: a secondary button is a tint, an option not chosen is an outline, and neither looks like the other", async () => {
  for (const [name, palette] of SIX) {
    const k = kit({ palette });
    const look = async (props: object): Promise<Record<string, any>> => {
      const tree = await k.draw("components/ui/Button", "Button", { title: "Go", onPress: noop, ...props });
      return { ...styleOf(byRole(tree, "button")[0]), ink: styleOf(tree.find((n) => n.type === "Text")).color };
    };
    const secondary = await look({ subtle: true });
    const option = await look({ subtle: true, selected: false });
    const chosen = await look({ subtle: true, selected: true });
    const focal = await look({ subtle: true, focal: true });
    assert.equal(secondary.backgroundColor, palette.secondaryFill);
    assert.equal(secondary.borderColor, palette.containerEdge ? palette.controlLine : "transparent", name);
    assert.ok(contrastRatio(secondary.ink, secondary.backgroundColor) >= (name.startsWith("increased") ? 7 : 4.5), name);
    // The tint shows on the page and on a card; where it is faint (a scheme with edges) the line bounds it at 3:1.
    const seen = Math.min(...[palette.bg, palette.surface].map((g) => contrastRatio(secondary.backgroundColor, g)));
    if (palette.containerEdge) assert.ok(contrastRatio(secondary.borderColor, palette.bg) >= 3, name);
    else assert.ok(seen >= 1.15, `${name}: tint ${seen.toFixed(2)}`);
    assert.deepEqual([option.backgroundColor, option.borderColor, option.ink], [palette.surface, palette.controlLine, palette.text]);
    assert.deepEqual([chosen.backgroundColor, chosen.borderColor, chosen.borderWidth], [palette.tones.teal.fill, palette.accent, 2]);
    assert.deepEqual([focal.backgroundColor, focal.borderColor, focal.ink], [palette.surface, palette.accent, palette.accent]);
    // Choosing keeps the box: the second point of line comes out of the padding.
    assert.deepEqual([chosen.borderWidth + chosen.paddingVertical, chosen.borderWidth + chosen.paddingHorizontal], [option.borderWidth + option.paddingVertical, option.borderWidth + option.paddingHorizontal]);
    // The tint belongs to the secondary button alone: a chosen option keeps the teal tone's own fill.
    if (!palette.containerEdge) assert.notEqual(palette.secondaryFill, palette.tones.teal.fill);
  }
});

test("a filled primary is 52 pt; a red one, a bar's, a plain one and every other button keep 48 (44 in the bar), and 64 in glove mode", async () => {
  const height = async (on: On, props: object) => styleOf(byRole(await button(on, { title: "Go", ...props }), "button")[0]).minHeight;
  assert.equal(await height({}, {}), 52);
  for (const props of [{ subtle: true }, { danger: true }, { subtle: true, danger: true }, { plain: true }, { subtle: true, selected: true }]) assert.equal(await height({}, props), 48, JSON.stringify(props));
  assert.equal(await height({}, { bar: true, subtle: true, danger: true }), 44);
  for (const props of [{}, { subtle: true }, { danger: true }, { subtle: true, danger: true }]) assert.equal(await height({ glove: true }, props), 64, JSON.stringify(props));
  // No button of a crisis page grows: the screen's own route is asked.
  assert.match(flat("components/ui/Button.tsx"), /const primary = !subtle && !plain && !danger && !bar && !onCrisis;/);
});

test("a capsule while its label is one line, a corner of 12 once it wraps, at the default and the largest text", async () => {
  for (const scale of [1, AX5]) {
    const line = 16 * 1.2 * scale;
    const k = kit({ scale });
    const draw = () => k.draw("components/ui/Button", "Button", { title: "Log", subtle: true, onPress: noop });
    const corner = (tree: Drawn[]) => styleOf(byRole(tree, "button")[0]).borderRadius;
    const at = async (lines: number) => {
      const tree = await draw();
      layout(tree.find((n) => n.type === "Text"), { height: line * lines });
      layout(byRole(tree, "button")[0], { height: Math.max(48, line * lines + 26) });
      return corner(await draw());
    };
    assert.deepEqual([await at(1), await at(2), await at(1)], [radius.pill, radius.control, radius.pill], `text ${scale}`);
  }
  // A button stretched to a neighbour on two lines takes the neighbour's corner.
  const k = kit();
  const props = { title: "Short", subtle: true, fill: true, onPress: noop };
  const tree = await k.draw("components/ui/Button", "Button", props);
  layout(tree.find((n) => n.type === "Text"), { height: 19 });
  layout(byRole(tree, "button")[0], { height: 66 });
  assert.equal(styleOf(byRole(await k.draw("components/ui/Button", "Button", props), "button")[0]).borderRadius, radius.control);
});

test("the corner follows a text-size change on an open screen, whether the phone lays the text out before or after it tells the app", async () => {
  for (const [from, to, before, after] of [[1, AX5, 1, 1], [1, AX5, 1, 2], [AX5, 1, 2, 1], [AX5, 1, 2, 2], [1, 1.786, 1, 1]] as const)
    for (const layoutFirst of [true, false]) {
      const on: On = { scale: from };
      const k = kit(on);
      const draw = () => k.draw("components/ui/Button", "Button", { title: "Log", subtle: true, onPress: noop });
      const at = async (scale: number, lines: number) => {
        const tree = await draw();
        layout(tree.find((n) => n.type === "Text"), { height: 16 * 1.2 * scale * lines });
        layout(byRole(tree, "button")[0], { height: Math.max(48, 16 * 1.2 * scale * lines + 26) });
      };
      await at(from, before);
      if (layoutFirst) await at(to, after);
      on.scale = to;
      if (!layoutFirst) await at(to, after);
      const drawn = styleOf(byRole(await draw(), "button")[0]).borderRadius;
      assert.equal(drawn, after === 1 ? radius.pill : radius.control, `${from} to ${to}, ${after} line(s), layout ${layoutFirst ? "first" : "after"}`);
    }
});

test("S-108: where no button is filled (the OR tab's case) a second action is an outline in the text colour, so the focal one leads", async () => {
  for (const [name, palette] of SIX) {
    const k = kit({ palette });
    const { FilledButtons } = k.bin.load("components/ui/theme");
    const { PaletteContext } = k.bin.load("components/ui/theme");
    const { Button } = k.bin.load("components/ui/Button");
    const look = async (props: object) => {
      const tree = await k.bin.render(
        k.bin.h(PaletteContext.Provider, { value: palette }, k.bin.h(FilledButtons.Provider, { value: false }, k.bin.h(Button, { title: "Go", onPress: noop, ...props }))),
      );
      const s = styleOf(byRole(tree, "button")[0]);
      return [s.backgroundColor, s.borderColor, styleOf(tree.find((n) => n.type === "Text")).color];
    };
    for (const props of [{}, { subtle: true }]) assert.deepEqual(await look(props), [palette.surface, palette.controlLine, palette.text], name);
    assert.deepEqual(await look({ subtle: true, focal: true }), [palette.surface, palette.accent, palette.accent], name);
    // Text only (Cancel beside Save, "Log and file now" under the log button): the text colour, so it never leads in teal.
    assert.deepEqual(await look({ plain: true }), ["transparent", "transparent", palette.text], name);
    assert.deepEqual(await look({ danger: true, subtle: true }), [palette.tones.rose.fill, palette.tones.rose.line, palette.tones.rose.ink], name);
  }
  for (const start of ["Start another case", "Start a case \\(plan, checklist, log\\)"])
    assert.match(flat("app/(tabs)/or/index.tsx"), new RegExp(`<FilledButtons\\.Provider value=\\{false\\}> <Button subtle title="${start}"`));
});

test("the Log tab's menu opens as rows of one group, and a dismissal beside a primary is text only", () => {
  const log = flat("app/(tabs)/log/index.tsx");
  assert.match(
    log,
    /<RowGroup> <Row title="Tonight's board" onPress=\{\(\) => router\.push\("\/board"\)\} \/> <Row title="Rotation schedule" onPress=\{\(\) => router\.push\("\/\(tabs\)\/log\/rotations"\)\} \/> <Row title="Log a case \(detailed form\)" disabled=\{!loaded \|\| !!error\} onPress=\{\(\) => router\.push\("\/\(tabs\)\/log\/new-case"\)\} \/> <Row title="Export, import & backups" onPress=\{\(\) => router\.push\("\/about"\)\} \/> <\/RowGroup>/,
  );
  for (const p of [
    "app/(tabs)/log/new-case.tsx", "app/my-checklists/[id].tsx", "features/Recovery.tsx", "features/TargetControl.tsx", "features/CaseSections.tsx",
    "features/EntryNote.tsx", "features/welcome/WelcomeDemo.tsx", "features/welcome/FirstRunSheet.tsx", "features/log/OlderLog.tsx", "features/log/OlderHistory.tsx",
  ]) {
    // OlderLog's banner takes its "Not now" from the model (offer.dismiss).
    const buttons = flat(p).match(/<Button [^>]*title=(?:"(?:Cancel|Not now|Skip)"|\{offer\.dismiss\})[^>]*>/g) ?? [];
    assert.equal(buttons.length, { "app/my-checklists/[id].tsx": 2, "features/log/OlderLog.tsx": 2 }[p] ?? 1, p);
    for (const b of buttons) assert.match(b, /\bplain\b/, `${p}: ${b}`);
  }
});

test("the native sheet's filled Crisis keeps its size and look: corner 12, 48 pt, the danger fill; a subtle red button is a capsule", async () => {
  for (const [name, palette] of SIX) {
    // As features/CaseEditorSheet.tsx draws it, in the sheet's footer, before and after its one-line label is measured.
    const k = kit({ palette, sheet: 2 });
    const look = async (props: object) => {
      const draw = () => k.draw("components/ui/Button", "Button", { title: "Crisis", danger: true, onPress: noop, ...props });
      const seen = [];
      for (let i = 0; i < 2; i++) {
        const tree = await draw();
        const s = styleOf(byRole(tree, "button")[0]);
        seen.push([s.borderRadius, s.minHeight, s.paddingVertical, s.paddingHorizontal, s.backgroundColor]);
        layout(tree.find((n) => n.type === "Text"), { height: 19 });
        layout(byRole(tree, "button")[0], { height: 48 });
      }
      assert.deepEqual(seen[0], seen[1], name);
      return seen[0];
    };
    assert.deepEqual(await look({ capText: true }), [radius.control, 48, 12, 16, palette.danger], name);
    assert.deepEqual(await look({ subtle: true }), [radius.pill, 48, 12, 16, palette.tones.rose.fill], name);
    // The drawn sheet's and the capture sheet's Discard: subtle, so a capsule with the same cap.
    assert.equal((await look({ subtle: true, capText: true }))[0], radius.pill, name);
  }
  assert.equal(radius.control, 12);
});

test("S-866: the docked button's label stops at 1.35x and names itself in the Large Content Viewer; so does the native sheet's at 2x", async () => {
  const label = async (on: On, props: object = {}) => {
    const tree = await button({ scale: AX5, ...on }, { title: "Case done · log it", ...props });
    const b = byRole(tree, "button")[0].props;
    return [tree.find((n) => n.type === "Text")!.props.maxFontSizeMultiplier, b.accessibilityLargeContentTitle];
  };
  assert.deepEqual(await label({ docked: 1.35 }), [1.35, "Case done · log it"]);
  assert.deepEqual(await label({ docked: 1.35 }, { textMaxScale: 1.1 }), [1.1, "Case done · log it"], "a smaller cap of its own holds");
  assert.deepEqual(await label({ sheet: 2 }), [2, "Case done · log it"]);
  assert.equal((await label({ sheet: 2 }, { textMaxScale: 3 }))[0], 3, "a button's own cap still wins over the sheet's");
  assert.equal((await label({ scale: 1, docked: 1.35 }))[1], undefined, "nothing to enlarge at the default size");
  // Screen caps what ScreenFooter hands it, and nothing else on the page.
  const screen = flat("components/ui/index.tsx");
  assert.ok(screen.includes("<DockedTextScale.Provider value={DOCKED_TEXT_MAX_SCALE}>{footer}</DockedTextScale.Provider>"));
  assert.match(flat("components/ui/Button.tsx"), /export const DOCKED_TEXT_MAX_SCALE = 1\.35;/);
});

test("from AX1 a label is no larger than its longest word's room; a Crisis button keeps its own size", async () => {
  const cap = async (props: object, scale = AX5) => (await button({ scale }, { title: "Use it everywhere", ...props })).find((n) => n.type === "Text")!.props.maxFontSizeMultiplier;
  assert.ok((await cap({ subtle: true })) < AX5);
  assert.equal(await cap({ subtle: true }, 1), undefined);
  assert.equal(await cap({ subtle: true, danger: true }), undefined);
  assert.match(flat("components/ui/Button.tsx"), /fontScale >= AX1 && !danger && !onCrisis \? titleFitCap\(/);
});

test("glove mode: every control of the family is 64 pt, and 48 or more without it", async () => {
  const parts: [string, string, Record<string, any>, (tree: Drawn[]) => Drawn | undefined, number][] = [
    ["components/ui/Button", "Button", { title: "Go", onPress: noop }, (x) => byRole(x, "button")[0], 0],
    ["components/ui/Chip", "Chip", { label: "Chip", onPress: noop }, (x) => byRole(x, "button")[0], 0],
    ["components/ui/Segmented", "Segmented", { label: "S", options: ["a", "b"], value: "a", onChange: noop }, (x) => byRole(x, "tab")[0], 0],
    ["components/ui/Check", "Check", { label: "C", checked: false, onPress: noop }, (x) => byRole(x, "checkbox")[0], 0],
    ["components/ui/Row", "Row", { title: "R", onPress: noop }, (x) => byRole(x, "button")[0], 0],
    ["components/ui/Field", "Field", { label: "F", value: "", onChange: noop }, (x) => x.find((n) => n.type === "TextInput"), 0],
    // The input inside the well's line.
    ["components/ui/clinical", "SearchField", { value: "", onChange: noop }, (x) => x.find((n) => n.type === "TextInput"), 2],
    ["components/ui/SwitchRow", "SwitchRow", { label: "S", on: false, onChange: noop }, (x) => byRole(x, "switch")[0], 0],
    ["components/ui/Answers", "Answers", { label: "A", options: ["No", "Yes"], value: "", onChange: noop, display: (o: string) => o }, (x) => byRole(x, "radio")[0], 0],
    ["components/flow/ToolChip", "ToolChip", { name: "Tool", onPress: noop }, (x) => byRole(x, "button")[0], 0],
  ];
  for (const [path, part, props, find, edge] of parts) {
    const height = async (glove: boolean) => styleOf(find(await kit({ glove }).draw(path, part, props))).minHeight + edge;
    assert.equal(await height(true), metrics.gloveTarget, `${part} in glove mode`);
    assert.ok((await height(false)) >= metrics.target, part);
  }
  // Library's field and Today's search button take the same well, which SearchField drew above.
  assert.match(flat("features/Discovery.tsx"), /const well = useSearchWell\(focused\);/);
  assert.match(flat("app/(tabs)/today/index.tsx"), /const well = useSearchWell\(\);[\s\S]*?\.\.\.well\.box, minHeight: well\.height,/);
});

test("glove mode: a button that acts is at least as wide as it is tall; an option, a red button and a crisis screen's keep their width", async () => {
  const width = async (on: On, props: object) => styleOf(byRole(await button(on, { title: "\u22ef", ...props }), "button")[0]).minWidth;
  for (const scale of [1, AX5]) {
    const plain = await width({ scale }, { subtle: true });
    for (const props of [{ subtle: true }, {}, { plain: true }]) assert.equal(await width({ glove: true, scale }, props), metrics.gloveTarget, JSON.stringify(props));
    for (const props of [{ subtle: true, selected: false }, { subtle: true, selected: true }, { subtle: true, danger: true }, { danger: true }])
      assert.equal(await width({ glove: true, scale }, props), plain, JSON.stringify(props));
    assert.equal(await width({ glove: true, scale }, { bar: true, subtle: true }), 44, "the bar's own");
  }
  assert.match(flat("components/ui/Button.tsx"), /glove && !option && !danger && !onCrisis && \{ minWidth: metrics\.gloveTarget \}/);
});

test("T-C2.2: a switch row is one switch with its caption read after its label", async () => {
  let to: boolean | undefined;
  const props = { label: "Glove mode", caption: "Larger buttons.", on: true, onChange: (on: boolean) => void (to = on) };
  for (const [name, palette] of SIX) {
    const tree = await kit({ os: "web", palette }).draw("components/ui/SwitchRow", "SwitchRow", props);
    const [row] = byRole(tree, "switch");
    assert.deepEqual([row.props.accessibilityLabel, row.props["aria-checked"], row.props.accessibilityState], ["Glove mode. Larger buttons.", true, { checked: true }]);
    const drawn = (t: Drawn[]) => t.filter((n) => n.type === "View" && styleOf(n).borderRadius === radius.pill).map((n) => styleOf(n).backgroundColor);
    const off = drawn(await kit({ os: "web", palette }).draw("components/ui/SwitchRow", "SwitchRow", { ...props, on: false }));
    for (const [state, [track, knob]] of Object.entries({ on: drawn(tree), off }))
      assert.ok(contrastRatio(track, palette.surface) >= 3 && contrastRatio(track, knob) >= 3, `${name} ${state}`);
    row.props.onPress();
    assert.equal(to, false);
  }
  assert.ok((await kit().draw("components/ui/SwitchRow", "SwitchRow", props)).some((n) => n.type === "Switch"), "the system switch on the iPhone");
});

test("T-C2.2: a two-segment answer says it is unanswered, shows no thumb until it is, and can be taken back", async () => {
  const given: string[] = [];
  const draw = (value: string) =>
    kit().draw("components/ui/Choice", "Choice", { label: "Any bleeding history", answers: true, options: ["No", "Yes"], value, onChange: (v: string) => void given.push(v) });
  const thumbs = (tree: Drawn[]) => tree.filter((n) => styleOf(n).backgroundColor === palettes.light.thumb).length;
  const none = await draw("");
  assert.equal(byRole(none, "radiogroup")[0].props.accessibilityLabel, "Any bleeding history. Unanswered");
  assert.deepEqual(byRole(none, "radio").map((n) => [n.props.accessibilityLabel, n.props["aria-checked"], n.props.accessibilityValue?.text]), [
    ["Any bleeding history: No", false, "Unanswered"],
    ["Any bleeding history: Yes", false, "Unanswered"],
  ]);
  assert.equal(thumbs(none), 0);
  const yes = await draw("Yes");
  assert.equal(byRole(yes, "radiogroup")[0].props.accessibilityLabel, "Any bleeding history");
  assert.deepEqual(byRole(yes, "radio").map((n) => n.props["aria-checked"]), [false, true]);
  assert.equal(thumbs(yes), 1);
  byRole(none, "radio")[0].props.onPress();
  byRole(yes, "radio")[1].props.onPress();
  assert.deepEqual(given, ["No", ""]);
  assert.equal(byRole(none, "button").length + byRole(none, "switch").length, 0);
});

test("S-862 item 1: a nested corner is its container's less the inset, at the nearer of 12 and 8", () => {
  assert.deepEqual([4, 8, 12, 16, 20].map((inset) => nestedRadius(inset)), [12, 12, 12, 8, 8]);
  assert.equal(nestedRadius(4, radius.control), 8);
  for (const f of ["components/ui/Appear.tsx", "features/Discovery.tsx"]) assert.ok(flat(f).includes("borderRadius: nested ? nestedRadius(16) : radius.card,"), f);
});

test("papercut 1: a tool chip's second line drops the dot that parted it from the name", async () => {
  const k = kit({ scale: AX5 });
  const draw = () => k.draw("components/flow/ToolChip", "ToolChip", { name: "Apfel score", needs: "weight", onPress: noop });
  const words = (tree: Drawn[]) => tree.filter((n) => n.type === "#text").map((n) => n.props.value);
  const before = await draw();
  assert.deepEqual(words(before), ["Apfel score", "· add weight"]);
  layout(before.filter((n) => n.type === "Text")[1], { y: 71, height: 64 });
  const after = await draw();
  assert.deepEqual(words(after), ["Apfel score", "add weight"]);
  const spoken = (tree: Drawn[]) => byRole(tree, "button")[0].props.accessibilityLabel;
  assert.equal(spoken(after), spoken(before), "the spoken name is the same");
});
