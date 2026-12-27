/**
 * C2.5 (T-C2.5): what a page reads and clamps of its own scroll, under a solid bar (the scroll view starts at the bar's foot,
 * at rest at 0) and under a clear one (it starts at the top of the screen, at rest at minus the bar's height). The numbers are
 * the lead's from the simulators, 26 Dec 2026: the bar ends at 74 on an iPhone SE and at 116 on a 17 Pro.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { barOver, fromRest, restsBelowBar, scrollY } from "../utils/barOffset";
import { keptPlace } from "../utils/keptPlace";
import { Disk } from "./helpers/iosStorage";
import { common, KEYBOARD, phone } from "./helpers/keyboardPhone";
import { appStores, DRAWN, nodes, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";

const BARS = [["iPhone SE", 74], ["iPhone 17 Pro", 116]] as const;
/** [name, the bar's foot, where the scroll view starts, the offset at rest]. */
const GROUNDS = BARS.flatMap(([name, bar]) => [
  [`${name}, solid`, bar, bar, 0],
  [`${name}, clear`, bar, 0, -bar],
] as const);

for (const [name, bar, frame, rest] of GROUNDS)
  test(`C2.5: ${name} bar: the page rests at ${rest}, and nothing scrolls above that`, () => {
    assert.equal(barOver(bar, frame), 0 - rest);
    assert.equal(scrollY(rest - 40, bar, frame), rest);
    assert.equal(scrollY(rest, bar, frame), rest);
    assert.equal(scrollY(rest + 12, bar, frame), rest + 12);
    // The first line of the page is at frame - offset on the screen.
    const at = (offset: number) => frame - offset;
    assert.equal(restsBelowBar(at(rest), bar, frame), true, "at rest");
    assert.equal(restsBelowBar(at(rest) - 0.3, bar, frame), true, "a rounding");
    assert.equal(restsBelowBar(at(rest) + 20, bar, frame), true, "pulled down to refresh");
    assert.equal(restsBelowBar(at(rest + 1), bar, frame), false, "scrolled by a point");
    // S-122: how far down the page has gone, which the title's foot is held against.
    for (const by of [0, 54, 300]) assert.equal(fromRest(rest + by, barOver(bar, frame)), by);
  });

test("C2.5 (S-352): before iOS has put the page below its bar, and with no bar known yet, it is not at rest", () => {
  for (const [, bar] of BARS) assert.equal(restsBelowBar(0, bar, 0), false, "the page is still at the top of the screen");
  assert.equal(restsBelowBar(0, 0, 0), false);
  assert.equal(restsBelowBar(200, 0, 200), false);
});

test("C2.5 (S-668): a page under a clear bar keeps its place when the width changes, and one at rest stays at rest", () => {
  const before = { view: 667, width: 375, height: 2000 };
  const now = { width: 700, height: 1000 };
  for (const [, bar] of BARS) {
    assert.equal(keptPlace({ ...before, y: -bar }, now, false, bar), -bar);
    // Part way down: the line under the bar's foot is the same part of the page as under a solid bar.
    const solid = keptPlace({ ...before, view: 667 - bar, y: 400 }, now);
    assert.equal(solid, 200);
    assert.equal(keptPlace({ ...before, y: 400 - bar }, now, false, bar), solid - bar);
    // A short page never stands above its rest.
    assert.equal(keptPlace({ ...before, y: 600 - bar }, { width: 700, height: 300 }, false, bar), -bar);
  }
  assert.equal(keptPlace({ ...before, y: 0 }, now), 0, "a solid bar as before");
});

/** The kit's own ScrollView on an iPhone, laid out in a view 800 points high, and where it was told to scroll. */
function scrollView(over: number) {
  const moved: number[] = [];
  const s = screen("components/ui/ScrollView.tsx", {} as Parameters<typeof screen>[1], {
    "react-native": { Platform: { OS: "ios" }, ScrollView: "ScrollView" },
  }, () => {});
  let props: any;
  const draw = (now: number) => {
    props = s.draw("ScrollView", { over: now })[0].props;
    props.ref({ scrollTo: (to: { y: number }) => moved.push(to.y) });
  };
  draw(over);
  props.onLayout({ nativeEvent: { layout: { height: 800 } } });
  return {
    moved, draw,
    size: (width: number, height: number) => props.onContentSizeChange(width, height),
    scrolled: (y: number) => props.onScroll({ nativeEvent: { contentOffset: { y } } }),
  };
}

test("C2.5 (S-668): a page at rest that iOS sent no scroll event for is not moved when the width changes, on either ground or after a change of it", () => {
  for (const [name, bar] of BARS)
    for (const [first, then] of [[bar, bar], [0, 0], [0, bar], [bar, 0]]) {
      const v = scrollView(first);
      v.size(390, 2000);
      v.draw(then);
      v.size(700, 1100);
      v.size(390, 2000);
      assert.deepEqual(v.moved, [], `${name}, over ${first} then ${then}`);
      // The event iOS may send says the same.
      v.scrolled(-then);
      v.size(700, 1100);
      assert.deepEqual(v.moved, [], `${name}, at rest by an event`);
    }
});

test("C2.5 (S-668): a page read part way down keeps its part when the width changes, also after the bar turned clear or solid with no scroll event", () => {
  for (const [name, bar] of BARS)
    for (const [first, then] of [[bar, bar], [0, 0], [0, bar], [bar, 0]]) {
      const v = scrollView(first);
      v.size(390, 2000);
      v.scrolled(400 - first);
      v.draw(then);
      v.size(700, 1100);
      assert.deepEqual(v.moved, [220 - then], `${name}, over ${first} then ${then}: 400 of 2000 is 220 of 1100`);
    }
});

const SE = 74;
/** A Screen on an iPhone SE under a solid or a clear bar, in the native tabs or not, with what its scroll view and its fields are given. `numbers`: number fields, by how far down the page each stands. */
function page(t: TestContext, clear: boolean, tabs = false, numbers: Record<string, number> = {}) {
  const p = phone(t);
  const bar = { clear };
  p.view.top = clear ? 0 : SE;
  p.view.offset = clear ? -SE : 0;
  const { data } = appStores(t, new Disk());
  let tree: ReturnType<typeof nodes> = [];
  let header = "";
  const input: any = { current: null };
  // One object for as long as the page is open, as expo-router's.
  const navigation = { getState: () => undefined, isFocused: () => true, setOptions: (o: any) => void (header = o.headerTitle ?? header) };
  const s = screen("components/ui/index.tsx", data, {
    ...common(), "react-native": p.native, "components/ui/Field": DRAWN, "features/KeyboardDone": DRAWN, "features/NumberFields": DRAWN,
    "features/V1Frame": DRAWN, "features/titleBottom": DRAWN,
    "components/ui/styles": { s: { screen: { gap: 16 } } },
    "components/ui/NativeTabBar": { NativeTabBar: { value: tabs } },
    "components/ui/BarSystem": { useSystemBar: () => bar.clear, barGround: () => ({}), SystemItems: "SystemItems" },
    "expo-router": {
      useNavigation: () => navigation,
      usePathname: () => "/x", useRoute: () => ({ key: "x", name: "x" }), useRouter: () => ({}), useLocalSearchParams: () => ({}),
    },
    "expo-router/react-navigation": { HeaderHeightContext: { value: SE } },
  }, (drawn) => {
    drawn.find((n) => n.type === "ScrollView")!.props.ref.current = p.scroll;
    const field = drawn.find((n) => n.props.accessibilityLabel === "Notes" && n.props.onChangeText);
    if (field) {
      input.current ??= p.inPage({ top: 560, height: 50 });
      field.props.ref.current = input.current;
    }
    // A number field: 28 points of label, then its box.
    for (const n of drawn.filter((x) => x.props.accessibilityLabel in numbers && x.props.onChangeText)) {
      const top = numbers[n.props.accessibilityLabel];
      const box = drawn.find((x) => x.type === "View" && x.props.ref && [x.props.children].flat(3).some((c: any) => c?.props?.ref === n.props.ref))!;
      box.props.ref.current ??= p.inPage({ top, height: 78 });
      n.props.ref.current ??= Object.assign(p.inPage({ top: top + 28, height: 50 }, box.props.ref.current), {
        top, focus: () => p.focus(n.props.ref.current), compareDocumentPosition: (other: { top: number }) => (other.top > top ? 4 : 2),
      });
    }
  });
  const draw = () => {
    tree = s.draw("Screen", { title: "A page", back: true, children: [
      { type: s.module.Field, key: "n", props: { label: "Notes", value: "", onChange: () => {} } },
      ...Object.keys(numbers).map((label) => ({ type: s.module.Field, key: label, props: { label, value: "", keyboard: "number-pad", onChange: () => {} } })),
    ] });
    p.flush();
  };
  draw();
  const scroller = () => tree.find((n) => n.type === "ScrollView")!.props;
  return {
    ...p, draw, scroller, input,
    /** Glove mode, contrast, Reduce Transparency or OR-dim turned on or off while the page is open. */
    turn: (now: boolean) => {
      bar.clear = now;
      draw();
    },
    tree: () => tree, bar: () => header,
    place: () => tree.filter((n) => n.type === "Provider").map((n) => n.props.value).find((v) => v && typeof v.toTop === "function"),
    /** Next, on the bar over the number pad of this field. */
    next: (label: string) => {
      const from = tree.findIndex((n) => n.props.accessibilityLabel === label && n.props.onChangeText);
      tree.slice(from).find((n) => n.type === "Button" && n.props.title === "Next")!.props.onPress();
    },
    tell: (node: unknown) => (s.module.RevealContext.value(node), p.flush()),
    /** Where a line of the page is on the screen. */
    on: (top: number) => p.view.top - p.view.offset + top,
    close: s.close,
  };
}

for (const clear of [false, true]) {
  const ground = clear ? "a clear bar" : "a solid bar";
  const rest = clear ? -SE : 0;
  test(`C2.5: under ${ground} a reveal, a jump and a field typed in stand below the bar, and the page never passes its rest`, (t) => {
    const p = page(t, clear);
    assert.equal(p.on(0), SE, "the page starts at the bar's foot");
    // A field low on the page comes above the keyboard.
    p.focus(p.input.current);
    p.scroller().onFocus({ target: p.input.current });
    p.setKeyboard(KEYBOARD);
    p.draw();
    p.scroller().onLayout();
    p.flush();
    assert.equal(p.on(560 + 50), 667 - KEYBOARD - 8);
    p.setKeyboard(0);
    p.focus(null);
    // Something near the page's top is brought back into view from further down.
    p.view.offset = rest + 500;
    p.tell(p.inPage({ top: 30, height: 40 }));
    assert.equal(p.on(30), SE + 8);
    p.view.offset = rest + 500;
    p.tell(p.inPage({ top: 0, height: 40 }));
    assert.equal(p.view.offset, rest, "the first line: as far as the page goes, not above");
    p.place()!.toTop(p.inPage({ top: 300, height: 40 }));
    assert.equal(p.on(300), SE + 8);
    p.place()!.toTop(p.inPage({ top: 0, height: 40 }));
    assert.equal(p.view.offset, rest);
    p.close();
  });

  test(`C2.5 (S-581): under ${ground} a field near the page's top that takes focus comes down below the bar`, (t) => {
    const p = page(t, clear);
    for (const top of [10, 30, 200]) {
      const field = p.inPage({ top, height: 50 });
      p.view.offset = rest + 500;
      p.focus(field);
      p.scroller().onFocus({ target: field });
      p.flush();
      assert.equal(p.on(top), SE + 8, `${top} points down the page`);
    }
    p.close();
  });

  test(`C2.5 (S-530): under ${ground} Next brings the next number field below the bar and above the number pad`, (t) => {
    const p = page(t, clear, false, { First: 0, Second: 30, Third: 200, Last: 560 });
    p.draw();
    p.setKeyboard(KEYBOARD);
    // The page was scrolled on by a finger, so the next field is behind the bar.
    p.view.offset = rest + 300;
    p.next("First");
    assert.equal(p.on(30), SE + 8, "near the page's top");
    p.view.offset = rest + 400;
    p.next("Second");
    assert.equal(p.on(200), SE + 8);
    p.next("Third");
    assert.equal(p.on(560 + 78), 667 - KEYBOARD - 8, "low on the page: above the pad");
    p.close();
  });

  test(`C2.5 (S-352): under ${ground} a page says what fits only at rest`, (t) => {
    const p = page(t, clear);
    const node = p.inPage({ top: 450, height: 100 }), spare = p.inPage({ top: 400, height: 50 });
    const fits = () => p.place()!.fits(node, spare);
    assert.equal(fits(), true);
    p.view.offset = rest + 10;
    assert.equal(fits(), false, "scrolled");
    // Before iOS has moved the page below its bar.
    p.view.top = 0;
    p.view.offset = 0;
    assert.equal(fits(), false);
    p.close();
  });

  test(`C2.5 (S-122): under ${ground} the title is in the bar as soon as its last line is under it`, (t) => {
    const p = page(t, clear);
    const heading = p.tree().find((n) => n.type === "Text" && n.props.accessibilityRole === "header" && textIn(n) === "A page")!;
    heading.props.onLayout({ nativeEvent: { layout: { x: 0, y: 20, width: 335, height: 68 } } });
    const scroll = (y: number) => p.scroller().onScroll({ nativeEvent: { contentOffset: { y } } });
    scroll(rest);
    assert.equal(p.bar(), "");
    scroll(rest + 88);
    assert.equal(p.bar(), "", "its last line is still there");
    scroll(rest + 89);
    assert.equal(p.bar(), "A page");
    p.close();
  });

  test(`C2.5 (S-122): under ${ground} a page at rest has no title in the bar, no scroll event sent, nor when the ground changes`, (t) => {
    const p = page(t, clear);
    assert.equal(p.bar(), "", "as it opens");
    const heading = p.tree().find((n) => n.type === "Text" && n.props.accessibilityRole === "header" && textIn(n) === "A page")!;
    const laidOut = (height: number) => heading.props.onLayout({ nativeEvent: { layout: { x: 0, y: 20, width: 335, height } } });
    laidOut(20);
    assert.equal(p.bar(), "", "its title laid out, on one line");
    for (const now of [!clear, clear]) {
      p.turn(now);
      assert.equal(p.bar(), "", `the bar turned ${now ? "clear" : "solid"}`);
      laidOut(20);
      assert.equal(p.bar(), "", "and the title laid out again");
    }
    // Scrolled, the title stays in the bar through the change, and leaves it at the new ground's rest.
    const scroll = (y: number) => p.scroller().onScroll({ nativeEvent: { contentOffset: { y } } });
    scroll(rest + 41);
    assert.equal(p.bar(), "A page");
    p.turn(!clear);
    assert.equal(p.bar(), "A page");
    scroll(clear ? 0 : -SE);
    assert.equal(p.bar(), "");
    p.close();
  });

  test(`C2.5: under ${ground} iOS is asked to rest the page ${clear ? "below the bar" : "where it is"}, and the keyboard offset is what is above the page`, (t) => {
    const p = page(t, clear);
    assert.equal(p.scroller().contentInsetAdjustmentBehavior, clear ? "automatic" : undefined);
    assert.equal(p.scroller().over, clear ? SE : 0);
    const avoiding = p.tree().find((n) => n.type === "KeyboardAvoidingView")!;
    assert.equal(avoiding.props.keyboardVerticalOffset, clear ? 0 : SE);
    p.close();
  });
}

test("C2.5: in the native tabs iOS is asked for the same room at the foot before and after the bar turns solid", (t) => {
  for (const first of [true, false]) {
    const p = page(t, first, true);
    for (const now of [first, !first, first]) {
      p.turn(now);
      assert.equal(p.scroller().contentInsetAdjustmentBehavior, "automatic", now ? "clear" : "solid");
    }
    p.close();
  }
});

test("C2.5: no page file clamps an offset at 0 by itself", () => {
  for (const f of ["components/ui/index.tsx", "components/ui/ScrollView.tsx", "features/useFieldInView.ts", "features/NumberFields.tsx", "features/V1Frame.tsx"])
    assert.doesNotMatch(fileText(f), /scrollTo\(\{ y: Math\.max\(0,/, f);
});
