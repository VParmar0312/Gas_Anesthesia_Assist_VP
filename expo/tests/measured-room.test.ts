/**
 * S-861 (items 3 and 4): the width a dose line was laid out in (components/ui/useMeasuredRoom.ts) follows a column that
 * narrows, and still settles for a text that hugs its content; a plain size with its own cap keeps the Large Content
 * Viewer on a line with a dose. Txt.tsx's own code is drawn (tests/helpers/screen.ts), its layouts given by the test.
 * Synthetic strings only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { palettes } from "../constants/theme";
import { columnNarrowed, lastLayout, REDRAW_MS, widestRead } from "../components/ui/useMeasuredRoom";
import { drawnWidth } from "../utils/highlight";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textSize } from "./helpers/screen";

const AX5 = 3.571;
/** Txt on an iPhone SE (375 pt), so a dose line's room is 235 pt until a wider one is read back. */
function txt(t: TestContext) {
  textSize.scale = AX5;
  t.after(() => void (textSize.scale = 1));
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const view = screen("components/ui/Txt.tsx", appStores(t, new Disk()).data, {
    "expo-router/react-navigation": { NavigationRouteContext: { value: undefined } },
    "components/ui/theme": { useTheme: () => palettes.light },
    "components/ui/usePageWidth": { usePageWidth: () => 375 },
    "components/ui/useBoldText": { useBoldText: () => false },
    "components/ui/NumeralFace": { useNumeralFace: () => ({}) },
    "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.3 },
  });
  const draw = (props: object): Record<string, any> => view.draw("Txt", props).filter((n) => n.type === "Text")[0].props;
  const laidOut = (props: object, width: number) => {
    draw(props).onLayout({ nativeEvent: { layout: { width, height: 100, x: 0, y: 0 } } });
    return draw(props);
  };
  return { draw, laidOut };
}
/** Whether the unit may leave its number: the break mark after the no-break space. */
const opened = (p: Record<string, any>) => String(p.children).includes("\u00A0\u200B");

test("S-861: a dose held in its column is opened again when the column narrows below it", (t) => {
  const line = { children: "Loading 2.3 mg/kg IV" };
  const needs = drawnWidth("2.3", 16, AX5, { weight: "400" }) + drawnWidth("\u00A0mg/kg", 16, AX5, { weight: "400" });
  assert.ok(needs > 235 && needs < 300, `the dose is ${needs} pt`);
  const { draw, laidOut } = txt(t);
  assert.equal(opened(draw(line)), true, "too long for the narrowest column");
  assert.equal(opened(laidOut(line, 303)), false, "it fits its own column");
  assert.equal(opened(laidOut(line, 303)), false);
  // Something comes to stand beside the text, seconds later: the column is 240 pt, and the dose no longer fits.
  t.mock.timers.tick(5000);
  assert.equal(opened(laidOut(line, 240)), true, "the narrower column is read, not the widest one ever seen");
  // It widens again.
  t.mock.timers.tick(5000);
  assert.equal(opened(laidOut(line, 303)), false);
});

test("S-861: a text that hugs its content still settles, however often it is laid out", (t) => {
  const { draw, laidOut } = txt(t);
  const line = { children: "Loading 2.3 mg/kg IV" };
  // The width it takes: 296 while its dose is opened, 259 while it is held (the case C1.3 found).
  const width = () => (opened(draw(line)) ? 296 : 259);
  const drawings: boolean[] = [];
  for (let i = 0; i < 12; i++) {
    drawings.push(opened(laidOut(line, width())));
    // Quick at first, as redraws are; then a layout for another reason, much later (a fold above it opens).
    t.mock.timers.tick(i < 4 ? 16 : 60_000);
  }
  assert.deepEqual([...new Set(drawings)], [false], "held from the first read on, and never redrawn otherwise");
});

test("S-861: what counts as a narrower column", () => {
  const first = lastLayout(undefined, 296, 235, AX5, 0);
  assert.deepEqual(first, { width: 296, line: 235, scale: AX5, kept: 296, since: 0 });
  // Its own redraw, soon after: not the column. The kept width stays, and the next narrower one is the column's.
  assert.equal(columnNarrowed(first, 259, 235, AX5, 40), false);
  const redrawn = lastLayout(first, 259, 235, AX5, 40);
  assert.deepEqual([redrawn.width, redrawn.kept, redrawn.since], [259, 296, 0]);
  assert.equal(columnNarrowed(redrawn, 259, 235, AX5, 90_000), false, "the same width again");
  assert.equal(columnNarrowed(redrawn, 240, 235, AX5, 50), true);
  assert.deepEqual(lastLayout(redrawn, 240, 235, AX5, 50), { width: 240, line: 235, scale: AX5, kept: 240, since: 50 });
  // No redraw changed its width, and a narrower layout comes later.
  assert.equal(columnNarrowed(first, 250, 235, AX5, REDRAW_MS + 1), true);
  // Rounding, a wider read, another page width or text size, and the first read of all are none.
  assert.equal(columnNarrowed(first, 295, 235, AX5, 90_000), false);
  assert.equal(columnNarrowed(first, 303, 235, AX5, 90_000), false);
  assert.equal(columnNarrowed(first, 250, 290, AX5, 90_000), false);
  assert.equal(columnNarrowed(first, 250, 235, 2.643, 90_000), false);
  assert.equal(columnNarrowed(undefined, 250, 235, AX5, 0), false);
  // The widest read itself is as it was: within one column a narrower read does not replace it.
  const kept = widestRead(undefined, 296, 235, AX5);
  assert.equal(widestRead(kept, 259, 235, AX5), kept);
});

test("S-861 (S-860 item 10): a plain size with its own cap keeps the Large Content Viewer on a line with a dose or a ratio", (t) => {
  const { draw } = txt(t);
  for (const words of ["Cefazolin 2 g IV", "epinephrine 1:200,000", "Plain words"]) {
    const p = draw({ size: 13, maxScale: 1.2, children: words });
    assert.deepEqual([p.maxFontSizeMultiplier, p.accessibilityShowsLargeContentViewer, p.accessibilityLargeContentTitle], [1.2, true, words], words);
    // With no cap there is nothing to enlarge: no viewer.
    assert.equal(draw({ size: 13, children: words }).accessibilityShowsLargeContentViewer, undefined, words);
  }
});
