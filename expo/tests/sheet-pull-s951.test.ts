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

const worded = (tree: ReturnType<ReturnType<typeof screen>["draw"]>, words: string) => tree.find((n) => n.props.onPress && (n.props.title === words || textIn(n) === words))!.props;
/** What the root view does with a finger that comes down there; true when that touch does nothing. */
const finger = (x: number, y: number) => spot.down(x, y);

test("S-951, S-873: Crisis under the place a drawn sheet was pulled from is never refused; a second tap on Close still is", (t) => {
  for (const [how, dirty] of [["went down", false], ["sprang back", true]] as const) {
    const s = sheet(t, { dirty });
    finger(340, 80);
    assert.equal(s.pull(), how);
    // The owner closes it: what stands there now has changed (components/ui/useLeaveGuard.ts, the page's own path).
    spot.changed();
    assert.equal(finger(345, 85), false, how);
  }
  const s = sheet(t, { closeLabel: "Close" });
  const close = worded(s.draw(), "Close");
  finger(340, 80);
  close.onPress();
  assert.equal(s.closed(), 1);
  assert.equal(finger(345, 85), true, "the second tap of a double one");
});

test("S-951, S-873: nor under a sheet of iOS's own that is pulled away, also when the sheet is tapped as it slides; Close still guards", (t) => {
  const told = new Map<string, (e: object) => void>();
  let path = "/capture";
  const router = { useNavigation: () => ({ setOptions() {}, isFocused: () => path === "/capture", addListener: (type: string, f: (e: object) => void) => (told.set(type, f), () => void told.delete(type)) }), usePathname: () => path };
  const page = screen("features/useSheetGesture.ts", appStores(t, new Disk()).data, { "expo-router": router }, () => {});
  const root = screen("features/useBounceGuard.ts", appStores(t, new Disk()).data, { "expo-router": router }, () => {});
  page.module.Sheet = function Sheet() {
    page.module.useSheetGesture(true, false);
    return null;
  };
  root.module.Root = function Root() {
    root.module.useBounceGuard();
    return null;
  };
  const open = () => {
    path = "/capture";
    root.draw("Root");
    page.draw("Sheet");
  };
  const slides = (closing: boolean) => told.get("transitionStart")!({ data: { closing } });
  /** The router drops the page. */
  const gone = () => {
    path = "/today";
    root.draw("Root");
  };
  open();
  finger(340, 80);
  slides(true);
  gone();
  assert.equal(finger(345, 85), false, "Crisis at once");
  open();
  finger(200, 300);
  slides(true);
  finger(340, 80);
  gone();
  assert.equal(finger(345, 85), false, "a first tap on Crisis fell on the sheet that still slid over it");
  // A button lets the page go first, so its slide is told to nobody.
  open();
  finger(340, 80);
  page.close();
  gone();
  assert.equal(finger(345, 85), true, "the second tap on Close");
});

test("S-951: a pull that iOS gave back leaves the guard as it was for the next tap", (t) => {
  void t;
  finger(200, 300);
  spot.pulled(true);
  spot.stays();
  finger(340, 80);
  spot.turned();
  assert.equal(finger(345, 85), true);
  finger(10, 600);
  spot.pulled(true);
  spot.turned();
  finger(340, 80);
  spot.turned();
  assert.equal(finger(345, 85), true, "one pull excuses one change of page");
});

/** A sheet that is a page (/capture), its stack and the root view, with a clock. What the stack tells is read in RNSScreen.mm. */
function pageSheet(t: TestContext) {
  const told = new Map<string, (e: object) => void>();
  const router = { path: "/today", at: 10_000 };
  t.mock.method(performance, "now", () => router.at);
  const parts = {
    "expo-router": {
      useNavigation: () => ({ setOptions() {}, isFocused: () => router.path === "/capture", addListener: (type: string, f: (e: object) => void) => (told.set(type, f), () => void told.delete(type)) }),
      usePathname: () => router.path,
    },
  };
  const page = screen("features/useSheetGesture.ts", appStores(t, new Disk()).data, parts, () => {});
  const root = screen("features/useBounceGuard.ts", appStores(t, new Disk()).data, parts, () => {});
  page.module.Sheet = function Sheet() {
    page.module.useSheetGesture(true, false);
    return null;
  };
  root.module.Root = function Root() {
    root.module.useBounceGuard();
    return null;
  };
  const go = (path: string) => {
    router.path = path;
    root.draw("Root");
  };
  return {
    go,
    wait: (ms: number) => void (router.at += ms),
    open: () => (go("/capture"), page.draw("Sheet")),
    /** Told to a page that is still there: as a drag begins, and as another page covers it or goes again. */
    slides: (closing: boolean) => told.get("transitionStart")?.({ data: { closing } }),
    givenBack: () => told.get("gestureCancel")?.({}),
    /** Close: the router lets the page go, and nobody is left to be told. */
    close: () => (page.close(), go("/today")),
  };
}

test("S-951, S-873: however long the finger drags, no press on Crisis is refused after it, also one that first met the sliding sheet", (t) => {
  const s = pageSheet(t);
  for (let drag = 0; drag <= 5_000; drag += 100)
    for (let press = 0; press <= 400; press += 100)
      for (const next of [50, 200, 450]) {
        s.open();
        s.wait(5_000);
        finger(340, 80);
        s.wait(20);
        s.slides(true);
        s.wait(drag + press);
        assert.equal(finger(342, 82), false);
        s.wait(450 - press);
        s.go("/today");
        s.wait(next);
        assert.equal(finger(345, 85), false, `drag ${drag} ms, pressed ${press} ms into the slide, again ${next} ms after it`);
      }
});

test("S-951: a pull that iOS gives back, and a page over the sheet, leave a double tap guarded", (t) => {
  const s = pageSheet(t);
  const twice = (leave: () => void) => {
    finger(340, 80);
    leave();
    s.wait(120);
    return finger(345, 85);
  };
  s.open();
  finger(200, 100);
  s.slides(true);
  s.wait(300);
  s.givenBack();
  s.wait(300);
  assert.equal(twice(s.close), true, "Close, soon after a pull that was given back");
  s.open();
  s.wait(5_000);
  // Crisis on the sheet: the router is there first, then iOS tells the sheet that it goes under.
  assert.equal(twice(() => (s.go("/or/crisis"), s.slides(true))), true, "Crisis on the sheet");
  s.wait(5_000);
  assert.equal(twice(() => (s.go("/capture"), s.slides(false))), true, "Back to the sheet");
});

/** The sheet with effects and a clock, as React runs it. `iOS`: what it does with a finger, by what it was told as the finger is lifted. */
function late(t: TestContext, first: Props = {}) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let props: Props = { title: "STOP-BANG", dirty: false, busy: false, children: "Snoring", ...first };
  let closed = 0;
  const s = screen("features/CaseEditorSheet.tsx", appStores(t, new Disk()).data, { ...MODULES, "components/ui/useReducedMotion": { useReducedMotion: () => true } }, () => {});
  t.after(() => s.close());
  const draw = () => {
    s.draw("CaseEditorSheet", { ...props, onCancel: () => void closed++ });
    return s.draw("CaseEditorSheet", { ...props, onCancel: () => void closed++ });
  };
  const modal = () => draw().find((n) => n.type === "GuardedModal")?.props;
  draw();
  return {
    set: (more: Props) => ((props = { ...props, ...more }), draw()),
    may: () => modal()?.allowSwipeDismissal,
    up: () => !!modal(),
    /** RCTModalHostViewComponentView.mm: a sheet that has gone says so only while it may still go. */
    gone: () => modal()!.allowSwipeDismissal && modal()!.onRequestClose(),
    asks: () => draw().some((n) => /Discard your changes\?/.test(textIn(n))),
    wait: (ms: number) => (t.mock.timers.tick(ms), draw()),
    says: (words: string) => textIn(draw().find((n) => n.type === "GuardedModal")?.props.children).includes(words),
    press: (title: string) => worded(draw(), title).onPress(),
    closed: () => closed,
  };
}

test("S-951: a word that is sent as the sheet goes down under a finger: it comes up again and asks; nothing is lost unseen", (t) => {
  const s = late(t);
  finger(200, 100);
  assert.equal(s.may(), true);
  // The finger was lifted, iOS slides the sheet away, and the field gives its word only now.
  s.set({ dirty: true });
  assert.equal(s.may(), true, "or iOS would never say that it has gone");
  s.gone();
  assert.deepEqual([s.up(), s.closed()], [false, 0]);
  s.wait(150);
  assert.deepEqual([s.up(), s.may(), s.asks(), s.closed()], [true, false, true, 0]);
  s.press("Keep editing");
  assert.deepEqual([s.up(), s.may(), s.asks()], [true, false, false]);
  s.press("Cancel");
  s.press("Discard");
  assert.equal(s.closed(), 1);
});

test("S-951: a save that begins as the sheet goes down: after it the sheet is back with the reason, or its owner closed it", (t) => {
  const s = late(t);
  finger(200, 100);
  s.set({ busy: true });
  s.gone();
  s.wait(5_000);
  assert.deepEqual([s.up(), s.closed()], [false, 0], "not up and down again while it saves");
  s.set({ busy: false, dirty: true, children: "The phone is full." });
  assert.equal(s.up(), false, "an owner whose save went well has this moment to close it");
  s.wait(150);
  assert.deepEqual([s.up(), s.may(), s.asks(), s.says("The phone is full.")], [true, false, false, true]);
});

test("S-951: a sheet with words in it is held by iOS itself a moment after they came, with no finger needed", (t) => {
  for (const held of [{ dirty: true }, { busy: true }]) {
    const s = late(t);
    s.set(held);
    s.wait(900);
    assert.equal(s.may(), true, "a slide may still be on its way");
    s.wait(600);
    assert.equal(s.may(), false, "or a flick is over before the next finger is heard of, and the sheet gone with nobody told");
    s.set({ dirty: false, busy: false });
    assert.equal(s.may(), true);
  }
});

test("S-951: a word that lands while a finger still drags: however late it is lifted, iOS tells that the sheet went, and it asks", (t) => {
  for (const lifted of [200, 500, 700, 980, 1_400, 2_000]) {
    const s = late(t);
    finger(200, 100);
    s.set({ dirty: true });
    s.wait(lifted);
    assert.equal(s.may(), true, `still held out at ${lifted}`);
    // The slide, half a second.
    s.wait(540);
    s.gone();
    assert.equal(s.up(), false);
    s.wait(150);
    assert.deepEqual([s.up(), s.asks(), s.closed()], [true, true, 0], `lifted at ${lifted}`);
  }
});

test("S-951: with the word taken back by the time it has gone nothing is lost, and it closes; the next finger finds a sheet that holds", (t) => {
  const s = late(t);
  finger(200, 100);
  s.set({ dirty: true });
  s.set({ dirty: false });
  s.gone();
  assert.equal(s.closed(), 1);
  const typed = late(t);
  finger(200, 100);
  typed.set({ dirty: true });
  finger(200, 100);
  assert.equal(typed.may(), false, "iOS is told before that finger is lifted, and gives the sheet back");
  assert.equal(late(t, { dirty: true }).may(), false);
  assert.equal(late(t, { busy: true }).may(), false);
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
