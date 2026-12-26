/**
 * C1.4 (T-C1.4): <Txt role> takes what <Txt size> takes, so a raw size can become a role without losing anything:
 * the line cut (numberOfLines), the line's own Dynamic Type cap (maxScale, which wins over the role's cap) with the
 * Large Content Viewer, and the PairTxt path of a string with a ratio, a range or a number and its unit. On a crisis
 * screen a role's line is drawn as the same size's line is drawn there.
 *
 * Txt.tsx's own code is drawn (tests/helpers/screen.ts: no layout, the hooks in slots); the theme is the real light
 * palette. Synthetic strings only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { AX1, palettes, textRoles, type TextRole } from "../constants/theme";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

const AX5 = 3.571;
type Props = Record<string, any>;
/** Txt drawn on a screen of this route name (undefined: outside any screen), on iOS or the web. */
function txt(t: TestContext, route?: string, os: "ios" | "web" = "ios") {
  const view = screen("components/ui/Txt.tsx", appStores(t, new Disk()).data, {
    "expo-router/react-navigation": { NavigationRouteContext: { value: route ? { name: route } : undefined } },
    "components/ui/theme": { useTheme: () => palettes.light },
    "components/ui/usePageWidth": { usePageWidth: () => 375 },
    "components/ui/useBoldText": { useBoldText: () => false },
    "components/ui/NumeralFace": { useNumeralFace: () => ({}) },
    "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.3 },
    ...(os === "web"
      ? { "react-native": { Platform: { OS: "web" }, Text: "Text", useWindowDimensions: () => ({ width: 375, height: 667, fontScale: textSize.scale }) } }
      : null),
  });
  /** The one Text a Txt draws, as its props. */
  return (props: Props): Props => {
    const drawn = view.draw("Txt", props).filter((n) => n.type === "Text");
    assert.equal(drawn.length, 1, JSON.stringify(props));
    return drawn[0].props;
  };
}
const at = <T,>(scale: number, f: () => T): T => {
  textSize.scale = scale;
  try {
    return f();
  } finally {
    textSize.scale = 1;
  }
};
const style = (p: Props): Props => Object.assign({}, ...[p.style].flat(Infinity).filter(Boolean));

test("C1.4: a role draws the size, leading, weight and colour of the size it replaces where the two are the same", (t) => {
  const draw = txt(t);
  // secondary is 13/19, 400: a muted 13 and a plain 13 are the same text.
  for (const muted of [false, true]) {
    const role = style(draw({ role: "secondary", muted, children: "Words" }));
    const size = style(draw({ size: 13, muted, children: "Words" }));
    for (const k of ["fontSize", "lineHeight", "fontWeight", "color"]) assert.equal(role[k], size[k], `${k}, muted ${muted}`);
    assert.deepEqual([role.fontSize, role.lineHeight, role.fontWeight], [13, 19, "400"]);
  }
  // secondary with bold is the bold 13 it replaces (600 off a crisis screen).
  assert.equal(style(draw({ role: "secondary", bold: true, children: "Words" })).fontWeight, style(draw({ size: 13, bold: true, children: "Words" })).fontWeight);
  // body is 16/23, 400: the default Txt.
  const body = style(draw({ role: "body", children: "Words" }));
  const plain = style(draw({ children: "Words" }));
  assert.deepEqual([body.fontSize, body.lineHeight, body.fontWeight], [plain.fontSize, plain.lineHeight, plain.fontWeight]);
  // Where the role is not the size it replaced, the difference is the role's own: said here, not hidden.
  assert.deepEqual(
    [textRoles.body, textRoles.label, textRoles.cardTitle].map((r) => [r.fontSize, r.lineHeight, r.fontWeight]),
    [[16, 23, "400"], [12, 17, "600"], [17, 25, "600"]],
  );
});

test("C1.4: a role keeps numberOfLines, on the plain Text and on the line with a number and its unit", (t) => {
  const draw = txt(t);
  for (const role of ["secondary", "body", "cardTitle", "label"] as TextRole[]) {
    assert.equal(draw({ role, numberOfLines: 2, children: "A long title" }).numberOfLines, 2, role);
    assert.equal(draw({ role, children: "A long title" }).numberOfLines, undefined, role);
    assert.equal(draw({ role, numberOfLines: 1, children: "Cefazolin 2 g IV" }).numberOfLines, 1, `${role}, a dose`);
  }
  assert.equal(draw({ size: 13, numberOfLines: 2, children: "A long title" }).numberOfLines, 2, "as the size path does");
});

test("C1.4: a line's own cap wins over the role's, is read through the Large Content Viewer, and is marked for the web", (t) => {
  const draw = txt(t);
  // A role with no cap of its own takes the line's.
  const own = draw({ role: "secondary", maxScale: 1.2, children: "Word" });
  assert.equal(own.maxFontSizeMultiplier, 1.2);
  assert.deepEqual([own.accessibilityShowsLargeContentViewer, own.accessibilityLargeContentTitle], [true, "Word"]);
  // A role with a cap: the line's wins, smaller or larger; with none given the role's own holds.
  assert.equal(draw({ role: "label", children: "Word" }).maxFontSizeMultiplier, 2);
  assert.equal(draw({ role: "label", maxScale: 1.2, children: "Word" }).maxFontSizeMultiplier, 1.2);
  assert.equal(draw({ role: "cardTitle", maxScale: 2.4, children: "Word" }).maxFontSizeMultiplier, 2.4);
  assert.equal(draw({ role: "cardTitle", children: "Word" }).maxFontSizeMultiplier, 1.8);
  // No cap from either: none, and no viewer.
  const none = draw({ role: "secondary", children: "Word" });
  assert.deepEqual([none.maxFontSizeMultiplier, none.accessibilityShowsLargeContentViewer], [undefined, undefined]);
  // The size path's cap is the same prop.
  assert.equal(draw({ size: 13, maxScale: 1.2, children: "Word" }).maxFontSizeMultiplier, 1.2);
  // A line with a number and its unit keeps the cap too, and a capped one keeps the Large Content Viewer (titled as
  // written): a tool tray's row label such as "First 24 h" is a label, capped at 2.0, at every text size.
  const capped = draw({ role: "secondary", maxScale: 1.2, children: "Cefazolin 2 g IV" });
  assert.equal(capped.maxFontSizeMultiplier, 1.2);
  assert.deepEqual([capped.accessibilityShowsLargeContentViewer, capped.accessibilityLargeContentTitle], [true, "Cefazolin 2 g IV"]);
  assert.equal(draw({ role: "label", children: "Cefazolin 2 g IV" }).maxFontSizeMultiplier, 2);
  for (const scale of [1, 1.353, 1.786, AX5])
    for (const words of ["First 24 h", "Preoperative creatinine over 2.0 mg/dL", "BMI over 35 kg/m²", "Plain words"]) {
      const label = at(scale, () => draw({ role: "label", children: words }));
      assert.deepEqual(
        [label.maxFontSizeMultiplier, label.accessibilityShowsLargeContentViewer, label.accessibilityLargeContentTitle],
        [2, true, words],
        `${words} at ${scale}`,
      );
    }
  // The dose path is the one taken for those labels at the largest size (the width is read back), viewer and all.
  assert.equal(typeof at(AX5, () => draw({ role: "label", children: "First 24 h" })).onLayout, "function");
  // A role with no cap and no cap of the line's: a dose line has no viewer, as a plain one has none.
  const free = draw({ role: "secondary", children: "Cefazolin 2 g IV" });
  assert.deepEqual([free.maxFontSizeMultiplier, free.accessibilityShowsLargeContentViewer], [undefined, undefined]);
  // On the web the viewer props are not written at all.
  // On the web a line with its own cap is marked with that cap alone, exactly as the capped size it replaces was, so
  // scripts/dynamic-type-check.js (which lifts a card title's cap from AX1) and scripts/screen-measures.js grow it as before.
  const web = txt(t, undefined, "web");
  for (const role of ["label", "secondary", "cardTitle"] as TextRole[]) {
    assert.deepEqual(web({ role, maxScale: 1.2, children: "Word" }).dataSet, { fscap: "1.2" }, role);
    assert.deepEqual(web({ role, maxScale: 1.2, children: "Word" }).dataSet, web({ size: 13, maxScale: 1.2, children: "Word" }).dataSet, role);
  }
  assert.deepEqual(web({ role: "secondary", maxScale: 1.2, children: "Cefazolin 2 g IV" }).dataSet, { fscap: "1.2" });
  assert.equal(web({ role: "label", children: "First 24 h" }).accessibilityShowsLargeContentViewer, undefined);
  // With no cap of its own the role is marked, with the role's cap when it has one.
  assert.deepEqual(web({ role: "label", children: "Word" }).dataSet, { fsrole: "label", fscap: "2" });
  assert.deepEqual(web({ role: "secondary", children: "Word" }).dataSet, { fsrole: "secondary" });
  assert.deepEqual(web({ size: 13, children: "Word" }).dataSet, undefined);
});

test("C1.4: a role's line with a ratio, a range or a dose is drawn as the same size's line is, at every text size", (t) => {
  const draw = txt(t);
  const lines = ["Cefazolin 2 g IV", "Anesth Analg. 2026;51:1233–1261", "epinephrine 1:200,000", "Propofol 100–200 mcg/kg/min", "Supine, arms out"];
  for (const scale of [1, 1.353, AX1, 2.643, AX5])
    for (const text of lines) {
      const [role, size] = at(scale, () => [draw({ role: "secondary", muted: true, children: text }), draw({ size: 13, muted: true, children: text })]);
      assert.equal(role.children, size.children, `${text} at ${scale}`);
      assert.equal(role.accessibilityLabel, size.accessibilityLabel, `${text} at ${scale}: spoken`);
      assert.equal(typeof role.onLayout, typeof size.onLayout, `${text} at ${scale}: the width read`);
      assert.deepEqual(style(role), style(size), `${text} at ${scale}: style`);
    }
  // The path is taken: at the largest size a dose line reads its width back, and a plain line does not.
  at(AX5, () => {
    assert.equal(typeof draw({ role: "secondary", children: "Cefazolin 2 g IV" }).onLayout, "function");
    assert.equal(draw({ role: "secondary", children: "Supine, arms out" }).onLayout, undefined);
    // A range opens at its dash there, in the role's own size.
    const range = "Anesth Analg. 2026;51:1233–1261";
    assert.notEqual(draw({ role: "secondary", children: range }).children, range);
    assert.equal(draw({ role: "secondary", children: range }).accessibilityLabel, range, "spoken as written");
  });
  // The room is the role's size and weight: a bold body line is measured as a bold 16.
  at(AX5, () => {
    const text = "Propofol 100–200 mcg/kg/min";
    assert.equal(draw({ role: "body", bold: true, children: text }).children, draw({ size: 16, bold: true, children: text }).children);
    assert.equal(draw({ role: "cardTitle", children: text }).children, draw({ size: 17, bold: true, children: text }).children);
  });
  // Children that are not one string are drawn as given, as on the size path.
  assert.deepEqual(draw({ role: "secondary", children: ["2 g", " IV"] }).children, ["2 g", " IV"]);
});

test("C1.4: on a crisis screen a role's line is drawn as the same size's line is there: a ratio or a range held, a dose line plain, no width read", (t) => {
  for (const route of ["crisis/[protocolId]", "crisis/index"]) {
    const draw = txt(t, route);
    const lines = ["Dantrolene 2.5 mg/kg IV", "epinephrine 1:200,000", "Anesth Analg. 2026;51:1233–1261", "Call for help"];
    for (const scale of [1, 1.353, AX1, 2.643, AX5])
      for (const text of lines)
        for (const [role, size, bold] of [["secondary", 13, false], ["body", 16, false], ["cardTitle", 17, true], ["secondary", 13, true]] as const) {
          const [a, b] = at(scale, () => [draw({ role, bold, muted: true, children: text }), draw({ size, bold, muted: true, children: text })]);
          const where = `${route}: ${role} ${text} at ${scale}`;
          assert.equal(a.children, b.children, where);
          assert.equal(a.accessibilityLabel, b.accessibilityLabel, where);
          assert.deepEqual([a.onLayout, b.onLayout], [undefined, undefined], `${where}: no width is read on a crisis screen`);
          assert.deepEqual(style(a), style(b), `${where}: style`);
        }
    // What that is: at the largest size a ratio is opened at its colon (S-340) and a dose line is the string as written.
    at(AX5, () => {
      assert.notEqual(draw({ role: "secondary", children: "epinephrine 1:200,000" }).children, "epinephrine 1:200,000");
      assert.equal(draw({ role: "secondary", children: "Dantrolene 2.5 mg/kg IV" }).children, "Dantrolene 2.5 mg/kg IV");
    });
    // Bold stays 700 on a crisis screen, on a role too: a bold card title there is the bold 17 it replaced.
    assert.equal(style(draw({ role: "cardTitle", bold: true, children: "Words" })).fontWeight, "700");
    assert.equal(style(draw({ size: 17, bold: true, children: "Words" })).fontWeight, "700");
    assert.equal(style(draw({ role: "cardTitle", children: "Words" })).fontWeight, "600", "without bold the role's own 600: so a swept bold 17 keeps `bold`");
    // The one role the crisis page drew before this unit (the elapsed clock) has children that are not one string
    // (minutes, a colon, seconds), so it takes no path but the plain Text, as before.
    const clock = at(AX5, () => draw({ role: "numeralLarge", children: [12, ":", "05"] }));
    assert.deepEqual([clock.children, clock.onLayout, clock.accessibilityLabel], [[12, ":", "05"], undefined, undefined]);
  }
  const page = fileText("app/(tabs)/or/crisis/[protocolId].tsx").replace(/\s+/g, " ");
  assert.ok(page.includes('<Txt role="numeralLarge"> {Math.floor(elapsed / 60)}: {String(elapsed % 60).padStart(2, "0")} </Txt>'));
  const src = fileText("components/ui/Txt.tsx").replace(/\s+/g, " ");
  assert.ok(src.includes("if (text !== undefined && (hasPair(text) || (!crisis && hasDose(text))))"));
  assert.ok(src.includes("still={crisis} numberOfLines={numberOfLines} />"));
  assert.ok(src.includes('text={typeof given === "string" ? given : undefined} numberOfLines={numberOfLines} maxScale={maxScale} crisis={crisis}'));
});
