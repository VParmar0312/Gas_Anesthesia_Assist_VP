import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, nodes, screen } from "./helpers/screen";
import { fileText } from "./helpers/source";
import * as reader from "../features/capture/readCapture";
import { spot } from "../utils/tapGuard";

/**
 * S-581 and S-167: what is being typed in, and the Day row a chip opens, stand between the bar and the keyboard. The
 * phone here is an iPhone SE in points: 375 x 667, a bar of 64 drawn over the page. It has the window boxes, focus and
 * keyboard events React Native gives a page; what iOS itself does with them only a phone shows. Synthetic data only.
 */
type Tree = ReturnType<typeof nodes>;
type Place = { top: number; height: number; label?: number };
const BAR = 64;
const FOOT = 667;
const KEYBOARD = 260;
const LABEL = 28;

function phone(t: TestContext, { os = "ios", reduced = false }: { os?: string; reduced?: boolean } = {}) {
  const scrolls: { y: number; animated: boolean }[] = [];
  const view = { offset: 0, top: 0, foot: FOOT };
  const listeners: [string, (e: object) => void][] = [];
  const frames: (() => void)[] = [];
  const spoken: string[] = [];
  const g = globalThis as { requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown };
  const was = [g.requestAnimationFrame, g.cancelAnimationFrame];
  t.after(() => void ([g.requestAnimationFrame, g.cancelAnimationFrame] = was));
  g.requestAnimationFrame = (f: () => void) => frames.push(f);
  g.cancelAnimationFrame = (n: number) => void (frames[n - 1] = () => {});
  const flush = () => {
    for (const f of frames) f();
    frames.length = 0;
  };
  let focused: any = null;
  let keyboard = 0;
  const node = (at: () => { top: number; height: number }, parentElement: unknown, tagName = "RN:View", more = {}): any => ({
    parentElement,
    tagName,
    getBoundingClientRect: () => ({ top: at().top, bottom: at().top + at().height, height: at().height }),
    measureInWindow: (f: (...box: number[]) => void) => f(0, at().top, 335, at().height),
    measureLayout: (_: unknown, f: (...box: number[]) => void) => f(0, at().top - view.top + view.offset, 335, at().height),
    ...more,
  });
  const scroll: any = node(() => ({ top: view.top, height: view.foot - view.top }), null, "RN:ScrollView", {
    getInnerViewRef: () => content,
    scrollTo: (to: { y: number; animated: boolean }) => {
      scrolls.push(to);
      view.offset = to.y;
    },
  });
  const content: any = node(() => ({ top: view.top - view.offset, height: 3000 }), scroll);
  /** On the page, `top` from its start. */
  const inPage = (place: Place, parent: unknown = content) => node(() => ({ top: view.top - view.offset + place.top, height: place.height }), parent);
  const native = new Proxy(
    {
      AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
      Platform: { OS: os, select: (o: any) => o[os] ?? o.default },
      PixelRatio: { getFontScale: () => 1 },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      TextInput: { State: { currentlyFocusedInput: () => focused }, toString: () => "TextInput" },
      useWindowDimensions: () => ({ width: 375, height: FOOT, fontScale: 1 }),
      Keyboard: {
        metrics: () => (keyboard ? { screenY: FOOT - keyboard, height: keyboard } : undefined),
        dismiss: () => {},
        addListener: (name: string, f: (e: object) => void) => {
          const entry: (typeof listeners)[number] = [name, f];
          listeners.push(entry);
          return { remove: () => void listeners.splice(listeners.indexOf(entry), 1) };
        },
      },
      AccessibilityInfo: { announceForAccessibility: (words: string) => void spoken.push(words), isReduceMotionEnabled: async () => reduced, addEventListener: () => ({ remove: () => {} }) },
    } as Record<string, unknown>,
    { get: (o, k) => (typeof k === "string" && k in o ? o[k] : k) },
  );
  return {
    spoken,
    scrolls, view, scroll, content, node, inPage, native, flush,
    focus: (input: unknown) => void (focused = input),
    /** iOS says it will show, and is there; the page's foot goes up with it. */
    setKeyboard: (height: number) => {
      keyboard = height;
      view.foot = FOOT - height;
      const e = { endCoordinates: { height, screenY: FOOT - height } };
      for (const [name, f] of [...listeners]) if (height ? /WillShow|DidShow|DidChangeFrame/.test(name) : /Hide/.test(name)) f(e);
    },
  };
}
const common = (reduced = false, bottom = 0) => ({
  "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
  "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 20, bottom }) },
});

/** A page of Fields at these places on it; `label`: how much of one is above its box. */
function page(t: TestContext, places: Record<string, Place>, options: { os?: string; reduced?: boolean; bottom?: number } = {}) {
  const p = phone(t, options);
  const { data } = appStores(t, new Disk());
  let tree: Tree = [];
  const inputs = new Map<string, any>();
  const lay = (drawn: Tree) => {
    drawn.find((n) => n.type === "ScrollView")!.props.ref.current = p.scroll;
    for (const n of drawn.filter((x) => x.props.accessibilityLabel in places && x.props.onChangeText)) {
      const name = n.props.accessibilityLabel, place = places[name];
      const box = drawn.find((x) => x.type === "View" && x.props.ref && [x.props.children].flat(3).some((c: any) => c?.props?.ref === n.props.ref))!;
      box.props.ref.current ??= p.node(() => ({ top: p.view.top - p.view.offset + place.top - (place.label ?? LABEL), height: place.height + (place.label ?? LABEL) }), p.content);
      n.props.ref.current ??= p.inPage(place, box.props.ref.current);
      inputs.set(name, n.props.ref.current);
    }
  };
  const s = screen("components/ui/index.tsx", data, {
    ...common(options.reduced, options.bottom), "react-native": p.native, "components/ui/Field": DRAWN, "features/KeyboardDone": DRAWN, "features/NumberFields": DRAWN,
    "expo-router": { useNavigation: () => ({ getState: () => undefined, isFocused: () => true, setOptions: () => {} }), usePathname: () => "/x", useRoute: () => ({ key: "x" }), useRouter: () => ({}) },
    "expo-router/react-navigation": { HeaderHeightContext: { value: BAR } },
    "features/V1Frame": { useTitleOnScroll: () => ({}) },
  }, lay);
  const draw = () => {
    const children = Object.keys(places).map((label) => ({ type: s.module.Field, key: label, props: { label, value: "", multiline: true, onChange: () => {} } }));
    tree = s.draw("Screen", { title: "A page", back: true, children });
    p.flush();
  };
  draw();
  const props = () => tree.find((n) => n.type === "ScrollView")!.props;
  const footers = () => tree.find((n) => n.type === "Provider" && typeof n.props.value === "function")!.props.value;
  const settle = () => (p.flush(), p.scrolls.splice(0));
  const tell = (node: unknown) => s.module.RevealContext.value(node);
  return {
    ...p, places, settle, tell,
    keyboard: (height: number) => {
      p.setKeyboard(height);
      draw();
      props().onLayout?.();
      p.flush();
    },
    /**
     * `tapped`: where in the field the finger was. A field that is not the page's own is given as its node. `also`: what
     * the field's own page does on the same event.
     */
    focus: (field: string | object, tapped?: number, reaches = true, also?: () => void) => {
      const own = typeof field === "string", input = own ? inputs.get(field) : field;
      if (tapped !== undefined) props().onTouchStart?.({ target: input, nativeEvent: { locationY: tapped } });
      p.focus(input);
      if (own) tree.find((n) => n.props.accessibilityLabel === field && n.props.onFocus)!.props.onFocus();
      also?.();
      if (reaches) props().onFocus?.({ target: input });
      p.flush();
    },
    /** A button pinned to the page's foot, and the space kept under it. */
    pin: (node: unknown) => (footers()(node), draw()),
    under: () => tree.find((n) => n.type === "View" && n.props.style?.borderTopWidth === 1)?.props.style.paddingBottom,
    touch: (name: string, y: number) => props().onTouchStart?.({ target: inputs.get(name), nativeEvent: { locationY: y } }),
    grow: (name: string, by: number) => {
      places[name].height += by;
      props().onContentSizeChange?.(335, 3000);
      p.flush();
    },
    drag: (to: number) => {
      props().onScrollBeginDrag?.({ nativeEvent: { contentOffset: { y: p.view.offset } } });
      p.view.offset = to;
    },
    relayout: () => (props().onLayout?.(), p.flush()),
    contentChanged: () => (props().onContentSizeChange?.(335, 3000), p.flush()),
    /** Screen's own reveal, as the calculator and a refusal use it. */
    reveal: (node: unknown) => {
      tell(node);
      p.flush();
    },
    /** The field in the window, with its label. */
    at: (name: string) => {
      const { top, height, label = LABEL } = places[name];
      return { top: top - label - p.view.offset, bottom: top + height - p.view.offset };
    },
  };
}
const HEAD = BAR + 8;
const foot = (keyboard = KEYBOARD) => FOOT - keyboard - 8;
const inBand = ({ top, bottom }: { top: number; bottom: number }, keyboard?: number) =>
  assert.ok(top >= HEAD && bottom <= foot(keyboard), `${top} to ${bottom}, not in ${HEAD} to ${foot(keyboard)}`);

test("S-581: a field low on the page comes up over the keyboard with its label; one already in view stays", (t) => {
  const p = page(t, { List: { top: 480, height: 110 }, Name: { top: 200, height: 50 } });
  p.focus("Name");
  p.keyboard(KEYBOARD);
  assert.deepEqual(p.settle(), []);
  p.keyboard(0);
  p.focus("List");
  p.keyboard(KEYBOARD);
  inBand(p.at("List"));
  assert.equal(p.at("List").bottom, foot(), "no further than it has to");
  assert.equal(p.scrolls.at(-1)!.animated, true);
});

test("S-581: a field whose label is under the bar comes down below it", (t) => {
  const p = page(t, { List: { top: 300, height: 50 } });
  p.view.offset = 220;
  p.focus("List", 30);
  p.keyboard(KEYBOARD);
  assert.equal(p.at("List").top, HEAD);
});

test("S-581: focus that moves with the keyboard up brings the next field, with no keyboard event", (t) => {
  const p = page(t, { First: { top: 200, height: 50 }, Second: { top: 700, height: 50 }, Third: { top: 760, height: 50, label: 0 } });
  p.focus("First");
  p.keyboard(KEYBOARD);
  p.focus("Second");
  inBand(p.at("Second"));
  p.focus("Third");
  inBand(p.at("Third"));
  p.focus("First");
  assert.equal(p.at("First").top, HEAD);
});

test("S-581: one too tall shows its first line, or the line tapped where both do not fit", (t) => {
  const p = page(t, { List: { top: 600, height: 900 } });
  p.focus("List");
  p.keyboard(KEYBOARD);
  assert.equal(p.at("List").top + LABEL, HEAD, "no tap: the first line is under the bar");
  // A tap 200 down the field, which the keyboard will cover: the first line and that one fit together.
  p.keyboard(0);
  p.view.offset = 100;
  p.focus("List", 200);
  p.keyboard(KEYBOARD);
  assert.equal(p.at("List").top + LABEL, HEAD);
  // Far down the list, what was tapped stays, over the keyboard.
  p.keyboard(0);
  p.view.offset = 900;
  p.settle();
  p.focus("List", 500);
  assert.deepEqual(p.settle(), [], "in view with no keyboard");
  p.focus("List", 860);
  p.keyboard(KEYBOARD);
  const line = 600 + 860 - p.view.offset;
  assert.ok(line - 17 >= HEAD && line + 17 <= foot(), `the tapped line at ${line}`);
  // Its label is taller than the room left: the box alone.
  const q = page(t, { Weight: { top: 900, height: 50, label: 300 } });
  q.focus("Weight");
  q.keyboard(KEYBOARD);
  inBand({ top: q.at("Weight").top + 300, bottom: q.at("Weight").bottom });
});

test("S-581: a field that grows keeps the line typed on in view; nothing else on the page moves it", (t) => {
  const p = page(t, { List: { top: 300, height: 110 } });
  p.focus("List", 40);
  p.keyboard(KEYBOARD);
  p.settle();
  p.contentChanged();
  assert.deepEqual(p.settle(), []);
  // The focused border is thicker: that is no typing.
  p.grow("List", 2);
  assert.deepEqual(p.settle(), []);
  p.grow("List", 50);
  inBand(p.at("List"));
  // A long paste: its end, where the typing goes on, is over the keyboard.
  p.grow("List", 2000);
  assert.equal(p.at("List").bottom, foot());
  const before = p.view.offset;
  p.grow("List", 25);
  assert.equal(p.view.offset, before + 25);
  // A footer that comes keeps it there too.
  p.view.foot -= 80;
  p.relayout();
  assert.equal(p.view.offset, before + 25 + 80);
  // An untapped field (Next, or opened with the keyboard) is typed in at its end.
  const q = page(t, { List: { top: 300, height: 110 } });
  q.focus("List");
  q.keyboard(KEYBOARD);
  q.grow("List", 2000);
  assert.equal(q.at("List").bottom, foot());
});

/** A Field of so many lines: 110 at least, 18 round the text, and about 20.3 a line of iOS's 17 pt text (not measured). */
const tall = (lines: number) => Math.max(110, 36 + 20.3 * lines);
/** The page's List has its `line` of `lines` between the bar and the keyboard. */
function lineShows(p: ReturnType<typeof page>, lines: number, line: number, how: string) {
  p.grow("List", tall(lines) - p.places.List.height);
  const top = p.places.List.top - p.view.offset + 18 + 20.3 * (line - 1);
  assert.ok(top >= BAR && top + 20.3 <= FOOT - KEYBOARD, `${how}: line ${line} of ${lines} at ${top} to ${top + 20.3}`);
}

test("S-581: the line typed on stays over the keyboard wherever the empty field was tapped", (t) => {
  // In an empty or short field iOS types at the end of the text, not at the finger, and the box grows only once full.
  for (const tap of [undefined, 5, 20, 28, 40, 55, 80, 100]) {
    const pasted = page(t, { List: { top: 480, height: 110 } });
    pasted.focus("List", tap);
    pasted.keyboard(KEYBOARD);
    for (let n = 40; n <= 65; n++) lineShows(pasted, n, n, `pasted, tapped ${tap} down`);
    const typed = page(t, { List: { top: 480, height: 110 } });
    typed.focus("List", tap);
    typed.keyboard(KEYBOARD);
    for (let n = 1; n <= 40; n++) lineShows(typed, n, n, `typed, tapped ${tap} down`);
  }
  // Forty lines pasted after the second of ten, and more typed there.
  const p = page(t, { List: { top: 480, height: tall(10) } });
  p.focus("List", 48);
  p.keyboard(KEYBOARD);
  for (let more = 40; more <= 60; more++) lineShows(p, 10 + more, 2 + more, "in the middle");
});

test("S-581: a finger that scrolls on the field, or tapped it before, does not say where the typing is", (t) => {
  const p = page(t, { List: { top: 300, height: 110 }, Name: { top: 100, height: 50 } });
  p.focus("List", 40);
  p.keyboard(KEYBOARD);
  lineShows(p, 60, 60, "pasted");
  // Away and back with no touch, as VoiceOver does: its first line, not the old tap's.
  p.focus("Name");
  p.focus("List");
  assert.equal(p.at("List").top + LABEL, HEAD);
  lineShows(p, 61, 61, "back in it");
  // Read back up the list, then type on.
  p.touch("List", 900);
  p.drag(700);
  p.settle();
  lineShows(p, 62, 62, "after the scroll");
  // A tap in the list, with the keyboard up, does.
  p.view.offset = 700;
  p.touch("List", 600);
  p.settle();
  p.grow("List", 20);
  assert.deepEqual(p.settle(), []);
});

test("S-581: typing in the middle of a long list does not go to its start or its end", (t) => {
  const p = page(t, { List: { top: 300, height: 1500 } });
  p.view.offset = 700;
  p.focus("List", 600);
  p.keyboard(KEYBOARD);
  p.settle();
  p.grow("List", 25);
  assert.deepEqual(p.settle(), []);
  assert.equal(p.view.offset, 700);
});

test("S-581: a page scrolled away by the finger stays there until the field grows or focus moves", (t) => {
  const p = page(t, { List: { top: 500, height: 110 }, Name: { top: 120, height: 50 } });
  p.focus("List");
  p.keyboard(KEYBOARD);
  p.drag(0);
  p.settle();
  p.relayout();
  p.contentChanged();
  p.keyboard(KEYBOARD + 40);
  assert.deepEqual(p.settle(), []);
  p.grow("List", 25);
  inBand(p.at("List"), KEYBOARD + 40);
  p.drag(400);
  p.focus("Name");
  assert.equal(p.at("Name").top, HEAD);
});

test("S-581: a field in a sheet over the page, in its footer or on another page never moves it", (t) => {
  const p = page(t, { List: { top: 700, height: 110 } });
  const modal = p.node(() => ({ top: 0, height: 0 }), p.content, "RN:ModalHostView");
  const box = p.node(() => ({ top: 0, height: FOOT }), modal);
  // React hands a Modal's events to the page it is written in, and its nodes are the page's; the others' never come.
  p.focus(p.node(() => ({ top: 600, height: 50 }), box));
  p.keyboard(KEYBOARD);
  p.focus(p.node(() => ({ top: 600, height: 50 }), null), undefined, false);
  p.keyboard(KEYBOARD + 40);
  p.contentChanged();
  assert.deepEqual(p.settle(), []);
  // From the page's own field to one in the sheet: the page stays as it is.
  p.focus("List");
  p.settle();
  p.focus(p.node(() => ({ top: 600, height: 50 }), box));
  p.keyboard(KEYBOARD);
  p.keyboard(0);
  assert.deepEqual(p.settle(), []);
});

test("S-581: a field that is gone with its question moves nothing", (t) => {
  const p = page(t, { List: { top: 700, height: 110 } });
  p.focus("List");
  p.keyboard(KEYBOARD);
  p.settle();
  p.focus(null as never, undefined, false);
  Object.assign(p.places.List, { top: 0, height: 0 });
  p.relayout();
  assert.deepEqual(p.settle(), []);
});

test("S-581: what Screen was told to reveal goes first, and the page does not go back to the field after it", (t) => {
  const p = page(t, { List: { top: 900, height: 110 } });
  const notice = { top: 150, height: 60 };
  p.focus("List");
  p.keyboard(KEYBOARD);
  p.reveal(p.inPage(notice));
  const shown = () => notice.top - p.view.offset;
  assert.equal(shown(), HEAD);
  p.keyboard(KEYBOARD + 40);
  assert.equal(shown(), HEAD);
  p.reveal(null);
  p.keyboard(KEYBOARD);
  assert.equal(shown(), HEAD);
  p.grow("List", 25);
  inBand(p.at("List"));
  // The calculator tells Screen from the field's own focus event, before the page hears it: one scroll, not two.
  const q = page(t, { Age: { top: 700, height: 50 }, Weight: { top: 900, height: 50 } });
  const weigh = (name: string) => q.focus(name, undefined, true, () => q.tell(q.inPage(q.places[name])));
  weigh("Age");
  q.keyboard(KEYBOARD);
  q.settle();
  weigh("Weight");
  assert.equal(q.settle().length, 1);
  assert.equal(900 + 50 - q.view.offset, foot());
});

test("S-581: under Reduce Motion the page moves at once; the web and Android do nothing", (t) => {
  const p = page(t, { List: { top: 700, height: 110 } }, { reduced: true });
  p.focus("List");
  p.keyboard(KEYBOARD);
  inBand(p.at("List"));
  assert.ok(p.scrolls.length && p.scrolls.every((s) => !s.animated));
  for (const os of ["web", "android"]) {
    const q = page(t, { List: { top: 700, height: 110 } }, { os });
    q.focus("List", 20);
    q.keyboard(KEYBOARD);
    q.grow("List", 400);
    assert.deepEqual(q.settle(), [], os);
  }
});

/** Start a case as the native sheet: its top at 40, its bar to 112. The Day row is `day` down its content. */
async function captureSheet(t: TestContext, day: Place, options: { os?: string; reduced?: boolean; read?: boolean } = {}) {
  const p = phone(t, options);
  Object.assign(p.view, { top: 112, foot: FOOT });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const note = p.inPage({ top: 80, height: 110 });
  const s = screen("features/capture/CaptureSheet.tsx", data, {
    ...common(options.reduced), "react-native": p.native, "components/ui": DRAWN, "features/CaseEditorSheet": DRAWN, "features/Refused": DRAWN,
    "expo-router": { useIsFocused: () => true, useLocalSearchParams: () => ({}), usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions: () => {} }), useRouter: () => ({ canGoBack: () => true }) },
    "services/useServiceDay": { useServiceDay: () => ({ today: "2026-12-23", date: "2026-12-24", retain: () => {}, pick: () => {} }) },
    "services/captureNote": { captureNote: { get: () => undefined, subscribe: () => () => {}, forget: async () => {} }, stillHolds: () => true },
    "features/capture/readCapture": options.read ? reader : { readCapture: () => undefined },
  }, (tree) => {
    const area = tree.find((n) => n.type === "ScrollView")!;
    if (area.props.ref) area.props.ref.current = p.scroll;
    const row = tree.find((n) => n.type === "View" && n.props.ref && (n.props.children?.props?.label === "Day" || n.props.children?.type === "IdentifierStrip"));
    if (row) row.props.ref.current ??= p.inPage(day);
  });
  let tree: Tree = [];
  const draw = () => {
    tree = s.draw();
    const area = tree.find((n) => n.type === "ScrollView")!.props;
    tree.find((n) => n.type === "SafeAreaView")!.props.onLayout?.({ nativeEvent: { layout: { height: FOOT - 40 } } });
    area.onLayout?.({ nativeEvent: { layout: { y: 72, height: p.view.foot - p.view.top } } });
    return area;
  };
  draw();
  draw();
  return {
    ...p, draw, tree: () => tree,
    type: () => {
      p.focus(note);
      p.setKeyboard(KEYBOARD);
      draw().onContentSizeChange?.(335, 500);
      p.flush();
      p.scrolls.length = 0;
    },
    openDays: () => {
      tree.find((n) => n.type === "Choice" && n.props.label === "When")!.props.onChange("Tomorrow");
      const area = draw();
      p.flush();
      // The sheet hears its content's new height a moment later.
      area.onContentSizeChange?.(335, 900);
      p.flush();
      assert.ok(tree.some((n) => n.type === "Choice" && n.props.label === "Day"), "the Day row is open");
    },
    row: () => ({ top: p.view.top + day.top - p.view.offset, bottom: p.view.top + day.top + day.height - p.view.offset }),
  };
}

test("S-167: the Day row a chip opens on Start a case comes up over the keyboard, whole", async (t) => {
  const p = await captureSheet(t, { top: 330, height: 180 });
  p.type();
  p.openDays();
  const { top, bottom } = p.row();
  assert.ok(top >= 112 && bottom === FOOT - KEYBOARD - 12, `${top} to ${bottom}`);
  assert.ok(p.scrolls.every((s) => s.animated));
  // Too tall at a large text size: from its label on.
  const q = await captureSheet(t, { top: 330, height: 500 }, { reduced: true });
  q.type();
  q.openDays();
  assert.equal(q.row().top, 112 + 12);
  assert.ok(q.scrolls.every((s) => !s.animated));
  // No keyboard: the page is as it was.
  const r = await captureSheet(t, { top: 330, height: 180 });
  r.openDays();
  assert.deepEqual(r.scrolls, []);
});

test("a pinned button stands right above the keyboard, not on the room of the tab bar that the keyboard covers", (t) => {
  const p = page(t, { List: { top: 480, height: 110 } }, { bottom: 131 });
  p.pin("Log a case");
  assert.equal(p.under(), 131);
  p.keyboard(KEYBOARD);
  assert.equal(p.under(), 8);
  p.keyboard(0);
  assert.equal(p.under(), 131);
});

test("with a hardware keyboard only the Done bar comes up, and a pinned button stays clear of the tab bar that is still there", (t) => {
  const p = page(t, { Dose: { top: 480, height: 50 } }, { bottom: 131 });
  p.pin("Log a case");
  // The bar (57 points) is below the page's foot, and the rest of the tab bar's room stays under the button.
  p.keyboard(57);
  assert.equal(p.under(), 131 - 57);
});

test("on iOS a box for long text does not scroll inside itself: it grows, and the page is what scrolls", (t) => {
  const box = (os: string, multiline: boolean) =>
    screen("components/ui/Field.tsx", appStores(t, new Disk()).data, { "react-native": phone(t, { os }).native })
      .draw("Field", { label: "List", value: "", multiline, onChange: () => {} })
      .find((n) => n.props.onChangeText)!.props.scrollEnabled;
  assert.deepEqual([box("ios", true), box("ios", false), box("web", true), box("android", true)], [false, undefined, undefined, undefined]);
});

test("S-619: a case with a name taken out asks for a look, and what to look at comes up over the keyboard and is spoken", async (t) => {
  const p = await captureSheet(t, { top: 520, height: 160 }, { read: true });
  p.tree().find((n) => n.type === "Field")!.props.onChange("lap chole GETA 45 yo ASA 2, attending Dr. Quill");
  p.draw();
  p.type();
  await p.tree().find((n) => n.props.title === "Start the case" || n.props.title === "Build case")!.props.action();
  p.draw();
  p.draw().onContentSizeChange?.(335, 900);
  p.flush();
  assert.ok(p.tree().some((n) => n.props.title === "Looks right"));
  const { top, bottom } = p.row();
  assert.ok(top >= 112 && bottom <= FOOT - KEYBOARD, `${top} to ${bottom}`);
  assert.equal(p.spoken.at(-1), "Removed before saving: 1 name. Check what is left.");
});

test("S-578: Show me brings ACGME's page up from below the match card, each time it is tapped, and then lets go of it", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const told: unknown[] = [];
  const s = screen("features/Refused.tsx", appStores(t, new Disk()).data, { "components/ui": { useRevealInScreen: () => tell } }, (tree) => {
    tree.find((n) => n.type === "View")!.props.ref.current = "ACGME's page";
  });
  function tell(node: unknown) {
    told.push(node);
  }
  const show = (ask: number) => {
    s.draw("ShownOnAsk", { ask, children: "page" });
    t.mock.timers.tick(500);
    return told.splice(0).filter((n, i, all) => i === 0 || n !== all[i - 1]);
  };
  assert.deepEqual([show(0), show(1), show(1)], [[], ["ACGME's page", null], []]);
  assert.deepEqual(show(2).slice(-2), ["ACGME's page", null], "again at the next tap");
  const file = fileText("app/file/[id].tsx").replace(/\s+/g, " ");
  assert.match(file, /onShowMe=\{\(row\) => \{ setShowPage\(true\); setAsked\(asked \+ 1\);/);
  assert.match(file, /<ShownOnAsk ask=\{asked\}> <AcgmeTab /);
});

test("S-619: what was taken out comes into view with the keyboard down too", async (t) => {
  const p = await captureSheet(t, { top: 520, height: 160 }, { read: true });
  p.tree().find((n) => n.type === "Field")!.props.onChange("lap chole GETA 45 yo ASA 2, attending Dr. Quill");
  p.draw().onContentSizeChange?.(335, 500);
  p.flush();
  assert.deepEqual(p.scrolls, []);
  await p.tree().find((n) => n.props.title === "Start the case" || n.props.title === "Build case")!.props.action();
  p.draw();
  p.draw().onContentSizeChange?.(335, 900);
  p.flush();
  const { top, bottom } = p.row();
  assert.ok(top >= 112 && bottom <= FOOT, `${top} to ${bottom}, the sheet's foot at ${FOOT}`);
});

test("S-578: the second tap of a bounce on Show me does nothing, as the page has moved under the finger", (t) => {
  const s = screen("features/Refused.tsx", appStores(t, new Disk()).data, { "components/ui": { useRevealInScreen: () => () => {} } }, true);
  s.draw("ShownOnAsk", { ask: 0, children: "page" });
  assert.equal(spot.down(180, 400), false);
  s.draw("ShownOnAsk", { ask: 1, children: "page" });
  assert.equal(spot.down(180, 400), true);
  assert.equal(spot.down(180, 500), false, "a tap anywhere else counts");
});
