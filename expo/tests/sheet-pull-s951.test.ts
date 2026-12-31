/**
 * S-951, S-940: a finger pulls every sheet of the app down. The sheet that is drawn over a page (a case's tools, the log sheet, About
 * this result) was a clear window over the whole screen, which iOS lets nobody drag: it is iOS's own page sheet now.
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { spot } from "../utils/tapGuard";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";

const MODULES = {
  "features/AppLock": { GuardedModal: "GuardedModal", GuardedSheet: "GuardedSheet" },
  "components/ui/Txt": { capAt: () => ({}), largeContent: () => ({}), BAR_CAP_MARK: {}, Txt: "Txt" },
  "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.35 },
  "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
  "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
};
type Props = Record<string, unknown>;

function sheet(t: TestContext, props: Props, modules: Record<string, object> = {}) {
  const s = screen("features/CaseEditorSheet.tsx", appStores(t, new Disk()).data, { ...MODULES, ...modules });
  let closed = 0;
  const draw = (more: Props = {}) => s.draw("CaseEditorSheet", { title: "STOP-BANG", dirty: false, onCancel: () => void closed++, children: "Snoring", ...props, ...more });
  const modal = (more?: Props) => draw(more).find((n) => n.type === "GuardedModal")!.props;
  /**
   * What iOS does with a finger that goes down on a presented sheet, from RCTModalHostViewComponentView.mm of React Native 0.88: a window
   * over the whole screen does not move; one that may go goes, and one that may not springs back. Both ask by onRequestClose.
   */
  const pull = (more?: Props) => {
    const m = modal(more);
    if (m.transparent || m.presentationStyle !== "pageSheet") return "nothing moved";
    m.onRequestClose();
    return m.allowSwipeDismissal ? "went down" : "sprang back";
  };
  const asks = (more?: Props) => draw(more).some((n) => /Discard your changes\?/.test(textIn(n)));
  return { draw, modal, pull, asks, closed: () => closed };
}

test("S-951: a tool over a case goes down under a finger, and closes as Close does", (t) => {
  const s = sheet(t, { closeLabel: "Close" });
  assert.equal(s.pull(), "went down");
  assert.equal(s.closed(), 1);
  assert.equal(s.asks(), false);
});

test("S-951: what is typed is never lost without a question; a second pull leaves the question, and Discard closes", (t) => {
  const s = sheet(t, { dirty: true });
  assert.equal(s.pull(), "sprang back");
  assert.equal(s.closed(), 0);
  assert.equal(s.asks(), true);
  assert.equal(s.pull(), "sprang back");
  assert.equal(s.asks(), true, "a pull is not Keep editing");
  assert.equal(s.closed(), 0);
  s.draw().find((n) => n.props.title === "Discard")!.props.onPress();
  assert.equal(s.closed(), 1);
});

test("S-951: the question outlives the words it was asked about, and a save that runs keeps the sheet", (t) => {
  const s = sheet(t, { dirty: true });
  s.pull();
  assert.equal(s.pull({ dirty: false }), "sprang back", "the words were taken out again while it asks");
  const busy = sheet(t, { busy: true });
  assert.equal(busy.pull(), "sprang back");
  assert.equal(busy.closed(), 0);
  assert.equal(busy.asks(), false);
});

test("S-951: the first run's way out by a pull is its own, never Skip", (t) => {
  let away = 0;
  const s = sheet(t, { onEscape: () => void away++ });
  assert.equal(s.pull(), "went down");
  assert.deepEqual([away, s.closed()], [1, 0]);
});

test("S-951: the sheet has the bar that says so, its row clear of it, and nothing of the drawn sheet's strip or veil", (t) => {
  const tree = sheet(t, {}).draw();
  assert.ok(tree.some((n) => n.type === "SheetGrabber"));
  assert.ok(!tree.some((n) => n.type === "SheetEdge"));
  assert.ok(!JSON.stringify(tree.map((n) => n.props.style)).includes("rgba(12,18,32,0.55)"), "iOS dims the page itself");
  const grab = screen("features/SheetFooter.tsx", appStores(t, new Disk()).data).draw("SheetGrabber")[0].props;
  assert.deepEqual([grab.pointerEvents, grab.accessibilityElementsHidden, grab.style.top + grab.style.height], ["none", true, 10]);
  assert.ok(tree.some((n) => n.props.style?.paddingTop === 16), "keyboard-reveal-s138.test.ts: 6 pt clear of it");
});

test("S-951: the keyboard's room is reckoned from the sheet's own top", (t) => {
  const s = sheet(t, {});
  const keys = () => s.draw().find((n) => n.type === "KeyboardAvoidingView")!.props;
  assert.deepEqual([keys().keyboardVerticalOffset, keys().style.marginBottom], [0, 1], "S-328: before iOS says how high the sheet is");
  s.draw().find((n) => n.type === "SafeAreaView")!.props.onLayout({ nativeEvent: { layout: { height: 629 } } });
  assert.deepEqual([keys().keyboardVerticalOffset, keys().style.marginBottom], [667 - 629, 0]);
});

test("S-951: a browser and Android keep the sheet they had", (t) => {
  const m = sheet(t, {}, { "features/useSheetRoute": { sheetIsPage: () => false } });
  const modal = m.modal();
  assert.deepEqual([modal.transparent, modal.presentationStyle, modal.allowSwipeDismissal, modal.backdropColor], [true, undefined, false, undefined]);
  assert.ok(!m.draw().some((n) => n.type === "SheetGrabber"));
  assert.ok(m.draw().some((n) => n.props.style?.backgroundColor === "rgba(12,18,32,0.55)"));
  modal.onRequestClose();
  assert.equal(m.closed(), 1, "Android's Back and a browser's Escape");
});

test("S-951: a double tap is told by its place on the screen, so the sheet that came up between its two does not hide it", (t) => {
  const guard = screen("features/useBounceGuard.ts", appStores(t, new Disk()).data).module.useBounceGuard();
  const touch = (pageY: number, screenY: number) =>
    guard.onStartShouldSetResponderCapture({ nativeEvent: { pageX: 200, pageY, screenX: 200, screenY, touches: [{}] } });
  touch(500, 500);
  spot.changed();
  touch(438, 500);
  assert.equal(spot.refused(), true, "the sheet starts 62 pt down, and React Native counts from its top");
  touch(500, 562);
  assert.equal(spot.refused(), false, "another place, though React Native gives it the first one's number");
});

test("S-940: there is no window of the app but the one sheet and the picture of a block", () => {
  const root = resolve(__dirname, "..");
  const files = ["app", "components", "features"].flatMap((d) =>
    readdirSync(resolve(root, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${d}/${f}`),
  );
  const own = files.filter((f) => /<(Guarded)?Modal\b/.test(fileText(f)));
  // The picture fills the screen on black and is dragged itself once it is zoomed (T-C3.6d: it stays as it is).
  assert.deepEqual(own.sort(), ["features/AppLock.tsx", "features/BlockImages.tsx", "features/CaseEditorSheet.tsx"]);
});

test("S-940: Start a case with nothing typed goes down without a question, a day chosen or not; with a word typed it asks", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  for (const mode of [undefined, "log"]) {
    let date = mode === "log" ? "2026-12-22" : "2026-12-23";
    const s = screen("features/capture/CaptureSheet.tsx", data, {
      "expo-router": { useLocalSearchParams: () => ({ mode }), useRouter: () => ({ push() {}, replace() {}, back() {}, canGoBack: () => true }), useIsFocused: () => true },
      "services/useServiceDay": { useServiceDay: () => ({ today: "2026-12-22", date, retain() {}, pick: (d: string) => void (date = d) }) },
      "services/caseBuild": { buildInBackground() {} },
    }, true);
    const sheetProps = () => s.draw().find((n) => n.type === "CaseEditorSheet")!.props;
    s.draw();
    const guards = () => {
      const { nativeSheet, dirty, guard = dirty } = sheetProps();
      return [nativeSheet, dirty, guard];
    };
    assert.deepEqual(guards(), [true, false, false], `${mode}: as it opens`);
    date = "2026-12-21";
    assert.deepEqual(guards(), [true, false, false], `${mode}: another day, no words`);
    s.draw().find((n) => n.type === "Field")!.props.onChange("lap chole");
    assert.deepEqual(guards(), [true, true, true], `${mode}: words`);
    s.draw().find((n) => n.type === "Field")!.props.onChange("  ");
    assert.deepEqual(guards(), [true, false, false], `${mode}: taken out again`);
  }
});

test("S-940: every way to Start a case opens the sheet itself, never the old address that is replaced by it on the way", () => {
  const root = resolve(__dirname, "..");
  for (const d of ["app", "components", "features"])
    for (const f of readdirSync(resolve(root, d), { recursive: true, encoding: "utf8" }).filter((x) => /\.tsx?$/.test(x)))
      assert.doesNotMatch(fileText(`${d}/${f}`), /(push|navigate|replace)\([^)]*"\/case\/new"/, `${d}/${f}`);
  assert.match(fileText("app/case/new.tsx"), /<Redirect href="\/capture" \/>/, "a link to it still opens the sheet");
});
