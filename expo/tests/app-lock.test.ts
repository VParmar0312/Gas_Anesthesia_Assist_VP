/** B-14, L-20: app lock rules (content/appLock.ts). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  coverScreen,
  DEFAULT_LOCK,
  isLockSetting,
  isPrivateRoute,
  lockedOnReturn,
  needsCheck,
  sheetCover,
  type LockSetting,
} from "../content/appLock";

const MIN = 60_000;

test("on by default, five minutes (Capnolog parity)", () => {
  assert.deepEqual(DEFAULT_LOCK, { enabled: true, timeoutMinutes: 5 });
  assert.ok(isLockSetting(DEFAULT_LOCK));
  for (const bad of [
    null,
    [],
    {},
    { enabled: true },
    { enabled: "yes", timeoutMinutes: 5 },
    { enabled: true, timeoutMinutes: 60 },
  ])
    assert.ok(!isLockSetting(bad), JSON.stringify(bad));
});

test("a cold start locks; a return locks only after the timeout; a clock that went backwards locks", () => {
  const s = DEFAULT_LOCK;
  const now = 1_000_000_000;
  assert.equal(lockedOnReturn(s, true, null, now), true, "cold start");
  assert.equal(
    lockedOnReturn(s, true, now - 4 * MIN, now),
    false,
    "4 min away",
  );
  assert.equal(lockedOnReturn(s, true, now - 5 * MIN, now), true, "5 min away");
  assert.equal(
    lockedOnReturn(s, true, now + MIN, now),
    true,
    "clock went back",
  );
  assert.equal(
    lockedOnReturn({ ...s, timeoutMinutes: 1 }, true, now - 61_000, now),
    true,
  );
});

test("never locks when off, or when the phone has no Face ID, Touch ID or passcode (it could not unlock)", () => {
  const now = 1_000_000_000;
  assert.equal(
    lockedOnReturn({ ...DEFAULT_LOCK, enabled: false }, true, null, now),
    false,
  );
  assert.equal(lockedOnReturn(DEFAULT_LOCK, false, null, now), false);
});

test("weakening the lock needs Face ID or the passcode; strengthening it does not", () => {
  const on = (m: LockSetting["timeoutMinutes"]): LockSetting => ({
    enabled: true,
    timeoutMinutes: m,
  });
  const off: LockSetting = { enabled: false, timeoutMinutes: 5 };
  assert.equal(needsCheck(on(5), off), true, "turn off");
  assert.equal(needsCheck(on(5), on(15)), true, "longer");
  assert.equal(needsCheck(on(5), on(1)), false, "shorter");
  assert.equal(needsCheck(off, on(5)), false, "turn on");
  assert.equal(
    needsCheck(off, on(15)),
    false,
    "turn on with a long timeout (it was off)",
  );
});

test("the resident's own record is covered; crisis, tools, calculators and the library never are", () => {
  for (const s of [
    ["(tabs)", "log"],
    ["(tabs)", "log", "new-case"],
    ["case", "[id]"],
    ["case", "new"],
    ["file", "[id]"],
    ["weekly-review"],
    ["capture"],
    ["board"],
    ["pre-chart"],
    ["paste-plan"],
    ["case-plan"],
    ["account"],
    ["starting-totals"],
    ["wrap-up"],
    ["first-run"],
    ["dev", "seed"],
  ])
    assert.equal(isPrivateRoute(s), true, s.join("/"));
  for (const s of [
    [],
    ["(tabs)", "or"],
    ["(tabs)", "or", "crisis", "[protocolId]"],
    ["(tabs)", "or", "tools"],
    ["appstore", "crisis", "[protocolId]"],
    ["appstore", "calculators"],
    ["appstore", "pediatric"],
    ["(tabs)", "library"],
    ["library", "[id]"],
    ["tool", "[id]"],
    ["(tabs)", "today"],
    ["(tabs)", "plan"],
  ])
    assert.equal(isPrivateRoute(s), false, s.join("/"));
});

test("every top-level route is classified on purpose (a new private screen must be added to the list)", () => {
  const app = join(__dirname, "..", "app");
  const tops = readdirSync(app)
    .map((n) => n.replace(/\.tsx$/, ""))
    .filter(
      (n) =>
        !n.startsWith("_") &&
        !n.startsWith("+") &&
        n !== "index" &&
        !/^\(.*\)$/.test(n),
    );
  const open = new Set([
    "about",
    "airway-assessment",
    "appstore",
    "catalogue", // Y-10: sample components only, no resident data
    "library",
    "my-checklists",
    "pediatric-setup",
    "preflight",
    "tool",
  ]);
  for (const t of tops)
    assert.ok(
      isPrivateRoute([t]) || open.has(t),
      `${t}: add it to PRIVATE in content/appLock.ts if it shows the resident's cases, or to the open list here`,
    );
  const tabs = readdirSync(join(app, "(tabs)"))
    .map((n) => n.replace(/\.tsx$/, ""))
    .filter((n) => !n.startsWith("_"));
  assert.deepEqual(
    tabs.filter((t) => isPrivateRoute(["(tabs)", t])),
    ["log"],
    "Today, Plan and OR hide only their personal cards",
  );
});

test("B-32a: cover every background snapshot but keep public tools open in front", () => {
  for (const top of ["library", "or", "plan", "today", "tool", "case", "log"]) {
    assert.ok(coverScreen([top], false, true));
    assert.ok(coverScreen([top], true, true));
    assert.equal(
      coverScreen([top], true, false),
      ["case", "log"].includes(top),
    );
    assert.equal(coverScreen([top], false, false), false);
  }
});

test("B-14b: only the lock-aware host can present a native modal", () => {
  const root = join(__dirname, "..");
  const hosts: string[] = [];
  function visit(folder: string) {
    for (const item of readdirSync(join(root, folder), {
      withFileTypes: true,
    })) {
      const file = join(folder, item.name);
      if (item.isDirectory()) visit(file);
      else if (
        file.endsWith(".tsx") &&
        /<Modal\b/.test(readFileSync(join(root, file), "utf8"))
      )
        hosts.push(file);
    }
  }
  for (const name of ["app", "features", "components"]) visit(name);
  assert.deepEqual(hosts, [join("features", "AppLock.tsx")]);
  const host = readFileSync(join(root, hosts[0]), "utf8");
  assert.match(
    host,
    /function GuardedModal[\s\S]*?useIsFocused\(\)[\s\S]*?useScreenCover\(\)[\s\S]*?if \(!focused \|\| covered\) return null;\s*return <Modal/,
  );
});

/**
 * U2.2 (Y-11b, B-14b): a native sheet or page sheet sits above AppLockCover. Every presentation other than a card must
 * cover itself: a Modal's presentationStyle only inside GuardedModal; a stack screen's `presentation` only for a route
 * whose page passes `nativeSheet` to CaseEditorSheet (which then renders GuardedSheet) or renders GuardedSheet itself.
 * `files` maps repository-relative paths (forward slashes, from expo/) to their source.
 */
function sheetGuardProblems(files: Map<string, string>): string[] {
  const problems: string[] = [];
  const resolve = (from: string, spec: string) => {
    const parts = from.split("/").slice(0, -1);
    for (const p of spec.split("/")) {
      if (p === "..") parts.pop();
      else if (p !== ".") parts.push(p);
    }
    const base = parts.join("/");
    return [`${base}.tsx`, `${base}/index.tsx`].find((f) => files.has(f));
  };
  /** The JSX opening tag that starts at `at`, braces counted so `=>` inside a prop does not end it. */
  const openingTag = (src: string, at: number) => {
    let depth = 0;
    for (let i = at; i < src.length; i++) {
      const ch = src[i];
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) return src.slice(at, i + 1);
    }
    return src.slice(at);
  };
  const editorGuarded =
    /if \(nativeSheet\) \{[\s\S]*?return \(\s*<GuardedSheet\b/.test(
      files.get("features/CaseEditorSheet.tsx") ?? "",
    );
  /** The page a route renders covers itself as a native sheet. */
  const pageGuarded = (route: string): string | null => {
    let file: string | undefined = route;
    for (let hop = 0; file && hop < 4; hop++) {
      const src: string = files.get(file) ?? "";
      const re = src.match(/export \{ default \} from "([^"]+)"/);
      if (re) {
        file = resolve(file, re[1]);
        continue;
      }
      // K1: a route may draw its page inside the OR tab's palette, and that alone; the page is then looked at as through a re-export.
      const page = src.match(/return \(\s*<OrOriginPalette screen="[^"]+">\s*<(\w+) \/>\s*<\/OrOriginPalette>\s*\);/);
      const from = page && src.match(new RegExp(`^import ${page[1]} from "([^"]+)";$`, "m"));
      if (from) {
        file = resolve(file, from[1]);
        continue;
      }
      if (/<GuardedSheet\b/.test(src)) return null;
      const editors = [...src.matchAll(/<CaseEditorSheet\b/g)].map((m) =>
        openingTag(src, m.index!),
      );
      if (!editors.length)
        return `${file} renders neither GuardedSheet nor CaseEditorSheet`;
      if (editors.some((tag) => !/\bnativeSheet=/.test(tag)))
        return `${file}: every CaseEditorSheet on a native sheet needs nativeSheet=`;
      // T-C3.6b: the page of a route that is a native sheet says so by the phone, never "no" for good.
      if (editors.some((tag) => /\bnativeSheet=\{(false|undefined|null)\}/.test(tag)))
        return `${file}: nativeSheet is off on a native sheet`;
      return editorGuarded
        ? null
        : "features/CaseEditorSheet.tsx does not render GuardedSheet when nativeSheet";
    }
    return `${route}: page not found`;
  };
  for (const [file, src] of files) {
    if (!file.endsWith(".tsx")) continue;
    for (const m of src.matchAll(/presentationStyle=/g)) {
      const before = [
        ...src.slice(0, m.index).matchAll(/<([A-Z][\w.]*)/g),
      ].pop();
      if (before?.[1] !== "GuardedModal")
        problems.push(`${file}: presentationStyle outside GuardedModal`);
    }
    for (const m of src.matchAll(/presentation\s*:\s*["'](?!card)/g)) {
      const screen = [
        ...src.slice(0, m.index).matchAll(/<Stack\.Screen\s+name="([^"]+)"/g),
      ].pop();
      const inside =
        screen && !src.slice(screen.index!, m.index).includes("/>");
      if (!screen || !inside) {
        problems.push(
          `${file}: a non-card presentation outside a named Stack.Screen`,
        );
        continue;
      }
      const route = resolve(file, `./${screen[1]}`);
      const why = route
        ? pageGuarded(route)
        : `${file}: no page for ${screen[1]}`;
      if (why) problems.push(why);
    }
  }
  return problems;
}

function sourceFiles(): Map<string, string> {
  const root = join(__dirname, "..");
  const files = new Map<string, string>();
  const visit = (folder: string) => {
    for (const item of readdirSync(join(root, folder), {
      withFileTypes: true,
    })) {
      const file = `${folder}/${item.name}`;
      if (item.isDirectory()) visit(file);
      else if (/\.tsx?$/.test(file))
        files.set(file, readFileSync(join(root, file), "utf8"));
    }
  };
  for (const name of ["app", "features", "components"]) visit(name);
  return files;
}

test("U2.2 (B-14b): every presentation other than a card is lock-aware", () => {
  const files = sourceFiles();
  assert.deepEqual(sheetGuardProblems(files), []);
  // The checker sees the presentations that exist today (a vacuous pass would hide a broken checker).
  // C3.6d (S-888, 79), table procedure: was InfoSheet's `presentationStyle="pageSheet"`, the last one. It is the one sheet of the app now,
  // and no page sheet is left; the checker's own proofs of one, guarded and not, are in "the guard checker flags" below.
  assert.match(files.get("components/ui/InfoSheet.tsx")!, /<CaseEditorSheet title=\{title\} dirty=\{false\} closeLabel="Close"/);
  // S-951, table procedure: was [], for the one sheet was drawn over the page and no finger could pull it down. It is the only one.
  assert.deepEqual([...files].filter(([, text]) => /presentationStyle=/.test(text)).map(([file]) => file), ["features/CaseEditorSheet.tsx"]);
  assert.match(files.get("app/_layout.tsx")!, /presentation: "formSheet"/);
  // T-C3.6b: and each route that is one, by name.
  assert.deepEqual(
    [...files.get("app/_layout.tsx")!.matchAll(/name="([^"]+)"[^/]*?presentation: "formSheet"/g)].map((m) => m[1]),
    // C3.6c (T-C3.6), table procedure: was without the last two. Wrap up and the first-run sheet are pages of their own too.
    ["capture", "starting-totals", "wrap-up", "first-run"],
  );
  for (const file of ["features/log/StartingTotalsSheet.tsx", "features/log/WrapUp.tsx", "features/welcome/FirstRunSheet.tsx"])
    assert.match(files.get(file)!, /<CaseEditorSheet\s[^>]*?nativeSheet=\{native\}/, file);
});

test("U2.2 (B-14b): the guard checker flags an unguarded sheet, page sheet or stack screen", () => {
  const editor = "if (nativeSheet) {\n return (\n <GuardedSheet>";
  const base = (extra: Record<string, string>) =>
    new Map(
      Object.entries({ "features/CaseEditorSheet.tsx": editor, ...extra }),
    );
  const screen = (name: string) =>
    `<Stack.Screen name="${name}" options={{ presentation: "formSheet", sheetGrabberVisible: true }} />`;
  // A native modal with a page-sheet style outside GuardedModal.
  assert.equal(
    sheetGuardProblems(
      base({
        "features/X.tsx": `<Modal visible presentationStyle="pageSheet">`,
      }),
    ).length,
    1,
  );
  assert.deepEqual(
    sheetGuardProblems(
      base({
        "features/X.tsx": `<GuardedModal visible presentationStyle="pageSheet">`,
      }),
    ),
    [],
  );
  // A form-sheet route whose page shows a draft without covering itself.
  assert.equal(
    sheetGuardProblems(
      base({
        "app/_layout.tsx": screen("notes"),
        "app/notes.tsx":
          "export default function Notes() { return <View><Txt>synthetic draft</Txt></View>; }",
      }),
    ).length,
    1,
  );
  // Through a re-export, a CaseEditorSheet without nativeSheet is flagged; with it, and the editor guarded, it passes.
  const route = (tags: string) =>
    base({
      "app/_layout.tsx": screen("capture"),
      "app/capture.tsx":
        'export { default } from "../features/capture/CaptureSheet";',
      "features/capture/CaptureSheet.tsx": tags,
    });
  assert.equal(
    sheetGuardProblems(
      route(
        '<CaseEditorSheet title="A" onCancel={() => go()} nativeSheet={sheet}>',
      ),
    ).length,
    0,
  );
  // K1: and the same through a route that draws the page in the OR tab's palette.
  const dimmed = (tags: string) =>
    route(tags).set(
      "app/capture.tsx",
      'import CaptureSheet from "../features/capture/CaptureSheet";\nexport default function Capture() { return ( <OrOriginPalette screen="capture"> <CaptureSheet /> </OrOriginPalette> ); }',
    );
  assert.deepEqual(sheetGuardProblems(dimmed('<CaseEditorSheet title="A" nativeSheet={sheet}>')), []);
  assert.equal(sheetGuardProblems(dimmed('<CaseEditorSheet title="A">')).length, 1);
  assert.equal(sheetGuardProblems(dimmed("<View>")).length, 1);
  assert.equal(
    sheetGuardProblems(
      route(
        '<CaseEditorSheet title="A" nativeSheet={sheet}></CaseEditorSheet><CaseEditorSheet title="B" onCancel={() => go()}>',
      ),
    ).length,
    1,
  );
  // T-C3.6b: a sheet that is a page of its own (Starting totals) and says it is none has no cover; nor has one whose
  // route has no page.
  assert.equal(sheetGuardProblems(route('<CaseEditorSheet title="A" nativeSheet={false}>')).length, 1);
  assert.equal(sheetGuardProblems(base({ "app/_layout.tsx": screen("starting-totals") })).length, 1);
  // The editor itself must cover its native path.
  const unguardedEditor = route(
    '<CaseEditorSheet title="A" nativeSheet={sheet}>',
  );
  unguardedEditor.set(
    "features/CaseEditorSheet.tsx",
    "if (nativeSheet) {\n return (\n <SafeAreaView>",
  );
  assert.equal(sheetGuardProblems(unguardedEditor).length, 1);
  // A page that renders GuardedSheet itself passes; a non-card presentation in screenOptions does not.
  assert.deepEqual(
    sheetGuardProblems(
      base({
        "app/_layout.tsx": screen("notes"),
        "app/notes.tsx": "<GuardedSheet><Txt>x</Txt></GuardedSheet>",
      }),
    ),
    [],
  );
  assert.equal(
    sheetGuardProblems(
      base({
        "app/_layout.tsx": `<Stack screenOptions={{ presentation: "modal" }} />`,
      }),
    ).length,
    1,
  );
  assert.deepEqual(
    sheetGuardProblems(
      base({
        "app/_layout.tsx": `<Stack.Screen name="x" options={{ presentation: "card" }} />`,
      }),
    ),
    [],
  );
});

test("U2.2 (B-14b): GuardedSheet covers a locked sheet with crisis in reach and blanks it in the background", () => {
  const host = readFileSync(
    join(__dirname, "..", "features", "AppLock.tsx"),
    "utf8",
  );
  const body = host.slice(
    host.indexOf("export function GuardedSheet("),
    host.indexOf("export function AppLockCover("),
  );
  assert.ok(body.length > 0);
  // The sheet's page is always private: it follows the lock, not the focused route. A crisis route opened above it
  // is public, and useScreenCover() would then uncover the sheet while it is still on screen.
  assert.doesNotMatch(body, /useScreenCover\(/);
  assert.match(
    body,
    /const \{ locked, hidden \} = useLock\(\);\s*const show = sheetCover\(native && \(locked \|\| hidden\), hidden\);/,
  );
  assert.match(
    body,
    /if \(show === "blank"\)\s*return <View style=\{\{ flex: 1, backgroundColor: t\.bg \}\} \/>;/,
  );
  const cover = body.slice(
    body.indexOf('if (show === "cover")'),
    body.indexOf("return <>{children}</>;"),
  );
  assert.match(cover, /<UnlockCard \/>/);
  assert.match(
    cover,
    /<Button\s+danger\s+title="Crisis protocols"\s+onPress=\{\(\) => leave\("\/\(tabs\)\/or\/crisis"\)\}/,
  );
  assert.match(
    cover,
    /title="Tools in the room"\s+onPress=\{\(\) => leave\("\/\(tabs\)\/or"\)\}/,
  );
  assert.ok(
    cover.indexOf("<UnlockCard />") < cover.indexOf("Crisis protocols"),
  );
  assert.doesNotMatch(
    body,
    /\{children\}[\s\S]*if \(show/,
    "children render only after both covers",
  );
  // AppLockCover keeps asking for Face ID; the sheet does not ask a second time.
  assert.doesNotMatch(body, /unlock\(/);
  assert.doesNotMatch(body, /fontSize/);
});

test("U2.2 fix (rule 12): the locked sheet's buttons let the route go, dismiss the sheet, then open crisis above nothing", () => {
  const host = readFileSync(
    join(__dirname, "..", "features", "AppLock.tsx"),
    "utf8",
  );
  const body = host.slice(
    host.indexOf("export function GuardedSheet("),
    host.indexOf("export function AppLockCover("),
  );
  // A push from inside a presented sheet lands under it (react-native-screens 4.31, RNSScreenStack updateContainer),
  // and navigate pushes too in this router when the target is not the focused route. dismissTo pops the sheet.
  assert.doesNotMatch(body, /router\.(push|navigate)\(/);
  assert.match(
    body,
    /export function GuardedSheet\(\{\s*children,\s*onLeave,\s*\}: React\.PropsWithChildren<\{ onLeave\?: \(\) => void \}>\)/,
  );
  // The guard goes first, so a dirty draft's usePreventRemove never blocks the way to crisis.
  assert.match(
    body,
    /const leave = \(href: "\/\(tabs\)\/or\/crisis" \| "\/\(tabs\)\/or"\) => \{\s*onLeave\?\.\(\);\s*router\.dismissTo\(href\);\s*\};/,
  );
  const editor = readFileSync(
    join(__dirname, "..", "features", "CaseEditorSheet.tsx"),
    "utf8",
  );
  // The owner holds its draft first (onLeave), then the route is let go (U2.2 fix: Crisis keeps the draft).
  assert.match(
    editor,
    /const letGo = \(\) => \{\s*onLeave\?\.\(\);\s*allowLeave\(\);\s*\};/,
  );
  assert.match(editor, /<GuardedSheet onLeave=\{letGo\}>/);
  // The bar's Crisis button on the sheet leaves the same way; the drawn sheet keeps its push (crisis-chip.test.ts).
  assert.match(
    editor,
    /const leaveSheet = \(href: Href\) => \{\s*letGo\(\);\s*router\.dismissTo\(href\);\s*\};/,
  );
  assert.match(
    editor,
    /title="Crisis"\s+danger\s+onPress=\{\(\) => \{\s*Keyboard\.dismiss\(\);\s*setConfirm\(false\);\s*if \(nativeSheet\) return leaveSheet\("\/\(tabs\)\/or\/crisis"\);[\s\S]{0,120}router\.push\("\/\(tabs\)\/or\/crisis"\);/,
  );
  // Nothing else on the native path pushes or navigates.
  const sheet = editor.slice(
    editor.indexOf("if (nativeSheet) {\n"),
    editor.indexOf("<GuardedModal"),
  );
  assert.ok(sheet.length > 0);
  assert.doesNotMatch(sheet, /router\.(push|navigate)\(/);
  // Pages inside the sheet open others through useSheetExit: on the native sheet that is leaveSheet (hold, let go,
  // dismissTo); the push is only the fallback outside a native sheet (the drawn sheet, other screens).
  assert.match(
    sheet,
    /<GuardedSheet onLeave=\{letGo\}>\s*<SheetExitContext\.Provider value=\{leaveSheet\}>/,
  );
  assert.match(
    editor,
    /export function useSheetExit\(\): \(href: Href\) => void \{\s*const exit = useContext\(SheetExitContext\);\s*const router = useRouter\(\);\s*return exit \?\? \(\(href: Href\) => router\.push\(href\)\);\s*\}/,
  );
  assert.match(
    editor,
    /export function SheetLink\([^)]*\) \{\s*const exit = useSheetExit\(\);\s*return <Button title=\{title\} subtle onPress=\{\(\) => exit\(href\)\} \/>;/,
  );
});

test("U2.2 fix: nothing rendered inside the Start a case sheet pushes or navigates past it", () => {
  const read = (...p: string[]) =>
    readFileSync(join(__dirname, "..", ...p), "utf8");
  // A push from a presented native sheet opens under it, and a dirty draft blocks the swipe down, so such a tap would
  // seem to do nothing. Every link on the page and its Suggestions page goes through useSheetExit.
  const capture = read("features", "capture", "CaptureSheet.tsx");
  assert.doesNotMatch(capture, /router\.(push|navigate)\(/);
  // U2.2b: what More options discloses are SheetRows (rows in the set). U3.2 fix: the board's own Manage board link
  // is a SheetRow too, the first row of that set on a board (no outlined SheetLink button left on the page).
  assert.match(capture, /<SheetRow\s+title="Detailed plan review"\s+href="\/paste-plan\?fields=1"\s*\/>/);
  assert.equal((capture.match(/<SheetLink\b/g) ?? []).length, 0);
  assert.equal(
    (capture.match(/<SheetRow title="Manage board" href="\/board\?manage=1" \/>/g) ?? [])
      .length,
    2,
  );
  assert.match(
    capture,
    /<RowGroup>\s*\{isBoard \? \(\s*<SheetRow title="Manage board" href="\/board\?manage=1" \/>\s*\) : null\}/,
  );
  // Both kinds leave through useSheetExit, never a push of their own.
  const sheet = read("features", "CaseEditorSheet.tsx");
  for (const kind of ["SheetLink", "SheetRow"]) {
    const body = sheet.slice(sheet.indexOf(`export function ${kind}(`));
    assert.match(
      body.slice(0, body.indexOf("\n}\n")),
      /const exit = useSheetExit\(\);\s*return <(Button|Row) title=\{title\}[^>]*onPress=\{\(\) => exit\(href\)\} \/>;/,
    );
  }
  const ask = read("features", "AiAsk.tsx");
  assert.doesNotMatch(ask, /router\.(push|navigate)\(|useRouter/);
  assert.match(ask, /const exit = useSheetExit\(\);/);
  assert.match(ask, /onPress=\{\(\) => exit\("\/account"\)\}/);
  // T-C3.6b: nor does Starting totals, the second sheet with a page of its own; its way in is the row on Progress.
  assert.doesNotMatch(read("features", "log", "StartingTotalsSheet.tsx"), /router\.(push|navigate)\(|useRouter/);
  // T-C3.6c: nor Wrap up, nor the first-run sheet, whose router is asked for one thing: to put its own page away.
  assert.doesNotMatch(read("features", "log", "WrapUp.tsx"), /router\.(push|navigate)\(|useRouter/);
  assert.deepEqual(read("features", "welcome", "FirstRunSheet.tsx").match(/router\.\w+\(/g), ["router.back("]);
  // The replaces (a save into the case page, Fill the plan form) replace the sheet's own route and stay.
  assert.doesNotMatch(capture, /router\.dismissTo\(/);
});

test("U2.2 (B-14b): sheetCover shows the page in front and unlocked, a cover while locked, a blank page in the background", () => {
  assert.equal(sheetCover(false, false), "content");
  assert.equal(sheetCover(true, false), "cover");
  assert.equal(sheetCover(true, true), "blank");
  // GuardedSheet passes `locked || hidden`: every lock state the sheet can be in.
  const sheet = (locked: boolean, hidden: boolean) =>
    sheetCover(locked || hidden, hidden);
  assert.equal(sheet(false, false), "content");
  assert.equal(sheet(true, false), "cover");
  assert.equal(sheet(false, true), "blank");
  assert.equal(sheet(true, true), "blank");
  // Why not useScreenCover(): with a public route focused (the crisis list), the route-based cover is off while locked,
  // and the sheet, still on screen, would show its draft.
  assert.equal(coverScreen(["(tabs)", "or", "crisis"], true, false), false);
  assert.equal(sheet(true, false), "cover");
});

test("U2.2 (Y-11b): the root stack makes /capture a form sheet only on iOS with NATIVE_SHEET", () => {
  const layout = readFileSync(
    join(__dirname, "..", "app", "_layout.tsx"),
    "utf8",
  );
  assert.match(
    layout,
    /import \{ NATIVE_SHEET, nativeSheetOn \} from "\.\.\/content\/shell";/,
  );
  assert.match(
    layout,
    /const SHEET_SCREENS = nativeSheetOn\(Platform\.OS, NATIVE_SHEET\) \? \(\s*<Stack\.Screen\s+name="capture"\s+options=\{\{\s*presentation: "formSheet",\s*sheetGrabberVisible: true,\s*sheetAllowedDetents: \[1\],\s*\}\}\s*\/>\s*\) : null;/,
  );
  // C2.6 (T-C2.6), table procedure (program §4.4): was `(layout.match(/<Stack\.Screen\b/g) ?? []).length` equal to 1. The
  // tabs have one option of their own now, the animation.
  // C3.6b (T-C3.6), table procedure: was ["capture", "(tabs)"], two screens and one presentation. Starting totals is the
  // second sheet that is a page of its own, on the same terms: iOS with NATIVE_SHEET only, at full height.
  assert.match(
    layout,
    /const OWN_PAGE_SHEETS = nativeSheetOn\(Platform\.OS, NATIVE_SHEET\)\s*\? \[\s*<Stack\.Screen\s+name="starting-totals"\s+key="starting-totals"\s+options=\{\{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: \[1\] \}\}\s*\/>,\s*<Stack\.Screen\s+name="wrap-up"\s+key="wrap-up"\s+options=\{\{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: \[1\] \}\}\s*\/>,\s*<Stack\.Screen\s+name="first-run"\s+key="first-run"\s+options=\{\{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: \[1\] \}\}\s*\/>,\s*\]\s*: null;/,
  );
  // C3.6c (T-C3.6), table procedure: was starting-totals alone, here and in the two counts. The two that followed it are on the same terms.
  assert.deepEqual(
    [...layout.matchAll(/<Stack\.Screen\b[^>]*?\bname="([^"]+)"/g)].map((m) => m[1]),
    ["capture", "starting-totals", "wrap-up", "first-run", "(tabs)"],
    "the only per-screen options at the root",
  );
  assert.equal((layout.match(/<Stack\.Screen\b/g) ?? []).length, 5);
  assert.equal((layout.match(/\bpresentation:/g) ?? []).length, 4);
  // Module level, outside the layout, so MotionStack's memo holds.
  assert.ok(
    layout.indexOf("const SHEET_SCREENS") <
      layout.indexOf("export default function RootLayout"),
  );
  const stack = readFileSync(
    join(__dirname, "..", "components", "ui", "MotionStack.tsx"),
    "utf8",
  );
  assert.match(
    stack,
    /function MotionStack\(\{ children \}: \{ children\?: React\.ReactNode \}\)/,
  );
  assert.match(stack, />\s*\{children\}\s*<\/Stack>/);
  assert.match(stack, /export default React\.memo\(MotionStack\);/);
});
