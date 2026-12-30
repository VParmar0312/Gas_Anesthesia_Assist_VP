/**
 * C2.P (papercuts-c2r 3 to 20; S-853; S-855 item 4; S-866 items 1, 5 and 12): one test for each papercut on a screen.
 * A file's own code is drawn where that shows the point; the web measures are scripts/surface-budget.js and unit-wrap-check.js.
 * Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { AX1, contrastRatio, increasedContrast, palettes, space, textRoles, typeScale } from "../constants/theme";
import { drugReferences } from "../content/drugs";
import { focusScrollY } from "../content/editorLayout";
import * as flowModel from "../components/flow/model";
import * as drugPageModel from "../features/drugPage";
import { lineShare, textWidth } from "../utils/factLines";
import { pasteBoxInset, pasteButtonBox, pasteIconStart } from "../utils/pasteButton";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, screen, textIn, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

const AX5 = 3.571;
const flat = (file: string) => fileText(file).replace(/\s+/g, " ");
const app = (t: TestContext) => appStores(t, new Disk()).data;
type Drawn = ReturnType<ReturnType<typeof screen>["draw"]>;
/** Draws at a text size and puts the default one back. */
const at = (scale: number, f: () => Drawn): Drawn => {
  textSize.scale = scale;
  try {
    return f();
  } finally {
    textSize.scale = 1;
  }
};
const colours: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? colours : undefined) });
const kit = (page: number) => ({ usePageWidth: () => page, useTheme: () => colours, useRoleProps: () => ({}), PressableScale: "PressableScale" });
const text = (tree: Drawn, words: RegExp) => tree.filter((n) => n.type === "Text" && words.test(textIn(n)));

const CASE = {
  title: "Lap chole", when: "Tomorrow", facts: ["General", "ASA 2", "Attending B"], stage: "prep", done: 0, total: 17, onPress() {},
  next: "CBC; type and screen for recurrent or chronic disease (adhesions, bleeding when acutely inflamed)",
};
const card = (t: TestContext, scale: number, props: object, page = 375, glove = false) =>
  at(scale, () =>
    screen("components/flow/CaseCard.tsx", app(t), {
      "components/ui": { ...kit(page), useGlove: () => glove }, "components/ui/Txt": { capAt: () => ({}) }, "components/flow/model": flowModel,
      // C2.7: the count is its own component, drawn with the card.
      "components/flow/Fraction": DRAWN,
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "components/ui/usePageWidth": { usePageWidth: () => page },
    }).draw("CaseCard", { ...CASE, ...props }),
  );

test("papercut 3: the hero's next step has a third line where it leaves Today's Crisis chip whole; a card in a list keeps two", (t) => {
  const lines = (scale: number, glove: boolean, size?: string) => text(card(t, scale, { size }, 375, glove), /^Next: /)[0].props.numberOfLines;
  const at = (height: number) => {
    textSize.height = height;
    try {
      return [lines(1, false, "hero"), lines(1, true, "hero"), lines(1.118, false, "hero"), lines(1.235, false, "hero"), lines(1, false)];
    } finally {
      textSize.height = 667;
    }
  };
  // An iPhone SE: glove mode or larger text put the chip under the tab bar with a third line (seen on its simulator).
  assert.deepEqual(at(667), [3, 2, 2, 2, 2]);
  for (const height of [812, 874]) assert.deepEqual(at(height), [3, 3, 3, 3, 2], `a phone ${height} pt tall has the room`);
});

test("papercut 17: at large text the count is said in words, once, after the facts; the sides are the page's unless a word needs them", (t) => {
  const big = card(t, AX5, { size: "hero" });
  const words = big.filter((n) => n.type === "Text").map(textIn);
  assert.equal(words.filter((w) => /17/.test(w)).length, 1);
  assert.ok(words.includes("0 of 17 done"));
  assert.ok(words.indexOf("0 of 17 done") > words.findIndex((w) => w.startsWith("General")));
  assert.equal(text(card(t, 1, { size: "hero" }), /^0\/17$/).length, 1, "beside the title at the default size, as it was");
  const side = (scale: number, props: object, page?: number) => card(t, scale, props, page).find((n) => n.type === "PressableScale")!.props.style.paddingHorizontal;
  assert.deepEqual([side(AX5, { size: "hero" }), side(AX5, {})], [16, 16]);
  assert.equal(side(AX5, { size: "hero", title: "Tonsillectomy" }), 8, "a long word has the width it had");
  assert.deepEqual([side(1, { size: "hero" }), side(1, {})], [16, 12], "the default size is as it was");
});

test("papercut 7: a to-do's box, eye and buttons stand on the first line of its words, at every size below AX1", (t) => {
  for (const glove of [false, true])
    for (const scale of [1, 1.353, 1.6])
      for (const props of [{ from: "library" }, { from: "library", kind: "know" }, { from: "suggested" }, { from: "library", children: "Why" }]) {
        const tree = at(scale, () => screen("components/flow/TodoItem.tsx", app(t), { "components/ui": { ...kit(375), useGlove: () => glove }, "components/flow/model": flowModel }).draw("TodoItem", { text: "Two words", ...props }));
        const name = JSON.stringify({ glove, scale, ...props });
        const body = tree.find((n) => n.props.style?.paddingBottom === 8 && n.props.style.paddingTop)!.props.style;
        const line = body.paddingTop + (textRoles.body.lineHeight * scale) / 2;
        const target = glove ? 64 : 48;
        const styles = tree.map((n) => (typeof n.props.style === "function" ? n.props.style({ pressed: false }) : n.props.style)).filter((s) => s && typeof s === "object");
        const marks = styles.filter((s) => s.width === 28), buttons = styles.filter((s) => s.width === target);
        assert.equal(marks.length + buttons.length > 0, true, name);
        for (const s of marks) assert.ok(Math.abs(s.marginTop + 14 - line) < 0.01, `${name}: the box`);
        for (const s of buttons) {
          assert.equal(s.height, target, `${name}: the target`);
          assert.ok(s.marginTop >= 0 && Math.abs(s.marginTop + target / 2 - line) < 0.01, `${name}: a button`);
        }
      }
});

test("papercut 11: a case's facts line stands 4 pt under its day and status, as one block", (t) => {
  const tree = screen("components/ui/FactLine.tsx", app(t)).draw("FactLine", { facts: ["General", "ASA 2"] });
  const gap = Number(/screen: \{[^}]*?\bgap: (\d+)/.exec(flat("components/ui/styles.ts"))![1]);
  assert.equal(gap + tree[0].props.style.marginTop, space.xs);
  assert.deepEqual(screen("components/ui/FactLine.tsx", app(t)).draw("FactLine", { facts: [] }), [], "nothing, and no space, without facts");
});

// C2.7 (T-C2.7), table procedure: the title pinned below was "Edit list"; it is drawn as Edit.
test("papercut 6: Edit list starts where the words under it do, and keeps its name and its target", () => {
  const src = flat("features/CaseSections.tsx");
  const side = Number(/button: \{[^}]*?paddingHorizontal: (\d+)/.exec(flat("components/ui/styles.ts"))![1]);
  assert.equal(side, space.lg, "the kit button's own side");
  assert.match(src, /<View style=\{\{ alignSelf: "flex-start", marginLeft: -\(space\.lg \+ 1\), marginTop: -space\.xs, marginBottom: glove \? -space\.xs : -space\.sm \}\}> <Button plain title=\{editingList === g\.section \? "Done editing" : "Edit"\} label=\{ editingList === g\.section \? `Done editing: \$\{g\.title\}` : `Edit list: \$\{g\.title\}` \}/);
});

const SLASHED = drugReferences.filter((d) => d.category.includes(" / "));
/** Every accessibility size (AX1 to AX5), under them the default and the largest of the rest. */
const SCALES = [1, 1.353, AX1, 2.143, 2.643, 3.143, AX5];

test("papercut 12: a drug page's line under the title breaks between two facts or before a slash, never inside a word that fits, and is spoken as it is written", (t) => {
  assert.deepEqual(SLASHED.map((d) => d.name), ["Propofol", "Epinephrine", "Glycopyrrolate"]);
  let dropped = 0;
  for (const drug of SLASHED)
    for (const page of [375, 390, 402, 440])
      for (const scale of SCALES)
        for (const bold of [false, true]) {
          const line = [...drug.aliases, drug.category].join(" · ");
          const name = `${drug.name} ${page} ${scale}${bold ? " bold" : ""}`;
          const tree = at(scale, () =>
            screen("features/DrugDetail.tsx", app(t), {
              "components/ui": { ...kit(page), useDoseRoom: () => ({}) }, "components/ui/usePageWidth": { usePageWidth: () => page },
              "components/ui/useBoldText": { useBoldText: () => bold }, "features/drugPage": drugPageModel,
            }).draw("default", { drug }),
          );
          const at0 = tree.findIndex((n) => n.props.accessibilityLabel === line);
          assert.ok(at0 > 0, `${name}: the spoken words are the page's own`);
          assert.equal(tree[at0].props.accessible, true);
          const drawn = textIn(tree[at0]);
          const room = page - 40, size = textRoles.body.fontSize * scale;
          const width = (s: string) => textWidth(s, size) * (bold ? 1 : lineShare(size));
          for (const l of drawn.split("\n")) {
            assert.doesNotMatch(l, /^\s*·|[·/]\s*$/, `${name}: ${l}`);
            assert.doesNotMatch(l, /\/ /, `${name}: a line could end after the slash`);
            // The iPhone breaks after "/" even before a no-break space: a line with a slash in it must fit whole.
            if (/\S.*\//.test(l)) assert.ok(width(l) <= room, `${name}: "${l}" could end after its slash on the iPhone`);
            for (const piece of l.split(" "))
              if (width(piece.replace(/^\/\u00a0/, "")) <= room) assert.ok(width(piece) <= room, `${name}: "${piece}" is wider than the page and its word is not`);
          }
          const words = (s: string) => s.split(/[\s·/]+/).join(" ");
          assert.equal(words(drawn), words(line), `${name}: no word is lost, added or moved`);
          const [left, right] = drug.category.split(" / ");
          const slash = drawn.includes(`/\u00a0${right}`);
          assert.equal(slash, width(`/ ${right}`) <= room, `${name}: the slash is drawn wherever it fits beside its word`);
          if (slash) continue;
          dropped++;
          assert.ok(drawn.endsWith(`${left}\n${right}`), `${name}: where it is left out the line ends`);
        }
  assert.ok(dropped > 0, "both ways are drawn");
});

test("papercut 13: Paste is a caption when it is off, and still a 44 pt button that says it is off", () => {
  const src = flat("features/capture/CaptureSheet.tsx");
  const own = src.slice(src.indexOf("function PasteText("), src.indexOf("const setupName ="));
  assert.match(own, /\.\.\.\(disabled \? textRoles\.secondary : \{ fontSize: typeScale\.callout\.size, fontWeight: "600" \}\), color/);
  assert.match(own, /accessibilityRole="button"[^>]*?accessibilityState=\{\{ disabled/);
  assert.match(own, /minHeight: glove \? metrics\.gloveTarget : 44, minWidth: 44,/);
  assert.equal(textRoles.secondary.fontWeight, "400");
});

test("papercut 14: at the largest text the sheet's title keeps to one line, so the first field opens in view and nothing scrolls", () => {
  const src = flat("features/CaseEditorSheet.tsx");
  assert.match(src, /const titleRoom = Math\.min\(size\.width, metrics\.contentWidth\) - 2 \* space\.lg;/);
  assert.match(src, /fontScale >= AX1 && oneLine < fontScale && oneLine \* typeScale\.title2\.size >= fontScale \* typeScale\.callout\.size;/);
  assert.match(src, /const titleFit = fitted \? \{ \.\.\.capAt\(oneLine\), \.\.\.largeContent\(title\) \} : null;/);
  // C3.6a (T-C3.6), table procedure: was 2, one in each sheet's own title. There is one title, drawn by both; in the page it has the fit.
  assert.match(src, /\) : \( <Text ref=\{wordsRef\} accessibilityRole="header" \{\.\.\.titleFit\}/);
  assert.equal(src.match(/\{inBar \? null : heading\}/g)?.length, 2, "both sheets");
  // "Start a case" itself is in the bar now, so the field starts higher still than the number below, which stays as the floor.
  // Read off the native capture of a 402 pt wide iPhone at AX5: 403 pt from the bar to the keyboard; the field, 180 pt tall, was
  // at 314 under a title of two 100 pt lines.
  const [page, view, field] = [402, 403, 180];
  const lines = (title: number) => 314 - 200 + title;
  const scrolls = (fieldY: number) => focusScrollY({ fieldY, fieldHeight: field, scrollY: 0, viewportHeight: view, maxScrollY: 900, margin: 12 });
  assert.equal(scrolls(lines(200)), 103, "what it did: the field was not in view");
  const fit = (page - 2 * space.lg) / textWidth("Start a case", typeScale.title2.size);
  assert.ok(fit < AX5 && fit * typeScale.title2.size >= AX5 * typeScale.callout.size, "one line, and no smaller than the words under it");
  assert.equal(scrolls(lines(typeScale.title2.line * fit)), null, "the field is in view: nothing moves");
});

test("papercut 15, S-866 item 12: Cancel's word starts at the column; Paste, off, starts where the iPhone's own did", () => {
  const src = flat("features/CaseEditorSheet.tsx");
  const row = src.slice(src.indexOf("const bar = ("), src.indexOf('title="Crisis"'));
  assert.match(row, /flexShrink: 1, justifyContent: "center", paddingHorizontal: space\.xs, \/\/[^{}]*? marginLeft: -space\.xs,/, "the native Cancel takes its own side back");
  // C3.6a (T-C3.6), table procedure: was that, and the same in the drawn sheet's own Cancel; there is one Cancel, and one margin in the bar.
  assert.equal(row.match(/onPress=\{cancel\}/g)?.length, 1);
  // The row itself has no margin.
  const rowStyle = /<View style=\{\{ (flexDirection: "row"[^{}]*)\}\}/.exec(row);
  assert.ok(rowStyle, "the bar's row");
  assert.doesNotMatch(rowStyle[1], /margin|left:|transform/i);
  assert.equal(row.match(/\bmargin\w*:/g)?.length, 1, "the first control, and nothing else in the bar");
  const box = pasteButtonBox(1, 44, 343);
  const icon = (box.width - 60.3) / 2 - pasteBoxInset(box, space.lg);
  assert.ok(Math.abs(pasteIconStart(1, box, space.lg) - icon) < 0.01 && icon > 5);
  for (const scale of [0.823, 0.941, 1.2, 1.353, AX5]) assert.equal(pasteIconStart(scale, pasteButtonBox(scale, 44, 343), space.lg), 0, "no place is claimed that was not measured");
  assert.match(flat("features/capture/CaptureSheet.tsx"), /start=\{Platform\.OS === "ios" && Clipboard\.isPasteButtonAvailable \? pasteIconStart\(fontScale, pasteBox, space\.lg\) : 0\}/);
});

test("papercut 18, S-853: a weekly card's first heading keeps no space above it, and a bar takes the filled teal", () => {
  const src = flat("app/weekly-review.tsx");
  const top = Number(/heading: \{[^}]*?marginTop: (\d+)/.exec(flat("components/ui/styles.ts"))?.[1] ?? /marginTop: (\d+)/.exec(flat("components/ui/Heading.tsx"))![1]);
  assert.match(src, new RegExp(`const HEADING_TOP = ${top};`), "what the kit's Heading keeps above itself");
  // C2.7 (T-C2.7), table procedure: was 4 `<CardHeading>` and 2 `<Heading>`. The week's own is `role="cardTitle"`, for the
  // words beside its large number, and CardHeading hands the role on.
  // C2 close, table procedure: was `<CardHeading role="cardTitle">` and `<Heading role={role}>`. The week's own also names its
  // count in the Large Content Viewer, and CardHeading hands on both.
  assert.ok(src.includes('const weekHead = { role: "cardTitle", viewer: largeContent(`${r.logged} logged this week`) } as const;'));
  assert.deepEqual([src.match(/<CardHeading>/g)?.length, src.match(/<CardHeading \{\.\.\.weekHead\}>/g)?.length], [3, 1]);
  assert.deepEqual([src.match(/<Heading>/g)?.length, src.match(/<Heading \{\.\.\.heading\}>/g)?.length], [1, 1], "in the count row, which gives the space back itself, and in CardHeading");
  assert.match(src, /marginTop: heading \? -HEADING_TOP : 0/);
  // C2.7 (T-C2.7), table procedure: was t.accentFill and t.line; on the instrument panel, its own teal and its own track.
  assert.match(src, /backgroundColor: d\.n \? t\.panel\.mark : t\.panel\.track,/);
  assert.doesNotMatch(src, /\bt\.accent\b/);
});

test("papercut 19: Display starts at the page's edge once it is under the chip; the chip and the row's break stay", () => {
  const src = flat("app/(tabs)/or/index.tsx");
  assert.match(src, /const CHIP_LEAST = 48;/);
  assert.match(src, /onLayout=\{\(e\) => setUnder\(e\.nativeEvent\.layout\.y >= CHIP_LEAST\)\} style=\{\{ left: under \? -4 : 0,/);
  assert.match(src, /left: under \? -4 : 0,[^}]*?paddingHorizontal: 4,/, "moved by its own side, which it keeps");
});

test("papercut 20: the Library's Crisis tile says its subtitle in one line, and no tile keeps an empty one", () => {
  const src = fileText("features/Discovery.tsx");
  assert.ok(textWidth("Step-by-step protocols", textRoles.secondary.fontSize) > (335 - 12) / 2 - 32, "why it changed");
  assert.equal(src.match(/"Step by step"/g)?.length, 2, "the tile and the row");
  assert.doesNotMatch(src, /Step-by-step protocols|tileLines/);
});

test("S-855 item 4: Today's capture bar keeps its words to two lines at the largest text, with the accent's line and no fill", () => {
  const src = flat("app/(tabs)/today/index.tsx");
  const bar = src.slice(src.indexOf("function CaptureBar"), src.indexOf("function CaptureBar") + 2600);
  assert.match(bar, /<Txt bold maxScale=\{fontScale >= AX1 \? twoLines : undefined\}>Paste or type a case<\/Txt>/);
  assert.match(bar, /minHeight: 56, paddingHorizontal: 16, borderWidth: 1\.5, borderColor: t\.accent, borderRadius: 12, backgroundColor: t\.bg,/);
  // The narrowest iPhone at the largest text: the bar's sides, its line, the icon and the gap leave this for each line.
  const room = 375 - 40 - 2 * (16 + 1.5) - 2 * 20 - 12; // an icon grows to twice its 20 pt
  const cap = Math.max(AX1, Math.floor((room / textWidth("type a case", typeScale.callout.size)) * 100) / 100);
  for (const line of ["Paste or", "type a case"]) assert.ok(textWidth(line, typeScale.callout.size) * cap <= room, line);
  for (const p of [palettes.light, palettes.dark, increasedContrast(palettes.light), increasedContrast(palettes.dark)]) {
    assert.ok(contrastRatio(p.accent, p.bg) >= 3, "the bar's edge is seen on the page");
    assert.ok(contrastRatio(p.text, p.bg) >= 4.5 && contrastRatio(p.accent, p.bg) >= 4.5, "the words and the icon in it");
  }
});
