/**
 * S-247: closed, an iPhone Duo keeps its camera, clock, Back and tab bar in a strip down the right side of the window, so
 * the right safe-area inset is about 80 pt; opening the phone resizes the window while Gas runs. What drew over the whole
 * window ran under the strip, and React Native keeps a flexBasis given in percent as it was before the phone folded.
 * S-667: the first v1.0.0 screen of its stack had no Back on any iPhone.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { keptPlace } from "../utils/keptPlace";
import { screen } from "./helpers/screen";

const root = join(__dirname, "..");
const STRIP = { top: 47, right: 80, bottom: 0, left: 0 };
const window = { width: 466, height: 678, fontScale: 1 };
const data = {} as Parameters<typeof screen>[1];

/** The v1 stack's own options for one of its screens, as the stack asks for them. */
function v1Bar(at: number, canGoBack = true, os = "ios") {
  const went: string[] = [];
  const layout = screen("app/appstore/_layout.tsx", data, {
    "react-native": { Platform: { OS: os }, View: "View" },
    "react-native-safe-area-context": { useSafeAreaInsets: () => STRIP },
    "components/ui/StackPlace": { useFirstPage: () => "first" },
    "expo-router": {
      Stack: Object.assign(() => null, { Screen: "Screen" }),
      useRouter: () => ({ canGoBack: () => canGoBack, back: () => went.push("back"), replace: (to: string) => went.push(to) }),
    },
  });
  // The stack is drawn as a part of the page: its props are read here.
  const palette = layout.module.default();
  const stack = palette.props.children.type();
  const routes = [{ key: "first" }, { key: "second" }];
  const options = stack.props.screenOptions({ route: routes[at] });
  return { options, went };
}

test("S-667: the first v1.0.0 screen of its stack has Gas's own Back, which steps back or opens the start; the next has iOS's", () => {
  const first = v1Bar(0);
  const back = first.options.headerLeft();
  assert.equal(back.type, "BarBack");
  back.props.onPress();
  assert.deepEqual(first.went, ["back"]);
  const link = v1Bar(0, false);
  link.options.headerLeft().props.onPress();
  assert.deepEqual(link.went, ["/"], "opened by a link, with nothing under it");
  assert.equal(v1Bar(1).options.headerLeft, undefined, "iOS draws Back there");
  const web = v1Bar(0, false, "web");
  web.options.headerLeft().props.onPress();
  assert.deepEqual(web.went, ["/"], "a page opened by its address on the web");
});

test("S-247: the v1.0.0 stack keeps its screens clear of the strip", () => {
  const { contentStyle } = v1Bar(0).options;
  assert.equal(contentStyle.paddingRight, 80);
  assert.equal(contentStyle.paddingLeft, 0);
});

test("S-247: the page is the window less its side insets, and the whole window where no provider stands above", () => {
  const width = (insets: object | null) =>
    screen("components/ui/usePageWidth.ts", data, {
      "react-native": { useWindowDimensions: () => window },
      "react-native-safe-area-context": { SafeAreaInsetsContext: { value: insets } },
    }).module.usePageWidth();
  assert.equal(width(STRIP), 386);
  assert.equal(width({ ...STRIP, left: 10 }), 376);
  assert.equal(width({ ...STRIP, right: 0 }), 466);
  assert.equal(width(null), 466);
});

const uncommented = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const files = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : [],
  );

test("S-247: no part of a page takes a percent flexBasis on the phone; a width or minWidth follows the fold", () => {
  const found = ["app", "components", "features"].flatMap(files).flatMap((f) =>
    uncommented(readFileSync(join(root, f), "utf8"))
      .split("\n")
      .filter((l) => /flexBasis:[^,}]*%/.test(l))
      .map((l) => `${f}: ${l.trim()}`),
  );
  assert.deepEqual(found, ["app/appstore/calculators.tsx: flexBasis: Platform.OS === 'web' ? '22%' : 'auto',"], "the web works it out anew");
});

test("S-247: the crash page and the lock cover stand clear of the strip", () => {
  for (const f of ["features/SafetyNet.tsx", "features/AppLock.tsx"]) {
    const src = readFileSync(join(root, f), "utf8");
    assert.match(src, /paddingLeft: insets\.left \+ /, f);
    assert.match(src, /paddingRight: insets\.right \+ /, f);
  }
});

test("S-668: a page that changes width keeps the reader's place, and never stands past its end", () => {
  const closed = { y: 2400, view: 545, width: 386, height: 3000 };
  // Opened, malignant hyperthermia was shorter than the scroll it was read at: blank.
  assert.equal(keptPlace(closed, { width: 870, height: 1800 }), 1255, "the end of the page");
  assert.equal(keptPlace({ ...closed, y: 1000 }, { width: 870, height: 1800 }), 600, "the same part of it");
  assert.equal(keptPlace({ y: 600, view: 545, width: 870, height: 1800 }, { width: 386, height: 3000 }), 1000, "and back");
  assert.equal(keptPlace(closed, { width: 870, height: 400 }), 0, "a page that now fits is at its top");
  assert.equal(keptPlace(closed, { width: 386, height: 1800 }), 2400, "same width: iOS keeps it, as before");
  assert.equal(keptPlace({ ...closed, y: -40 }, { width: 870, height: 1800 }), -40, "pulled down to refresh");
  assert.equal(keptPlace({ ...closed, y: 2455 + 83 }, { width: 870, height: 1800 }), 1255 + 83, "read at the very end, its last lines stay above the bars");
  assert.equal(keptPlace({ ...closed, y: 1000 }, { width: 870, height: 1800 }, true), 1000, "a page iOS holds steady is left to it");
  assert.equal(keptPlace(closed, { width: 870, height: 1800 }, true), 1255, "but never past its end");
  assert.equal(keptPlace({ y: 0, view: 0, width: 0, height: 0 }, { width: 386, height: 3000 }), 0, "first layout");
});

test("S-668: the shared scroll view moves the page on a fold, once, and still tells the page what it asked to hear", () => {
  const moved: object[] = [], heard: string[] = [];
  const draw = (props: object, os = "ios") =>
    screen("components/ui/ScrollView.tsx", data, { "react-native": { Platform: { OS: os }, ScrollView: "ScrollView" } }).draw("ScrollView", props)[0].props;
  const ref = { current: null as unknown };
  const p = draw({ ref, onScroll: () => heard.push("scroll"), onLayout: () => heard.push("layout"), onContentSizeChange: () => heard.push("size") });
  const node = { scrollTo: (to: object) => moved.push(to) };
  p.ref(node);
  assert.equal(ref.current, node, "the page's own ref is the scroll view");
  p.onLayout({ nativeEvent: { layout: { height: 545 } } });
  p.onContentSizeChange(386, 3000);
  p.onScroll({ nativeEvent: { contentOffset: { y: 2400 } } });
  p.onContentSizeChange(386, 3100);
  assert.deepEqual(moved, [], "a page that only grows is not moved");
  p.onContentSizeChange(870, 1860);
  assert.deepEqual(moved, [{ y: 1315, animated: false }]);
  assert.deepEqual(heard, ["layout", "size", "scroll", "size", "size"]);
  for (const plain of [draw({}, "web"), draw({ horizontal: true })])
    assert.equal(plain.onContentSizeChange, undefined);
});

test("S-668: every page and sheet that scrolls down uses it", () => {
  // The crash page leans on nothing of Gas's; a picture is zoomed in its own scroll view; the rest are rows of chips.
  const own = ["app/appstore/calculators.tsx", "components/ui/ScrollView.tsx", "features/BlockImages.tsx", "features/SafetyNet.tsx", "features/log/Shortcuts.tsx"];
  const found = ["app", "components", "features"].flatMap(files).filter((f) =>
    [...readFileSync(join(root, f), "utf8").matchAll(/import \{([^}]*)\} from ["']react-native["']/g)].some((m) => /(?<!type )\b(ScrollView|FlatList|SectionList)\b/.test(m[1])),
  );
  assert.deepEqual(found.sort(), own.sort());
  for (const f of ["app/appstore/calculators.tsx", "features/log/Shortcuts.tsx"])
    for (const tag of readFileSync(join(root, f), "utf8").matchAll(/<ScrollView\s+(\w+)/g)) assert.equal(tag[1], "horizontal", f);
});
