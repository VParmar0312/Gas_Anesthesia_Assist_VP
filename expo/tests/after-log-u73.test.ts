/** U7.3: "Anything Dr A prefers?" after one case is logged: once, quietly, never for a batch. Synthetic data only. */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { DELETED_FROM_LOG } from "../content/acgme/trash";
import { page as casePageOf, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22", now = new Date(2026, 11, 22, 12);
const mk = (id: string, more: object = {}): GasCase => newCase(id, row(`G-7K3Q${id}`, TODAY, { procedure: "Lap chole", ...more }), "name", "synthetic", now);
const real = createRequire(__filename);
type After = typeof import("../services/afterLog")["afterLog"];

async function app(t: TestContext, cases: GasCase[] = []) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => cases);
  // One copy for every screen of this launch, over the same stores.
  delete require.cache[require.resolve("../services/afterLog")];
  const shared = real("../services/afterLog") as { afterLog: After };
  const went: string[] = [];
  let leave: (() => void) | undefined;
  // C3.2: MotionLeave as it is with Reduce Motion: a message closed is gone at once (its fade: tests/touch-c32.test.ts).
  const kit = new Proxy({ MotionLeave: ({ children }: { children?: unknown }) => children ?? null } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : k === "__esModule" ? true : typeof k === "string" && /^[A-Z]/.test(k) ? k : () => ({})),
  });
  const modules = {
    "components/ui": kit,
    "services/afterLog": shared,
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/QuickLog": { localDate: () => TODAY },
    "features/log/logBatch": real("../features/log/logBatch"),
    "expo-router": {
      useRouter: () => ({ push: (to: string) => went.push(to), setParams: () => {} }),
      useNavigation: () => ({ setParams() {} }),
      useLocalSearchParams: () => ({}),
      useFocusEffect: (f: () => void | (() => void)) => void (leave = f() ?? leave),
    },
  };
  const stored = () => data.workspaceStore.snapshot().data;
  const log = async (id: string, title?: string) => {
    const c = stored().find((x) => x.id === id)!;
    const flow = screen("features/LogFlow.tsx", data, modules);
    const draw = () => flow.draw("LogFlow", { c, acgme: true, onClose: () => {} });
    for (const q of draw().filter((n) => n.type === "QuestionCard")) q.props.onSkip();
    const tree = draw();
    if (title) return press(tree, title);
    await tree.find((n) => n.type === "AsyncButton")!.props.action();
  };
  const ask = screen("features/attending/AskAfterLog.tsx", data, modules);
  const line = (caseId: string, props: object = {}) => ask.draw("AskAfterLog", { caseId, ...props });
  return { data, modules, went, stored, log, line, after: shared.afterLog, leave: () => leave?.() };
}
const G = (id: string) => `G-7K3Q${id}`;
/** Until what a tap set going is done. */
const until = async (done: () => boolean) => {
  for (let i = 0; i < 400 && !done(); i++) await new Promise((r) => setTimeout(r, 5));
};

test("U7.3: logging one case asks once, on that case's page only, and passing by takes no tap", async (t) => {
  const a = await app(t, [mk("1"), mk("2")]);
  assert.deepEqual(a.line(G("1")), []);
  await a.log("1");
  assert.ok(a.stored()[0].loggedAt);
  assert.ok(a.line(G("1")).some((n) => n.props.title === "Anything Attending A prefers?" && n.props.plain));
  assert.deepEqual(a.line(G("2")), [], "another case's page says nothing");
  a.line(G("1"));
  a.leave();
  assert.deepEqual(a.line(G("1")), [], "gone once the page is left");
  a.after.offer(a.stored()[0].draft);
  assert.deepEqual(a.line(G("1")), [], "once for a case");
  await a.log("2");
  assert.equal(a.line(G("2")).length > 0, true, "the next case is asked about");
});

test("U7.3: at the accessibility sizes the case page draws the line on the page, not over it", async (t) => {
  const a = await app(t, [mk("1")]);
  await a.log("1");
  assert.ok(a.line(G("1"), { where: "footer" }).length);
  assert.deepEqual(a.line(G("1"), { where: "page" }), []);
});

test("U7.3: no question for the sample, without an attending, when it is off, over the filing screen or for a case logged again", async (t) => {
  const again = mk("4");
  const a = await app(t, [mk("1", { sample: true }), mk("2", { attending: "" }), mk("3"), { ...again, history: [...again.history, { at: now.toISOString(), input: "manual", added: DELETED_FROM_LOG }] }]);
  for (const id of ["1", "2", "4"]) {
    await a.log(id);
    assert.ok(a.stored().find((c) => c.id === id)!.loggedAt, id);
    assert.equal(a.after.snapshot(), null, id);
  }
  await a.log("3", "Log and file now");
  await until(() => a.went.length > 0);
  assert.deepEqual(a.went, [`/file/${G("3")}`]);
  assert.equal(a.after.snapshot(), null);
  const b = await app(t, [mk("5")]);
  await b.data.preferencesStore.update((p) => ({ ...p, askPreferences: "off" }));
  await b.log("5");
  assert.equal(b.after.snapshot(), null);
});

test("U7.3: a batch never asks: Log today's cases, and Repeat last × N; one Quick Log save does", async (t) => {
  const a = await app(t, [mk("1"), mk("2")]);
  const batch = screen("features/log/LogTodayButton.tsx", a.data, {
    ...a.modules,
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false } },
  });
  await batch.draw("LogTodayButton").find((n) => n.type === "AsyncButton")!.props.action();
  assert.equal(a.stored().filter((c) => c.loggedAt).length, 2);
  assert.equal(a.after.snapshot(), null);

  const own = Object.fromEntries(["receiptModel", "logListsModel", "tally", "toFinish", "caseLine"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  const quick = screen("features/log/quickLogState.ts", a.data, { ...a.modules, ...own });
  let api!: ReturnType<typeof import("../features/log/quickLogState")["useQuickLogState"]>;
  quick.module.probe = () => void (api = quick.module.useQuickLogState(true));
  const q = () => (quick.draw("probe"), api);
  q().setTally(2);
  q().startLast();
  await until(() => q().savedAll.length === 2);
  assert.equal(a.data.acgmeCaseStore.snapshot().data.length, 4);
  assert.equal(a.after.snapshot(), null, "two copies at once");
  q().startLast();
  await q().save();
  assert.equal(a.data.acgmeCaseStore.snapshot().data.length, 5);
  assert.equal(a.after.snapshot()?.attending, "Attending A");
  // The receipt has the place for one case, not for a batch.
  const saved = a.data.acgmeCaseStore.snapshot().data;
  const receipt = screen("features/log/Receipt.tsx", a.data, { ...a.modules, "features/log/logView": real("../features/log/logView") });
  const has = (savedAll: object[]) =>
    receipt.draw("Receipt", { saved: savedAll.at(-1), savedAll, cases: saved, acgme: true, canFile: false, onFile() {}, onUndo() {} }).some((n) => n.type === "AskAfterLog");
  assert.deepEqual([has(saved.slice(-1)), has(saved.slice(-2))], [true, false]);
});

test("U7.3: the line opens one field; what is typed waits through the lock; saved, it is in the list and the line says so", async (t) => {
  const a = await app(t, [mk("1")]);
  await a.log("1");
  press(a.line(G("1")), "Anything Attending A prefers?");
  const field = () => a.line(G("1")).find((n) => n.type === "Field")!.props;
  assert.match(a.line(G("1")).map(textIn).join(" "), /not about a patient/);
  assert.equal(a.line(G("1")).find((n) => n.type === "CaseEditorSheet")!.props.title, "What they prefer");
  field().onChange("He is so rude, MRN 12345678");
  // The lock takes the OR tab's part away and brings it back anew (B-14b).
  a.leave();
  const back = screen("features/attending/AskAfterLog.tsx", a.data, a.modules).draw("AskAfterLog", { caseId: G("1") });
  assert.equal(back.find((n) => n.type === "Field")!.props.value, "He is so rude, MRN 12345678");
  await assert.rejects(async () => press(a.line(G("1")), "Save preference"), /“rude” is about the person\. Keep it as a note about how to prepare\?/);
  assert.deepEqual(a.data.attendingPrefsStore.snapshot().data, []);
  assert.equal(field().value, "He is so rude, MRN 12345678", "left to rewrite");
  field().onChange("Art line first, MRN 12345678");
  await press(a.line(G("1")), "Save preference");
  assert.deepEqual(a.data.attendingPrefsStore.snapshot().data.map((x) => [x.name, x.items]), [["Attending A", ["Art line first, [ID]"]]]);
  assert.equal(a.line(G("1"))[0].props.message, "Saved to Attending A's preferences. Taken out on this phone: 1 record or ID number.");
  assert.equal(a.line(G("1")).length, 1, "the field is closed");
});

test("U7.3: on a page with its own message line, \"Saved\" takes the place of \"Logged\", and one message shows", async (t) => {
  const a = await app(t, [mk("1")]);
  await a.log("1");
  const said: string[] = [];
  const draw = () => a.line(G("1"), { say: (m: string) => said.push(m) });
  press(draw(), "Anything Attending A prefers?");
  draw().find((n) => n.type === "Field")!.props.onChange("Art line first");
  await press(draw(), "Save preference");
  assert.deepEqual(said, ["Saved to Attending A's preferences."]);
  assert.deepEqual(draw(), []);
});

test("U7.3: at the largest text \"Saved\" stays on the page: the footer's message would cover the OR tab's Crisis chip", async (t) => {
  const a = await app(t, [mk("1")]);
  await a.log("1");
  const large = { "react-native": { Platform: { OS: "ios" }, useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 3.571 }) }, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.786 } };
  const ask = screen("features/attending/AskAfterLog.tsx", a.data, { ...a.modules, ...large });
  const said: string[] = [];
  const draw = (where = "page") => ask.draw("AskAfterLog", { where, say: (m: string) => said.push(m) });
  assert.deepEqual(draw("footer"), []);
  press(draw(), "Anything Attending A prefers?");
  draw().find((n) => n.type === "Field")!.props.onChange("Art line first, MRN 12345678");
  await press(draw(), "Save preference");
  assert.deepEqual(said, [], "nothing for the footer");
  assert.deepEqual(draw("footer"), []);
  assert.deepEqual(draw().map((n) => [n.type, n.props.message]), [["Toast", "Saved to Attending A's preferences. Taken out on this phone: 1 record or ID number."]]);
});

test("U7.3: an attending corrected after the case was logged is the one asked about, and the note is kept under", async (t) => {
  const a = await app(t, [mk("1")]);
  await a.log("1");
  await a.data.acgmeCaseStore.update((v) => v.map((c) => (c.caseId === G("1") ? { ...c, attending: "Attending C" } : c)));
  press(a.line(G("1")), "Anything Attending C prefers?");
  a.line(G("1")).find((n) => n.type === "Field")!.props.onChange("Art line first");
  await press(a.line(G("1")), "Save preference");
  assert.deepEqual(a.data.attendingPrefsStore.snapshot().data.map((x) => [x.name, x.items]), [["Attending C", ["Art line first"]]]);
});

test("U7.3: a field with text in it is not taken by the next logged case; an empty one is", async (t) => {
  const a = await app(t);
  const c = (id: string) => casePageOf(id, G(id)).draft;
  a.after.offer(c("1"));
  a.after.change({ open: true, text: "Warm room" });
  a.after.offer(c("2"));
  assert.deepEqual([a.after.snapshot()!.caseId, a.after.snapshot()!.text], [G("1"), "Warm room"]);
  a.after.change({ text: " " });
  a.after.offer(c("2"));
  assert.deepEqual(a.after.snapshot(), { caseId: G("2"), attending: "Attending A", text: "", open: false });
});

test("U7.3: on the OR tab the line is with the next case, above its own button; with no case left, over what was logged", async (t) => {
  const a = await app(t, [mk("1"), mk("2", { attending: "Dr Next" })]);
  const lock = { locked: false, hidden: false };
  const tab = screen("app/(tabs)/or/index.tsx", a.data, {
    ...a.modules,
    "features/AppLock": { useLock: () => lock, UnlockCard: "UnlockCard" },
    "expo-router": { ...a.modules["expo-router"], useNavigation: () => ({ addListener: () => () => {} }), useIsFocused: () => true },
    "features/dev/crashProbe": { crashProbe: () => {} },
    "features/case/orCaseCards": real("../features/case/orCaseCards"),
    "features/case/caseStatus": real("../features/case/caseStatus"),
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => null, isPending: () => false } },
    "services/shell": { useNativeShellPossible: () => false },
  });
  /** What a page's own AskAfterLog draws, and where: the case's page, or the tab itself. */
  const lines = () => {
    const tree = tab.draw();
    const at = tree.find((n) => n.type === "CasePage");
    const own = at ? footer(at.props) : [];
    const title = (p: object) => a.line(G("0"), { caseId: undefined, ...p }).find((n) => n.type === "Button")?.props.title;
    return { next: own.map((n) => title(n.props)).filter(Boolean), tab: tree.filter((n) => n.type === "AskAfterLog").map((n) => title(n.props)).filter(Boolean), id: at?.props.c.id };
  };
  const body = screen("features/case/CasePage.tsx", a.data, {
    ...a.modules,
    "expo-router": { ...a.modules["expo-router"], useIsFocused: () => true },
    "features/case/usePageState": { useFeedback: () => ({ shown: {}, say: () => {}, hush: () => {} }), useOpenedInRoom: () => {}, usePendingDelete: () => ({}), CaseSay: { Provider: "Provider" }, InRoom: { Provider: "Provider" }, ShownCase: { Provider: "Provider" } },
    "features/case/caseView": real("../features/case/caseView"),
    "features/case/FinishCase": { useLogStatus: () => ({ sent: false }) },
    "features/case/usePageSettled": { usePageSettled: (x: boolean) => x },
  });
  const footer = (props: object) => body.draw("CasePage", props).filter((n) => n.type === "AskAfterLog");
  const first = lines();
  await a.log(first.id);
  const logged = a.stored().find((c) => c.id === first.id)!.draft.attending;
  const next = lines();
  assert.notEqual(next.id, first.id);
  assert.deepEqual([next.next, next.tab], [[`Anything ${logged} prefers?`], []]);
  lock.locked = true;
  assert.deepEqual([lines().next, lines().tab], [[], []]);
  lock.locked = false;
  await a.log(next.id);
  assert.deepEqual([lines().next, lines().tab], [[], [`Anything ${a.stored().find((c) => c.id === next.id)!.draft.attending} prefers?`]]);
  const order = tab.draw().map((n) => n.type);
  assert.ok(order.indexOf("AskAfterLog") < order.indexOf("CaseCard"), "above the list of the day, which can be long");
});

test("U7.3: Erase on the Account page also forgets the line and what is typed in it, so the next case is asked about", async (t) => {
  const a = await app(t);
  a.after.offer(casePageOf("1", G("1")).draft);
  a.after.change({ open: true, text: "Art line first" });
  const account = screen("app/account.tsx", a.data, {
    ...a.modules,
    "services/supabase": { supabase: () => ({ auth: { signOut: async () => ({ error: null }) } }), keychain: () => null },
    "services/supabaseCore": { functionInvoker: () => async () => ({ status: 200, body: { deleted: true } }), chunkedStore: () => null },
    "features/useAccount": { useAccount: () => ({ email: "resident@example.com", loaded: true }) },
    "expo-notifications": { cancelAllScheduledNotificationsAsync: async () => {} },
  });
  const words = (await import("../content/account")).DELETE_ACCOUNT;
  await press(account.draw(), words.open);
  account.draw().find((n) => n.type === "Check")!.props.onPress();
  await press(account.draw(), words.confirmErase);
  assert.equal(a.after.snapshot(), null);
  a.after.offer(casePageOf("1", G("1")).draft);
  assert.equal(a.after.snapshot()?.caseId, G("1"), "a new start: nothing was asked yet");
});

test("U7.3: text left open for hours no longer holds back the question for the next case", async (t) => {
  const a = await app(t);
  t.mock.timers.enable({ apis: ["Date"], now });
  a.after.offer(casePageOf("1", G("1")).draft);
  a.after.change({ open: true, text: "Warm room" });
  t.mock.timers.setTime(now.getTime() + 11 * 3600e3);
  a.after.offer(casePageOf("2", G("2")).draft);
  assert.equal(a.after.snapshot()!.text, "Warm room", "also past midnight, on a night call");
  t.mock.timers.setTime(now.getTime() + 13 * 3600e3);
  a.after.offer(casePageOf("3", G("3")).draft);
  assert.deepEqual([a.after.snapshot()!.caseId, a.after.snapshot()!.text], [G("3"), ""]);
});
