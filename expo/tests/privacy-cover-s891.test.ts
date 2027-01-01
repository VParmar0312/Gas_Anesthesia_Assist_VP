/**
 * What the app switcher shows of Gas, and what the phone's own backups hold (owner, 31 Dec 2026).
 * S-891 (D-151): the cover comes from the native part, told ahead by JavaScript, whose own cover stays under it.
 * S-834 (D-153): a sheet that holds typed text is hidden whatever the app-lock setting.
 * S-962 (D-152): the cases are in an iPhone's backup; the ACGME sign-in and the note nobody has read yet are not.
 * The windows themselves, and how fast they are, can only be seen on a simulator or a phone. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { palettes } from "../constants/theme";
import { DEFAULT_LOCK, type LockSetting } from "../content/appLock";
import { AFTER_PHONE_BACKUP, NOT_IN_PHONE_BACKUP, PHONE_BACKUP } from "../content/backupNudge";
import { CAPTURE_NOTE_KEY, CaptureNotes } from "../services/captureNote";
import { LockSession } from "../services/lockSession";
import { Disk } from "./helpers/iosStorage";
import { nativeBinary, typesOf, wordsOf, type El } from "./helpers/nativeBinary";
import { appStores, DRAWN, screen } from "./helpers/screen";
import { fileText, ROOT } from "./helpers/source";

const OFF: LockSetting = { ...DEFAULT_LOCK, enabled: false };
const settle = () => new Promise((done) => setImmediate(done));

/** An iPhone on the page `segments` with a sheet open over it. `system`: what this binary's own module can do; null: it has none. */
function phone(t: TestContext, { setting = OFF, canLock = true, system = "new", os = "ios" as "ios" | "web" | "android", segments = ["(tabs)", "today"] }: {
  setting?: LockSetting; canLock?: boolean; system?: "new" | "older" | "broken" | null; os?: "ios" | "web" | "android"; segments?: string[];
} = {}) {
  const frames: (() => void)[] = [];
  const world = globalThis as Record<string, unknown>;
  world.requestAnimationFrame = (f: () => void) => frames.push(f);
  world.cancelAnimationFrame = (id: number) => void (frames[id - 1] = () => {});
  t.after(() => void (delete world.requestAnimationFrame, delete world.cancelAnimationFrame));
  const said: string[] = [];
  const fails = () => {
    throw new Error("the native part failed");
  };
  const module = {
    older: { processStartMs: () => 0 },
    new: { setPrivacyCover: (on: boolean, color: string) => void said.push(`${on ? "want" : "none"} ${color}`), privacyCoverDone: () => void said.push("done") },
    broken: { setPrivacyCover: fails, privacyCoverDone: fails },
  };
  let state: (status: string) => void = () => {};
  const store = { data: setting, loaded: true };
  /** Whether the page with the sheets is the one in front. */
  const route = { inFront: true };
  const bin = nativeBinary({
    present: [], os,
    given: {
      expo: { requireOptionalNativeModule: (name: string) => (system && name === "GasSystem" ? module[system] : null) },
      "expo-local-authentication": { getEnrolledLevelAsync: async () => (canLock ? 1 : 0), SecurityLevel: { NONE: 0 }, authenticateAsync: async () => ({ success: false, error: "user_cancel" }) },
      "expo-router": { useRouter: () => ({ navigate() {}, dismissTo() {} }), useSegments: () => segments, useIsFocused: () => route.inFront },
      "services/data": { appLockStore: { snapshot: () => store }, preferencesStore: {}, useStore: () => store },
      "content/sharedValues": { clearWhenAway() {}, clearWhenLocked() {}, clearWhenOff() {}, NBSP: " " },
      "components/ui": { useTheme: () => palettes.light, Button: "Button", Card: "Card", Txt: "Txt", Heading: "Heading", Choice: "Choice" },
      "components/ui/ScrollView": { ScrollView: "ScrollView" },
      "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    },
  });
  (bin.importPackage("react-native") as Record<string, unknown>).AppState = { currentState: "active", addEventListener: (_: string, f: typeof state) => ((state = f), { remove() {} }) };
  const lock = bin.load("features/AppLock");
  const { typedSheets } = bin.load("services/typedSheets") as typeof import("../services/typedSheets");
  const App = () => {
    lock.useAppLock();
    return bin.h("App", null,
      bin.h(lock.GuardedSheet, null, "typed on a native sheet"),
      bin.h(lock.GuardedModal, null, bin.h("Text", null, "typed on a drawn sheet")),
      bin.h(lock.AppLockCover));
  };
  const draw = () => bin.render(bin.h(App) as El);
  return {
    said, typedSheets, draw, lock, route,
    open: async () => {
      await draw();
      await settle();
      return draw();
    },
    to: async (status: string) => {
      state(status);
      return draw();
    },
    /** The next `n` frames that iOS draws. */
    frames: (n = 1) => {
      for (let i = 0; i < n; i++) frames.slice().forEach((f, at) => ((frames[at] = () => {}), f()));
    },
  };
}
const BG = palettes.light.bg;

test("S-834: with the lock off, a sheet that holds typed text is not drawn while Gas is away, native or drawn, nor is the page under it", async (t) => {
  for (const os of ["ios", "android"] as const)
    for (const away of ["inactive", "background"]) {
      const p = phone(t, { system: null, os });
      assert.match(wordsOf(await p.open()), /native sheet .*drawn sheet/);
      const letGo = p.typedSheets.hold();
      const tree = await p.to(away);
      assert.equal(wordsOf(tree), "", `${os}, ${away}`);
      assert.ok(typesOf(tree).includes("ScrollView"), "the root's own cover is over the page");
      assert.match(wordsOf(await p.to("active")), /native sheet .*drawn sheet/);
      letGo();
    }
});

test("S-834: with the lock off and nothing typed, the switcher shows the page as it did; the web is never covered", async (t) => {
  const p = phone(t, { system: null });
  await p.open();
  assert.match(wordsOf(await p.to("background")), /native sheet .*drawn sheet/);
  const web = phone(t, { os: "web" });
  await web.open();
  web.typedSheets.hold();
  assert.match(wordsOf(await web.to("background")), /native sheet .*drawn sheet/);
  assert.deepEqual(web.said, []);
});

test("S-834: typed text never locks Gas: coming back after an hour with the lock off asks for nothing", () => {
  const session = new LockSession(true);
  session.start(OFF, true);
  session.onAppState("background", OFF, 0, true);
  assert.deepEqual([session.snapshot().hidden, session.snapshot().locked], [true, false]);
  session.onAppState("active", OFF, 3_600_000, true);
  assert.deepEqual([session.snapshot().hidden, session.snapshot().locked], [false, false]);
});

test("S-891: the native part is told ahead: with the lock on always, with it off while a sheet holds typed text", async (t) => {
  const on = phone(t, { setting: DEFAULT_LOCK });
  await on.open();
  assert.deepEqual(new Set(on.said), new Set([`want ${BG}`]));

  const off = phone(t);
  await off.open();
  assert.deepEqual(new Set(off.said), new Set([`none ${BG}`]));
  const first = off.typedSheets.hold();
  const second = off.typedSheets.hold();
  assert.equal(off.said.at(-1), `want ${BG}`);
  first();
  assert.equal(off.said.at(-1), `want ${BG}`, "one sheet of two still holds text");
  second();
  assert.equal(off.said.at(-1), `none ${BG}`);

  // A phone with no passcode cannot lock (L-30), and has no cover today.
  const none = phone(t, { setting: DEFAULT_LOCK, canLock: false });
  await none.open();
  assert.equal(none.said.at(-1), `none ${BG}`);
});

test("S-891: the native cover may go only once what belongs in front has been drawn, each time Gas comes back", async (t) => {
  const p = phone(t, { setting: DEFAULT_LOCK, segments: ["(tabs)", "or", "crisis"] });
  await p.open();
  p.frames(2);
  const done = () => p.said.filter((x) => x === "done").length;
  const before = done();
  for (let trip = 1; trip <= 3; trip++) {
    await p.to("inactive");
    p.frames(3);
    assert.equal(done(), before + trip - 1, "never while Gas is away");
    await p.to("active");
    p.frames(1);
    assert.equal(done(), before + trip - 1, "nor before a frame of the page is drawn");
    p.frames(1);
    assert.equal(done(), before + trip);
  }
  // Away again before that frame: that visit says nothing.
  await p.to("inactive");
  await p.to("active");
  await p.to("inactive");
  p.frames(3);
  assert.equal(done(), before + 3);
});

test("S-891: a binary without the native part, one with an older part and one whose part fails keep the cover JavaScript draws", async (t) => {
  for (const system of [null, "older", "broken"] as const) {
    const p = phone(t, { setting: DEFAULT_LOCK, system });
    await p.open();
    const tree = await p.to("inactive");
    assert.equal(wordsOf(tree), "", String(system));
    assert.ok(typesOf(tree).includes("ScrollView"));
    await p.to("active");
    p.frames(2);
  }
});

/** The app's own sheet, drawn as it is, over a count that says what it is told. */
async function sheet(t: TestContext, { typedSheets, route }: Partial<Pick<ReturnType<typeof phone>, "typedSheets" | "route">> = {}) {
  const { data } = appStores(t, new Disk());
  let held = 0;
  const p = screen("features/CaseEditorSheet.tsx", data, {
    "features/CaseEditorSheet": DRAWN,
    "services/typedSheets": { typedSheets: typedSheets ?? { hold: () => (held++, () => void held--) } },
    "components/ui/Pressable": { Leaving: { value: false, Provider: "Provider" } },
    "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.3 },
    "components/ui/Txt": { capAt: () => ({}), largeContent: () => ({}), BAR_CAP_MARK: {}, Txt: "Txt" },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "components/ui/useReducedMotion": { useReducedMotion: () => false },
    "features/AppLock": { GuardedModal: "Modal", GuardedSheet: "GuardedSheet" },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "expo-router": { useRouter: () => ({ push() {}, canGoBack: () => true }), useIsFocused: () => route?.inFront ?? true, usePreventRemove: () => () => {}, useNavigation: () => ({ setOptions() {}, addListener: () => () => {} }) },
  }, () => {});
  return (props: object) => {
    p.draw("CaseEditorSheet", { title: "Synthetic", onCancel() {}, dirty: false, ...props });
    return held;
  };
}

test("S-834: the one sheet of the app says it holds text while it is dirty, guards a draft, or its owner says so", async (t) => {
  const held = await sheet(t);
  assert.equal(held({}), 0);
  assert.equal(held({ dirty: true }), 1);
  assert.equal(held({ dirty: true }), 1, "once, however often it is drawn");
  assert.equal(held({}), 0);
  assert.equal(held({ guard: true, nativeSheet: true }), 1, "Suggestions, over a Start a case draft");
  assert.equal(held({ typed: true }), 1, "a sheet that asks nothing before it closes");
  assert.equal(held({ typed: false }), 0);
});

test("S-834: Crisis pushed over a drawn sheet with typed text stays drawn with the lock off, and is not covered by the native part; back on the sheet, both hide it", async (t) => {
  const segments = ["(tabs)", "today"];
  const p = phone(t, { segments });
  const draw = await sheet(t, p);
  await p.open();
  draw({ dirty: true });
  assert.equal(p.said.at(-1), `want ${BG}`);
  // The page with the sheet stays mounted under Crisis, and its sheet is drawn once more, not in front.
  segments.splice(0, 2, "(tabs)", "or", "crisis");
  p.route.inFront = false;
  draw({ dirty: true });
  assert.equal(p.said.at(-1), `none ${BG}`);
  assert.ok(!typesOf(await p.to("inactive")).includes("ScrollView"), "no cover over Crisis");
  await p.to("active");
  segments.splice(0, 3, "(tabs)", "today");
  p.route.inFront = true;
  draw({ dirty: true });
  assert.equal(p.said.at(-1), `want ${BG}`);
  assert.equal(wordsOf(await p.to("inactive")), "");
});

test("S-834: a sheet that says it is never dirty says whether it holds typed text, unless nothing can be typed in it", () => {
  const files = ["app", "features", "components"].flatMap((dir) =>
    (readdirSync(join(ROOT, dir), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`));
  const silent = files.flatMap((file) =>
    [...fileText(file).matchAll(/<CaseEditorSheet\b([\s\S]*?)<\/CaseEditorSheet>/g)]
      .filter(([, body]) => /dirty=\{false\}/.test(body) && !/\b(typed|guard)=/.test(body))
      .map(([, body]) => `${file}: ${/title=("[^"]*"|\{\w+\})/.exec(body)?.[1]}`));
  assert.deepEqual(silent.sort(), [
    'app/catalogue.tsx: "Long sheet"',
    "components/ui/InfoSheet.tsx: {title}",
    'features/capture/CaptureSheet.tsx: "Case updated"',
  ]);
  // And says it of what is held, not of nothing.
  assert.deepEqual(["features/CaseTools.tsx", "features/case/CaseSuggestions.tsx", "features/welcome/FirstRunSheet.tsx"].map((f) => /\btyped=\{(.*)\}\n/.exec(fileText(f))?.[1]), ["!!held[0]", "!!held[0]", "hold.worth(draft)"]);
});

const swift = (name: string) => readFileSync(join(ROOT, "modules/gas-system/ios", name), "utf8");

const NO_SWIFT = spawnSync("swiftc", ["--version"]).status === 0 ? false : "no Swift compiler here";
test("S-891: the native rule itself: up as Gas leaves, down only when the page is ready or has not answered in time", { skip: NO_SWIFT }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "gas-cover-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "main.swift"), `
var r = CoverRule()
func say(_ what: String) { print("\\(what): \\(r.up ? "up" : "down")") }
r.left(); r.came(); say("not wanted")
r.wanted = true; say("wanted, in front")
r.left(); r.left(); say("left")
r.pageReady(); say("a late answer while away")
r.came(); say("in front, no answer yet")
r.pageReady(); say("answered")
r.left(); r.came(); let first = r.turn; r.left(); r.came(); r.came()
r.timeUp(first); say("the time limit of the visit before")
r.timeUp(r.turn); say("its own time limit")
r.left(); r.timeUp(r.turn); say("time up while away")
r.came(); r.wanted = false; say("not wanted any more, no answer yet")
r.pageReady(); say("answered again")
`);
  const made = spawnSync("swiftc", ["-module-cache-path", join(dir, "cache"), join(ROOT, "modules/gas-system/ios/CoverRule.swift"), join(dir, "main.swift"), "-o", join(dir, "rule")], { encoding: "utf8" });
  assert.equal(made.status, 0, made.stderr);
  assert.deepEqual(spawnSync(join(dir, "rule"), { encoding: "utf8" }).stdout.trim().split("\n"), [
    "not wanted: down",
    "wanted, in front: down",
    "left: up",
    "a late answer while away: up",
    "in front, no answer yet: up",
    "answered: down",
    "the time limit of the visit before: up",
    "its own time limit: down",
    "time up while away: up",
    "not wanted any more, no answer yet: up",
    "answered again: down",
  ]);
});

/** What of UIKit the cover uses, for a Mac: every window that is made, and what is on the glass when the cover tells iOS to draw. */
const UIKIT = `
@_exported import CoreGraphics
@_exported import Foundation
public class UIColor: NSObject { public let name: String; public init(_ name: String) { self.name = name }; public static let systemBackground = UIColor("system") }
@MainActor open class UIView: NSObject {
  public var frame = CGRect.zero, isHidden = false, isUserInteractionEnabled = true, accessibilityElementsHidden = false
  public var backgroundColor: UIColor?, subviews: [UIView] = []
  public var bounds: CGRect { CGRect(origin: .zero, size: frame.size) }
  public override init() {}
  public init(frame: CGRect) { self.frame = frame }
  public required init?(coder: NSCoder) { nil }
  public func addSubview(_ view: UIView) { subviews.append(view) }
}
@MainActor open class UIViewController: NSObject { public var view: UIView! = UIView() }
@MainActor open class UIWindow: UIView {
  public struct Level: Equatable { public var rawValue: Double; public init(rawValue: Double) { self.rawValue = rawValue } }
  public static var made: [UIWindow] = []
  public var windowLevel = Level(rawValue: 0), windowScene: UIWindowScene?, rootViewController: UIViewController?
  open var canBecomeKey: Bool { true }
  public init(windowScene: UIWindowScene) { super.init(frame: windowScene.coordinateSpace.bounds); self.windowScene = windowScene; isHidden = true; Self.made.append(self) }
  public required init?(coder: NSCoder) { nil }
}
public struct Space { public var bounds: CGRect }
public class UISceneSession: NSObject { public enum Role { case windowApplication, other }; public let role: Role; init(_ role: Role) { self.role = role } }
@MainActor public class UIScene: NSObject { nonisolated public static let willDeactivateNotification = Notification.Name("scene leaves") }
@MainActor public final class UIWindowScene: UIScene {
  public let session: UISceneSession
  public var coordinateSpace: Space
  public init(_ width: Double, _ role: UISceneSession.Role = .windowApplication) { session = UISceneSession(role); coordinateSpace = Space(bounds: CGRect(x: 0, y: 0, width: width, height: 667)) }
}
@MainActor public final class UIApplication: NSObject {
  nonisolated public static let willResignActiveNotification = Notification.Name("app leaves"), didEnterBackgroundNotification = Notification.Name("away"), didBecomeActiveNotification = Notification.Name("in front")
  public static let shared = UIApplication()
  public var connectedScenes: Set<UIScene> = []
}
@MainActor public enum CATransaction { public static var drawn: () -> Void = {}; public static func flush() { drawn() } }
`;

test("S-891: the cover's window stands ready before Gas leaves, so that leaving makes none and only shows what is in it", { skip: NO_SWIFT || (process.platform !== "darwin" && "selectors are Apple's") }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "gas-window-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "UIKit.swift"), UIKIT);
  writeFileSync(join(dir, "main.swift"), `
import UIKit
MainActor.assumeIsolated {
let app = UIApplication.shared, cover = PrivacyCover()
func tell(_ name: Notification.Name) { NotificationCenter.default.post(name: name, object: nil) }
func leave() { tell(UIScene.willDeactivateNotification); tell(UIApplication.willResignActiveNotification); tell(UIApplication.didEnterBackgroundNotification) }
/// The windows iOS draws, the colour of the page each shows, and how many were made since the last time.
var before = 0
@discardableResult @MainActor func glass() -> String {
  let on = UIWindow.made.filter { !$0.isHidden }.map { w -> String in
    let page = w.rootViewController?.view ?? w.subviews.first!
    let all = page.frame.contains((app.connectedScenes.first { ($0 as! UIWindowScene).session.role == .windowApplication } as! UIWindowScene).coordinateSpace.bounds)
    return page.isHidden ? "ready" : "\\(page.backgroundColor!.name) \\(all ? "over all" : "not over all")"
  }
  defer { before = UIWindow.made.count }
  return "\\(on.isEmpty ? "no window" : on.joined(separator: " and ")), made \\(UIWindow.made.count - before)"
}
@MainActor func say(_ what: String) { print("\\(what): \\(glass())") }
CATransaction.drawn = { say("  drawn at once") }
app.connectedScenes = [UIWindowScene(500, .other), UIWindowScene(375)]
cover.start(); say("nothing asked")
leave(); say("left a plain page"); tell(UIApplication.didBecomeActiveNotification)
cover.want(true, UIColor("light")); say("asked")
leave(); say("left")
tell(UIApplication.didBecomeActiveNotification); say("in front")
cover.pageReady(); say("page drawn")
cover.want(true, UIColor("dark")); say("theme changed")
leave(); say("left")
tell(UIApplication.didBecomeActiveNotification); cover.want(false, UIColor("dark")); say("not asked any more, page not drawn yet")
cover.pageReady(); say("page drawn")
cover.want(true, UIColor("dark")); say("asked")
app.connectedScenes = [UIWindowScene(375)]; say("iOS made the scene again")
leave(); say("left"); tell(UIApplication.didBecomeActiveNotification); cover.pageReady(); glass()
(app.connectedScenes.first as! UIWindowScene).coordinateSpace.bounds.size.width = 700
leave(); say("left, with a wider scene"); tell(UIApplication.didBecomeActiveNotification); cover.pageReady()
for width in 1...9 { app.connectedScenes.insert(UIWindowScene(Double(width))) }
leave(); say("left, with more scenes"); tell(UIApplication.didBecomeActiveNotification); cover.pageReady()
app.connectedScenes = []; cover.want(false, UIColor("dark")); cover.want(true, UIColor("dark")); say("asked with no scene yet")
app.connectedScenes = [UIWindowScene(375)]; leave(); tell(UIApplication.didBecomeActiveNotification); cover.pageReady(); glass()
cover.want(false, UIColor("dark")); app.connectedScenes = []; cover.want(true, UIColor("dark")); app.connectedScenes = [UIWindowScene(375)]
tell(UIApplication.didBecomeActiveNotification); say("in front, the scene is there")
leave(); cover.stop(); cover.want(false, UIColor("dark")); say("stopped")
print("takes the keyboard:", UIWindow.made.contains { $0.canBecomeKey }, "takes touches:", UIWindow.made.contains { $0.isUserInteractionEnabled }, "read aloud:", UIWindow.made.contains { !$0.accessibilityElementsHidden }, "says how the status bar looks:", UIWindow.made.contains { $0.rootViewController != nil })
}
`);
  const swiftc = (...args: string[]) => {
    const made = spawnSync("swiftc", ["-module-cache-path", join(dir, "cache"), ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(made.status, 0, made.stderr);
  };
  swiftc("-emit-library", "-emit-module", "-module-name", "UIKit", "-o", "libUIKit.dylib", "UIKit.swift");
  swiftc("-I", dir, "-L", dir, "-lUIKit", ...["CoverRule.swift", "PrivacyCover.swift"].map((f) => join(ROOT, "modules/gas-system/ios", f)), "main.swift", "-o", "cover");
  const ran = spawnSync(join(dir, "cover"), { cwd: dir, encoding: "utf8" });
  assert.deepEqual(ran.stdout.trim().split("\n"), [
    "nothing asked: no window, made 0",
    "left a plain page: no window, made 0",
    "asked: ready, made 1",
    "  drawn at once: light over all, made 0",
    "left: light over all, made 0",
    "in front: light over all, made 0",
    "page drawn: ready, made 0",
    "theme changed: ready, made 0",
    "  drawn at once: dark over all, made 0",
    "left: dark over all, made 0",
    "not asked any more, page not drawn yet: dark over all, made 0",
    "page drawn: no window, made 0",
    "asked: ready, made 1",
    "iOS made the scene again: ready, made 0",
    "  drawn at once: dark over all, made 1",
    "left: dark over all, made 0",
    "  drawn at once: dark over all, made 0",
    "left, with a wider scene: dark over all, made 0",
    "  drawn at once: dark over all, made 0",
    "left, with more scenes: dark over all, made 0",
    "asked with no scene yet: no window, made 0",
    "  drawn at once: dark over all, made 1",
    "in front, the scene is there: ready, made 1",
    "  drawn at once: dark over all, made 0",
    "stopped: no window, made 0",
    "takes the keyboard: false takes touches: false read aloud: false says how the status bar looks: false",
  ], ran.stderr);
});

test("S-891: the native cover takes no touch, is never the key window, stands as high as UIKit lets a window, and answers iOS in the same turn", () => {
  const cover = swift("PrivacyCover.swift");
  assert.match(cover, /isUserInteractionEnabled = false/);
  assert.doesNotMatch(cover, /makeKey/);
  assert.match(cover, /rawValue: 10_000_000/);
  // The keyboard stays drawn over it, and the bar on it offers the word just typed (S-834) until both autocorrection and spell
  // checking are off. So both are, in every field that takes words, the search fields too; one for figures has no such bar.
  const fields = ["app", "components", "features"].flatMap((d) =>
    readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${d}/${f}`)
      .flatMap((f) => [...fileText(f).matchAll(/<TextInput\s[\s\S]*?\n\s*\/?>\n/g)].map((m) => [f, m[0]])));
  assert.ok(fields.length >= 5 && fields.some(([f]) => f === "app/appstore/references.tsx"), fields.map(([f]) => f).join());
  for (const [f, tag] of fields) if (!/keyboardType="(decimal|number)-pad"/.test(tag)) for (const off of ["autoCorrect={false}", "spellCheck={false}"]) assert.ok(tag.includes(off), `${f}: ${off}`);
  assert.match(cover, /static let limit: TimeInterval = 1\n/);
  assert.match(cover, /\[UIScene\.willDeactivateNotification, UIApplication\.willResignActiveNotification, UIApplication\.didEnterBackgroundNotification\]/);
  assert.match(cover, /@objc private func left\(\) \{\s*rule\.left\(\)\s*draw\(\)\s*\}/, "nothing is put off to a later turn");
  const module = swift("GasSystemModule.swift");
  for (const name of ["setPrivacyCover", "privacyCoverDone", "keepOutOfPhoneBackup"]) {
    assert.ok(module.includes(`Function("${name}")`), name);
    assert.ok(fileText("services/gasSystem.ts").includes(`system.${name}?.(`), `${name} is asked only where it is there`);
  }
});

test("S-962: the web view's sign-in stays out of the phone's backups at each start and each exit; the storage library's folder is not touched", () => {
  assert.match(swift("PhoneBackup.swift"), /webFolders = \["Cookies", "HTTPStorages", "WebKit"\]/);
  const module = swift("GasSystemModule.swift");
  for (const when of ["OnCreate", "OnAppEntersBackground"]) assert.match(module, new RegExp(`${when} \\{\\s*PhoneBackup\\.leaveOutWebSession\\(\\)`));
  // The one key that decides whether the cases are in: false in Info.plist is "not left out".
  const library = readFileSync(join(ROOT, "node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm"), "utf8");
  assert.match(library, /objectForInfoDictionaryKey:@"RCTAsyncStorageExcludeFromBackup"\];\s*if \(isExcludedFromBackup == nil\)/);
  // Every item of the keychain is for this device only, and a file made to be shared is in a folder iOS never backs up.
  assert.match(fileText("services/supabase.ts"), /keychainAccessible: SecureStore\.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY/);
  assert.match(fileText("services/export.ts"), /new Directory\(Paths\.cache, "export"\)/);
});

test("S-962: the kept Start a case note is left out of the phone's backups after each write of it, and only then", async () => {
  const kept = new Map<string, string>();
  const did: string[] = [];
  const notes = new CaptureNotes({
    getItem: async (k) => kept.get(k) ?? null,
    setItem: async (k, v) => void (did.push("written"), kept.set(k, v)),
    removeItem: async (k) => void (did.push("removed"), kept.delete(k)),
  });
  notes.leaveOut = (key) => void did.push(`left out ${key}`);
  const draft = (text: string) => [{ into: "", text, saving: false }] as never;
  await notes.save(draft("lap chole, GETA"), []);
  await notes.save(draft("lap chole, GETA, arterial line"), []);
  assert.deepEqual(did, ["written", `left out ${CAPTURE_NOTE_KEY}`, "written", `left out ${CAPTURE_NOTE_KEY}`]);
  assert.ok(kept.get(CAPTURE_NOTE_KEY)!.length > 1024, "it has a file of its own to leave out");
  await notes.forget("");
  assert.equal(did.at(-1), "removed");
  // One that a build before this kept is marked as Gas reads it, at launch; none there, nothing to mark.
  for (const there of [true, false]) {
    const marks: string[] = [];
    const next = new CaptureNotes({
      getItem: async () => (there ? JSON.stringify({ version: 1, notes: { "": { text: "lap chole", day: "2026-12-22", at: 1 } } }) : null),
      setItem: async () => assert.fail("it is not written again for that"),
      removeItem: async () => {},
    });
    next.leaveOut = (key) => void marks.push(key);
    await next.load();
    assert.deepEqual(marks, there ? [CAPTURE_NOTE_KEY] : []);
  }
  assert.match(fileText("features/useCaptureNote.ts"), /captureNote\.leaveOut = keepOutOfPhoneBackup;/);
});

test("S-962: the native part finds the note's file by the name the storage library gives it, and marks what is there", { skip: NO_SWIFT || (process.platform !== "darwin" && "the mark is Apple's") }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "gas-backup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "main.swift"), `
import Foundation
let root = URL(fileURLWithPath: CommandLine.arguments[1])
let store = root.appendingPathComponent("support/app.test/RCTAsyncLocalStorage_V1")
let library = root.appendingPathComponent("library")
let files = FileManager.default
for at in [store, library.appendingPathComponent("Cookies"), library.appendingPathComponent("WebKit"), library.appendingPathComponent("Preferences")] {
  try files.createDirectory(at: at, withIntermediateDirectories: true)
}
let note = store.appendingPathComponent(CommandLine.arguments[2]), other = store.appendingPathComponent("other")
for at in [note, other] { try "x".write(to: at, atomically: true, encoding: .utf8) }
func out(_ url: URL) -> Bool { (try? URL(fileURLWithPath: url.path).resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup) ?? false }
func say(_ what: String, _ urls: [URL]) { print(what, urls.map { out($0) ? "out" : "in" }.joined(separator: " ")) }
let support = root.appendingPathComponent("support")
print("marked:", PhoneBackup.leaveOut(key: "${CAPTURE_NOTE_KEY}", in: support, app: "app.test"), PhoneBackup.leaveOut(key: "gas:none", in: support, app: "app.test"))
say("note, other, store:", [note, other, store])
try "y".write(to: note, atomically: true, encoding: .utf8)
say("written again:", [note])
PhoneBackup.leaveOutWebSession(in: library)
say("web:", ["Cookies", "WebKit", "Preferences"].map { library.appendingPathComponent($0) })
print(files.fileExists(atPath: library.appendingPathComponent("HTTPStorages").path) ? "made" : "not made")
`);
  const made = spawnSync("swiftc", ["-module-cache-path", join(dir, "cache"), join(ROOT, "modules/gas-system/ios/PhoneBackup.swift"), join(dir, "main.swift"), "-o", join(dir, "backup")], { encoding: "utf8" });
  assert.equal(made.status, 0, made.stderr);
  // RNCAsyncStorage.mm _filePathForKey: RCTMD5Hash, the MD5 of the key in small hex letters. A Mac's disk takes capitals for
  // them too; an iPhone's does not.
  assert.match(swift("PhoneBackup.swift"), /String\(format: "%02x", \$0\)/);
  const ran = spawnSync(join(dir, "backup"), [dir, createHash("md5").update(CAPTURE_NOTE_KEY).digest("hex")], { encoding: "utf8" });
  assert.deepEqual(ran.stdout.trim().split("\n"), ["marked: true false", "note, other, store: out in in", "written again: in", "web: out out in", "not made"], ran.stderr);
});

test("S-962: Preferences and the privacy page say that a phone's backup has the cases and not the sign-ins", () => {
  assert.match(PHONE_BACKUP, /your cases are in that backup, and a new phone set up from it has them\.$/);
  assert.match(NOT_IN_PHONE_BACKUP, /^Your sign-ins and calendar links are not in it/);
  assert.match(fileText("app/(tabs)/today/about.tsx"), /\$\{PHONE_BACKUP\} \$\{NOT_IN_PHONE_BACKUP\} Before you change phones, make this file too[^`]*\$\{AFTER_PHONE_BACKUP\}`/);
  assert.equal(AFTER_PHONE_BACKUP, "After you set up a new phone from a backup, Gas asks you to check your ACGME list before it files those cases.");
  const page = readFileSync(join(ROOT, "../docs/privacy-policy.html"), "utf8");
  assert.match(page, /From version 2\.0 of the App, if you back up your iPhone to iCloud or to a computer, your cases and the other data above are in that backup, and a new iPhone set up from it has them\./);
  assert.match(page, /Your sign-ins, such as the one to ACGME, are not brought to a new iPhone/);
  assert.doesNotMatch(page, /never leaves your device/);
});
