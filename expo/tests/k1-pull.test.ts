/**
 * K1, 31 Dec 2026, seen on the simulator: one pull closes a sheet whose keyboard is up (S-940), Start a case is as dim as the OR tab it
 * was opened from, a tool's sheet runs to the edge of the phone and comes back where it was, and Start a case fits an iPhone SE.
 * Synthetic data only.
 */
import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { openedFromOr } from "../components/shell/orOrigin";
import { orDim, palettes } from "../constants/theme";
import { focusScrollY } from "../content/editorLayout";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, nodes, screen, textSize } from "./helpers/screen";
import { fileText } from "./helpers/source";

type Props = Record<string, unknown>;
const STRIP = 34;
const MODULES = {
  "features/AppLock": { GuardedModal: "GuardedModal", GuardedSheet: "GuardedSheet" },
  "components/ui/Txt": { capAt: () => ({}), largeContent: () => ({}), BAR_CAP_MARK: {}, Txt: "Txt" },
  "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.35 },
  "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
  "expo-router": { useRouter: () => ({ push() {}, dismissTo() {}, canGoBack: () => true }), useIsFocused: () => true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
  "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: STRIP, left: 0, right: 0 }) },
};
function sheet(t: TestContext, props: Props = {}, modules: Record<string, object> = {}) {
  const s = screen("features/CaseEditorSheet.tsx", appStores(t, new Disk()).data, { ...MODULES, ...modules });
  const draw = (more: Props = {}) => s.draw("CaseEditorSheet", { title: "STOP-BANG", dirty: false, onCancel() {}, children: "Snoring", ...props, ...more });
  return { draw, scroll: (more?: Props) => draw(more).find((n) => n.type === "ScrollView")!.props };
}

/**
 * Measured on an iPhone 17 Pro (iOS 26.2, run e1): with the keyboard up and "interactive", iOS gave 0 of 2 first pulls in the content to
 * the sheet, with "on-drag" 2 of 2.
 */
const firstPullCloses = (mode: string) => mode !== "interactive";

for (const nativeSheet of [true, false])
  test(`S-940, ${nativeSheet ? "Start a case" : "a drawn sheet"}: one pull in the content closes it with the keyboard up and nothing typed; with something typed the keyboard goes first`, (t) => {
    const s = sheet(t, { nativeSheet });
    assert.ok(firstPullCloses(s.scroll().keyboardDismissMode));
    assert.equal(s.scroll({ dirty: true }).keyboardDismissMode, "interactive", "it asks at the pull after");
    assert.equal(s.scroll({ typed: true }).keyboardDismissMode, "interactive", "a tool with a number typed asks nothing as it closes");
    assert.equal(s.scroll({ dirty: false }).keyboardDismissMode, "on-drag", "taken out again");
  });

test("S-940: Start a case, What they prefer and Your plan as a text hold nothing typed as they open", () => {
  for (const [file, dirty] of [
    ["features/capture/CaptureSheet.tsx", "dirty={!!text.trim()}"],
    ["features/attending/AskAfterLog.tsx", "dirty={!!text.trim()}"],
    ["features/attending/MessageAttending.tsx", "dirty={text !== built}"],
  ]) {
    assert.ok(fileText(file).includes(dirty), file);
    assert.doesNotMatch(fileText(file), /\btyped=/, file);
  }
});

const margin = (tree: ReturnType<ReturnType<typeof sheet>["draw"]>) => tree.find((n) => n.props.accessibilityViewIsModal)!.props.style.marginBottom;

test("K1: what a tool's sheet holds runs on to the edge of the phone, with the home bar's strip at its end", (t) => {
  const s = sheet(t);
  assert.equal(margin(s.draw()), -STRIP);
  assert.equal(s.scroll().contentContainerStyle.paddingBottom, 12 + STRIP, "the last row still ends over the strip");
});

test("K1: over a footer, a message and the way down to a footer it ends where they begin, and a browser's sheet is as it was", (t) => {
  const s = sheet(t);
  for (const more of [{ actions: "Log case" }, { toast: "Saved", actions: "Log case", seenTo: 2000 }, { actions: "Log case", seenTo: 2000, below: "Log case is below" }]) {
    assert.ok(margin(s.draw(more)) === 0, Object.keys(more).join());
    assert.equal(s.scroll(more).contentContainerStyle.paddingBottom, 12);
  }
  const web = sheet(t, {}, { "features/useSheetRoute": { sheetIsPage: () => false } });
  assert.ok(margin(web.draw()) === 0);
  assert.equal(web.scroll().contentContainerStyle.paddingBottom, 12);
});

test("K1: a sheet that was covered comes back where it was; a new one is at its top, and so is the question", (t) => {
  const s = sheet(t);
  const place = () => s.draw().find((n) => n.type === "SamePlace")!.props;
  assert.equal(place().at.current, 0);
  s.scroll().onScroll({ nativeEvent: { contentOffset: { y: 430 } } });
  assert.deepEqual([place().at.current, place().asks], [430, false]);
  // Inside the scroll view it ran before there was a view to scroll, and did nothing (run sw2, iPhone 17 Pro).
  const scroll = s.draw().find((n) => n.type === "ScrollView")!;
  assert.ok(!nodes(scroll.props.children, (_part, props) => (props as Props).children).some((n) => n.type === "SamePlace"));
  // A sheet that is a page of its own is covered too, and the keyboard's own reckoning goes on from where it was.
  const page = sheet(t, { nativeSheet: true });
  page.scroll().onScroll({ nativeEvent: { contentOffset: { y: 200 } } });
  const same = page.draw().find((n) => n.type === "SamePlace")?.props;
  assert.deepEqual([same?.at.current, same?.asks], [200, false]);
  assert.equal(same!.scroll, page.draw().find((n) => n.type === "ScrollView")!.props.ref ?? same!.scroll);
  const { data } = appStores(t, new Disk());
  const went = (asks: boolean, y: number) => {
    const to: object[] = [];
    screen("features/SheetFooter.tsx", data, {}, () => {}).draw("SamePlace", { scroll: { current: { scrollTo: (o: object) => to.push(o) } }, at: { current: y }, asks });
    return to;
  };
  assert.deepEqual(went(false, 430), [{ y: 430, animated: false }]);
  assert.deepEqual(went(false, 0), []);
  assert.deepEqual(went(true, 430), [], "Discard your changes? is read from its first line");
});

const over = (tab: string, page?: string) => ({
  index: page ? 2 : 1,
  routes: [{ name: "(tabs)", state: { index: 1, routes: [{ name: "today" }, { name: tab }] } }, ...(page ? [{ name: page }] : []), { name: "capture" }],
});

test("K1: Start a case opened from the dimmed OR tab is dim, its clock and the tab bar too; from elsewhere it follows the theme", (t) => {
  assert.equal(openedFromOr(over("or"), "capture"), true);
  for (const state of [over("plan"), over("today"), over("or", "case/[id]"), { routes: [{ name: "capture" }] }]) assert.equal(openedFromOr(state, "capture"), false);
  assert.match(fileText("app/capture.tsx"), /<OrOriginPalette screen="capture">\s*<CaptureSheet \/>\s*<\/OrOriginPalette>/);
  const { data } = appStores(t, new Disk());
  const chrome = (path: string, state: object, setting = "on") =>
    screen("components/shell/orChrome.ts", data, {
      "expo-router": { usePathname: () => path, useRootNavigationState: () => state },
      "components/shell/orOrigin": DRAWN,
      "components/ui/theme": { useTheme: () => palettes.light },
      "services/data": { usePreference: (key: string) => (key === "orDim" ? setting : "standard") },
    }).module.useOrChrome().chrome;
  assert.equal(chrome("/capture", over("or")), orDim);
  assert.equal(chrome("/or", { routes: over("or").routes.slice(0, 1) }), orDim);
  assert.equal(chrome("/capture", over("plan")), palettes.light);
  assert.equal(chrome("/capture", over("or"), "off"), palettes.light);
  assert.equal(chrome("/case/c1", over("or", "case/[id]")), palettes.light, "the sheet has gone from the front");
});

test("K1: Start a case fits an iPhone SE: one line in the empty box, and at the accessibility sizes an example of one line", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const was = { ...textSize };
  t.after(() => void Object.assign(textSize, was));
  const field = (height: number, scale: number) => {
    Object.assign(textSize, { height, scale });
    const s = screen("features/capture/CaptureSheet.tsx", data, {
      "components/ui/Field": DRAWN,
      "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({ canGoBack: () => true }), useIsFocused: () => true },
      "services/caseBuild": { buildInBackground() {} },
    }, true);
    t.after(s.close);
    return s.draw().find((n) => n.type === "Field")!.props;
  };
  assert.deepEqual([field(667, 1).snug, field(667, 1).placeholder], [true, "Try “lap chole”."]);
  assert.equal(field(874, 1).snug, false);
  assert.equal(field(667, 3.571).placeholder, "“lap chole”");
  // Run mbig (SE, largest text): the area is 303 pt high, the box began 174 down it and was 175 high with its example on two lines.
  const reveal = (fieldHeight: number) => focusScrollY({ fieldY: 174, fieldHeight, scrollY: 0, viewportHeight: 303, maxScrollY: 900, margin: 12 });
  assert.equal(reveal(175), 58, "the label's first line was out of view");
  assert.equal(reveal(108), null);
});
