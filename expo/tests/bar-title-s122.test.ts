/**
 * C2.5 (S-122): the bar takes a page's title only when the last line of the title on the page has gone under it. With a
 * fixed 40 points a title on four lines stood in the bar while its later lines were still there, so it was read twice.
 * The kit's Screen and the v1 screens' V1Title both report where they end (features/titleBottom.ts). In a browser:
 * scripts/dynamic-type-check.js --bar.
 */
import { afterEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { Disk } from "./helpers/iosStorage";
import { common } from "./helpers/keyboardPhone";
import { appStores, DRAWN, screen, textIn, textSize } from "./helpers/screen";

const TITLE = "A forced title that is long enough to stand on four lines";
const PARTS = { "features/V1Frame": DRAWN, "features/titleBottom": DRAWN };
let pages = 0;

/** A page whose title is laid out `lines` high; `bar()` is the title in the bar, "" for none. */
function page(t: TestContext, kind: "kit" | "v1") {
  const { data } = appStores(t, new Disk());
  const key = `page-${++pages}`;
  let shown = "", set = 0;
  const navigation = {
    getState: () => undefined, isFocused: () => true,
    setOptions: (o: { headerTitle?: string }) => {
      if (o.headerTitle === undefined) return;
      shown = o.headerTitle;
      set++;
    },
  };
  const router = { useNavigation: () => navigation, usePathname: () => "/x", useRoute: () => ({ key }), useRouter: () => ({}), useLocalSearchParams: () => ({}) };
  const any: any = new Proxy({}, { get: () => "#000" });
  const styles: any = new Proxy({}, { get: () => ({}) });
  const s =
    kind === "kit"
      ? screen("components/ui/index.tsx", data, { ...common(), ...PARTS, "expo-router": router, "expo-router/react-navigation": { HeaderHeightContext: { value: 0 } } }, () => {})
      : screen("app/appstore/pediatric.tsx", data, {
          ...common(), ...PARTS, "expo-router": router,
          "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: any, styles }) },
          "components/ui/clinical": { gridStacked: () => false },
          "components/ui/AdaptiveSlider": { default: "Slider" },
        }, () => {});
  const title = kind === "kit" ? TITLE : "Pediatric sizing and doses";
  const draw = () => (kind === "kit" ? s.draw("Screen", { title, back: true }) : s.draw());
  let tree = draw();
  const heading = () => tree.find((n) => n.type === "Text" && n.props.accessibilityRole === "header" && textIn(n) === title)!;
  const scroller = () => tree.find((n) => typeof n.props.onScroll === "function")!;
  return {
    title,
    redraw: () => void (tree = draw()),
    /** iOS lays the title out: from `y` on the page, `height` tall. */
    lay: (y: number, height: number) => heading().props.onLayout?.({ nativeEvent: { layout: { x: 0, y, width: 335, height } } }),
    scroll: (y: number) => scroller().props.onScroll({ nativeEvent: { contentOffset: { y } } }),
    bar: () => shown,
    set: () => set,
    close: s.close,
  };
}
afterEach(() => void (textSize.scale = 1));

/** A line of the title in points: the screenTitle role's 34, and from AX1 the cardTitle's 25 at the phone's size. */
const line = (scale: number) => (scale >= 1.786 ? 25 * scale : 34);

for (const kind of ["kit", "v1"] as const)
  for (const [name, scale] of [["the default text", 1], ["the largest text", 3.571]] as const)
    test(`S-122: ${kind === "kit" ? "a Gas 2.0 page" : "a v1 screen"} at ${name}: a title on four lines is in the bar only after its last line has gone`, (t) => {
      textSize.scale = scale;
      const p = page(t, kind);
      const end = 20 + 4 * line(scale);
      p.lay(20, 4 * line(scale));
      for (const y of [0, 41, 45, 20 + line(scale), 20 + 3 * line(scale), end - 1, end]) {
        p.scroll(y);
        assert.equal(p.bar(), "", `at ${y} of ${end} the title is still on the page`);
      }
      p.scroll(end + 1);
      assert.equal(p.bar(), p.title);
      p.scroll(end + 400);
      assert.equal(p.set(), 1, "the bar is told once, not on every scroll");
      p.scroll(end - 1);
      assert.equal(p.bar(), "", "and back");
      p.close();
    });

test("S-122: a text size changed while the page is open moves the line, with no scroll", (t) => {
  const p = page(t, "kit");
  p.lay(20, 34);
  p.scroll(100);
  assert.equal(p.bar(), p.title, "one line, gone");
  // The phone's text size goes up: the title grows back into view.
  textSize.scale = 3.571;
  p.redraw();
  p.lay(20, 4 * line(3.571));
  assert.equal(p.bar(), "", "on the page again");
  p.scroll(20 + 4 * line(3.571) + 1);
  assert.equal(p.bar(), p.title);
  p.scroll(100);
  textSize.scale = 1;
  p.redraw();
  p.lay(20, 34);
  assert.equal(p.bar(), p.title, "and gone again at the smaller size");
  p.close();
});

test("S-122: before the title's first layout the bar goes by 40 points; a page in the same tab does not take the last one's", (t) => {
  const p = page(t, "kit");
  p.scroll(40);
  assert.equal(p.bar(), "");
  p.scroll(41);
  assert.equal(p.bar(), p.title);
  p.lay(20, 136);
  assert.equal(p.bar(), "", "its layout is known: three lines are still there");
  p.scroll(157);
  p.close();
  assert.equal(p.bar(), "", "S-418: the title leaves the bar with its page");
  // A layout after the page has gone is nobody's.
  p.lay(20, 34);
  assert.equal(p.bar(), "");
});
