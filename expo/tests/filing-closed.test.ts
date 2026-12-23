/**
 * S-246: ACGME's page closed by the system. The walk against the mock host, with a page that really dies, is
 * tests/e2e/filing-closed.e2e.ts. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { onPageLoaded, PAGE_CLOSED, pageClosed, type Flow, type FlowContext } from "../content/acgme/filingFlow";
import type { FilingState } from "../content/acgme/filingStatus";
import { readBackMismatch } from "../utils/hapticRules";
import { heldBy, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";

const ID = "G-7K3Q9";
const c = row(ID);
const ctx: FlowContext = {
  map: fieldMap, c, intended: intendedValues(c), learned: { entryPath: "/ads/Entry", listPath: "/ads/List" }, now: new Date(2026, 11, 22),
};
const FORM = "https://apps.acgme.org/ads/Entry";
const LIST = "https://apps.acgme.org/ads/List";
/** What features/Refused.tsx takes from React; its effects run at once. */
const HOOKS = { __esModule: true, default: {}, useEffect: (f: () => unknown) => void f(), useRef: () => ({ current: {} }) };

test("S-246: a closed page starts an unsent case over and leaves a sent one on its list check; nothing runs", () => {
  assert.equal(PAGE_CLOSED, "ACGME's page closed while you were away. Sign in again.");
  assert.equal(readBackMismatch(PAGE_CLOSED), false, "it asks for a sign-in; it is no read-back mismatch");
  const learning = { kind: "entry", path: "/ads/Entry" } as const;
  for (const flow of [
    { step: "open" },
    { step: "checking", learning },
    { step: "unhealthy", problems: ["x"] },
    { step: "filled", note: "old" },
  ] as Flow[]) {
    const r = pageClosed(flow);
    assert.deepEqual(r, { flow: { step: "open", note: PAGE_CLOSED }, effects: [] }, flow.step);
    assert.equal(onPageLoaded(ctx, r.flow, FORM).effects.length, 1, "the form is read again when it opens");
  }
  for (const kept of [{ caseDate: "2026-12-01" }, { held: true, seen: true }, { held: true, missed: true }] as Partial<Flow>[]) {
    const r = pageClosed({ step: "submitted", ...kept, learning: { kind: "list", path: "/ads/List" }, note: "old" });
    assert.deepEqual(r, { flow: { step: "submitted", ...kept, learning: undefined, note: PAGE_CLOSED }, effects: [] });
    assert.deepEqual(onPageLoaded(ctx, r.flow, FORM).effects, [], "never filled again");
  }
});

test("S-246: iOS and Android both report the dead page to the filing screen, and the tab itself reloads nothing", () => {
  const s = screen("features/filing/AcgmeTab.tsx", {} as never, {
    "react-native": { Platform: { OS: "ios" }, UIManager: { hasViewManagerConfig: () => true }, Linking: {}, View: "View" },
    "react-native-webview": { WebView: "WebView" },
  });
  let closed = 0;
  const web = () => s.draw("default", { visible: true, height: 560, mode: { kind: "live" }, onClosed: () => closed++ }).find((n) => n.type === "WebView")!;
  web().props.ref.current = { reload: () => assert.fail("reloaded") };
  web().props.onContentProcessDidTerminate({});
  web().props.onRenderProcessGone({});
  assert.equal(closed, 2);
});

for (const [name, state, start] of [["unsent", undefined, FORM], ["submitted", submitted, LIST], ["held", heldBy, LIST]] as [string, FilingState | undefined, string][])
  test(`S-246: ${name} case: the filing screen opens a new tab in view, brings the sentence into view, and runs, reloads and records nothing`, async (t) => {
    const { data } = appStores(t, new Disk());
    await Promise.all(
      [data.acgmeCaseStore, data.filingStore, data.acgmeSiteStore, data.workspaceStore].map((x) => (x as { load(): Promise<unknown> }).load()),
    );
    await data.acgmeCaseStore.update(() => [c]);
    await data.acgmeSiteStore.update(() => ctx.learned);
    if (state) await data.filingStore.update(() => ({ [ID]: state }));
    const before = data.filingStore.snapshot().data;
    const el = (type: unknown, props: object, key?: string) => ({ type, props, key });
    const s = screen("app/file/[id].tsx", data, {
      "react-native": {
        AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
        Platform: { OS: "ios" },
      },
      "react/jsx-runtime": { jsx: el, jsxs: el, Fragment: "Fragment" },
      "expo-router": { useIsFocused: () => true, useRouter: () => ({}), useLocalSearchParams: () => ({ id: ID }) },
      "features/filing/AcgmeTab": { __esModule: true, default: "AcgmeTab", webViewAvailable: () => true, ACGME_START: "https://apps.acgme.org/ads/" },
      "content/acgme/devSite": { acgmeHostMode: () => ({ kind: "live" }), mockListUrl: () => null },
      "features/AppLock": { lockedNow: () => false, useScreenCover: () => false },
    });
    const tab = () => s.draw().find((n) => n.type === "AcgmeTab") as any;
    let script = "";
    tab().props.ref.current = { inject: (x: string) => void (script = x) };
    tab().props.onLoaded(start);
    const nonce = /gasNonce: "(\w+)"/.exec(script)![1]; // Gas waits for this page's reply
    const never = () => assert.fail("the dead page was used");
    tab().props.ref.current = { inject: never, reload: never };
    s.draw().find((n) => n.props.title === "Hide ACGME's page")!.props.onPress();
    assert.equal(tab().props.visible, false);
    const { key } = tab();
    tab().props.onClosed();
    assert.equal(tab().props.visible, true, "the page to sign in on is in view");
    assert.notEqual(tab().key, key);
    assert.equal(tab().props.start, start);
    const says = () => s.draw().map(textIn);
    assert.ok(says().includes(PAGE_CLOSED));
    // Nothing on the screen still acts on the dead page: no button reads it, and its late reply is not heard.
    const again = s.draw().find((n) => /^Check /.test(n.props.title));
    assert.ok(!again || again.props.disabled, again?.props.title);
    tab().props.onMessage(JSON.stringify({ type: "refused", reason: "path", gasNonce: nonce }));
    assert.ok(says().includes(PAGE_CLOSED));
    // The resident may be down at ACGME's page: the sentence, and nothing else, is brought to them, once per close.
    const brought = () => s.draw().filter((n) => n.type === "Revealed") as any[];
    const [sentence] = brought();
    assert.deepEqual([brought().length, sentence.props.say, textIn(sentence)], [1, PAGE_CLOSED, PAGE_CLOSED]);
    // Spoken, and let go of, so the keyboard for ACGME's sign-in does not pull the page back.
    const did: unknown[] = [];
    const revealed = screen("features/Refused.tsx", data, {
      "react-native": { AccessibilityInfo: { announceForAccessibility: (x: string) => did.push(x) }, Platform: { OS: "ios" }, View: "View" },
      "components/ui": { Notice: "Notice", useRevealInScreen: () => (node: unknown) => did.push(node ? "reveal" : "let go") },
      react: HOOKS,
    });
    t.mock.timers.enable({ apis: ["setTimeout"] });
    revealed.draw("Revealed", sentence.props);
    assert.deepEqual(did, ["reveal", PAGE_CLOSED]);
    t.mock.timers.tick(500);
    assert.deepEqual(did, ["reveal", PAGE_CLOSED, "let go"]);
    t.mock.timers.reset();
    tab().props.onLoaded("https://apps.acgme.org/ads/");
    assert.equal(brought()[0].key, sentence.key, "not again when the sign-in page loads");
    tab().props.onClosed();
    assert.notEqual(brought()[0].key, sentence.key, "again when that page closes too");
    assert.deepEqual(data.filingStore.snapshot().data, before);
  });

test("S-246: a page that has just grown shorter is scrolled from where it is, not from its last scroll event", (t) => {
  const scrolled: object[] = [];
  const s = screen("components/ui/index.tsx", {} as never, {
    "expo-router": {
      useNavigation: () => ({ getState: () => undefined, isFocused: () => true, setOptions: () => {} }),
      usePathname: () => `/file/${ID}`, useRoute: () => ({ key: "file" }), useRouter: () => ({}),
    },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
    "features/V1Frame": { useTitleOnScroll: () => ({ onScroll: () => {} }) },
  });
  const at = (y: number, height: number) => ({ measureInWindow: (f: (...box: number[]) => void) => f(0, y, 440, height) });
  const tree = s.draw("Screen", { title: "File to ACGME", back: true });
  // Pro Max, measured on the web export: at 435 the match card went, which left the page at 159 and the sentence under the bar.
  const page = tree.find((n) => n.type === "ScrollView")!.props;
  page.onScroll({ nativeEvent: { contentOffset: { y: 435 } } });
  page.ref.current = { ...at(64, 892), getInnerViewRef: () => at(64 - 159, 1051), scrollTo: (to: object) => scrolled.push(to) };
  const g = globalThis as { requestAnimationFrame?: unknown };
  const was = g.requestAnimationFrame;
  t.after(() => void (g.requestAnimationFrame = was));
  g.requestAnimationFrame = (f: () => void) => f();
  const reveal = tree.map((n) => n.props.value).filter((v) => typeof v === "function").at(-1);
  reveal(at(14, 78));
  assert.deepEqual(scrolled, [{ y: 159 - (64 + 8 - 14), animated: false }]);
});
