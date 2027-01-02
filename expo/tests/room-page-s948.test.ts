/**
 * S-948: while a case is in the room, its card on Today and on Plan opens the OR tab, which is its page, and Back there leads to the
 * tab the card is on. It opened a second page of the same case. Synthetic cases only.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { currentCase, markInRoom, roomCase } from "../content/caseNow";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { roomBackTarget, roomHref } from "../content/routes";
import { planSections } from "../features/plan/planModel";
import { todayView } from "../features/today/todayView";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen } from "./helpers/screen";
import { fileText } from "./helpers/source";

const real = createRequire(__filename);
const now = new Date();
const day = (n: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const TODAY = day(0);
const mk = (id: string, date = TODAY, at = now): GasCase => newCase(id, row(`G-7K3Q${id}`, date, { procedure: `Synthetic ${id}` }), "name", "synthetic", at);
const plan = (cases: GasCase[]) => planSections(cases, TODAY).flatMap((s) => s.cards).filter((c) => c.inRoom).map((c) => c.id);
const onToday = (cases: GasCase[]) => {
  const v = todayView({ work: cases, log: [], today: TODAY, acgme: true });
  return [v.hero, ...v.more].filter((c) => c?.inRoom).map((c) => c!.inRoom);
};

test("S-948: the case in the room is the one the OR tab shows, today's or one from before midnight; tomorrow's is not", () => {
  const [a, b, tomorrow, last] = [mk("1"), mk("2"), mk("3", day(1)), mk("4", day(-1))];
  assert.equal(roomCase([], TODAY), undefined);
  assert.equal(roomCase([tomorrow], TODAY), undefined, "OR opens it the evening before; nobody is in the room");
  assert.equal(currentCase([tomorrow], TODAY).current?.id, "3");
  for (const [cases, id] of [[[a, b], "1"], [markInRoom([a, b], "2", now), "2"], [markInRoom([a, last], "4", now), "4"]] as const) {
    assert.equal(roomCase([...cases], TODAY)?.id, id);
    assert.deepEqual([plan([...cases]), onToday([...cases])], [[id], [id]], "one card on Plan and one on Today");
  }
  const logged = { ...a, loggedAt: now.toISOString() };
  assert.deepEqual([plan([logged]), onToday([logged])], [[], []]);
  assert.deepEqual([plan([tomorrow]), onToday([tomorrow])], [[], []]);
});

test("S-948: its card opens the OR tab and keeps the case the current one; Back leads to the card's tab, once", async (t) => {
  // S-1002: the case starts before midnight on its own service day and is still current one hour later.
  const lastNight = new Date(2027, 0, 1, 23, 30);
  const now = new Date(2027, 0, 2, 0, 30);
  t.mock.timers.enable({ apis: ["Date"], now });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("1", "2027-01-01", lastNight), mk("2", "2027-01-02", now)]);
  const went: unknown[] = [];
  let params: { from?: string; prep?: string } = {};
  let tapped = () => {};
  const made = () =>
    screen("features/case/useRoomPage.ts", data, {
      "expo-router": {
        useRouter: () => ({ navigate: (to: unknown) => void went.push(to), dismissTo: (to: unknown) => void went.push(["dismissTo", to]) }),
        useLocalSearchParams: () => params,
        useNavigation: () => ({
          setParams: (p: object) => void (params = { ...params, ...p }),
          getParent: () => ({ addListener: (_type: string, f: () => void) => ((tapped = f), () => {}) }),
        }),
      },
      "features/case/saveCase": { markRoom: (id: string) => data.workspaceStore.update((v) => markInRoom(v, id, now)) },
    }, true);
  await data.workspaceStore.update((v) => markInRoom(v, "1", lastNight));
  const roomAt = (id: string) => data.workspaceStore.snapshot().data.find((c) => c.id === id)!.roomAt;
  assert.equal(roomAt("1"), lastNight.toISOString());
  assert.equal(roomAt("2"), undefined);
  assert.equal(roomCase(data.workspaceStore.snapshot().data, "2027-01-02")?.id, "1");
  for (const from of ["/today", "/plan"] as const) {
    went.length = 0;
    made().module.useRoomPage(from)("1");
    await new Promise(setImmediate);
    assert.deepEqual(went, [["dismissTo", roomHref(from)]], "never a second page over what was left open on OR");
    assert.equal(roomAt("1"), now.toISOString(), "S-241: it stays the current case past midnight");
    // One that nobody has worked on yet, only the first of today's: on Prep, as its own page opened, and the press is no work on it.
    made().module.useRoomPage(from)("2");
    await new Promise(setImmediate);
    assert.deepEqual(went.pop(), ["dismissTo", { pathname: "/(tabs)/or", params: { from, prep: "2" } }]);
    assert.equal(roomAt("2"), undefined);
    /** The OR page as it is mounted; what it answers at each draw for the case it shows, none under the lock. */
    const tab = () => {
      const hook = made();
      let is = "";
      return (id?: string) => {
        hook.module.Probe = function Probe() {
          is = hook.module.useRoomStage(data.workspaceStore.snapshot().data.find((c) => c.id === id));
          return null;
        };
        hook.draw("Probe");
        return is;
      };
    };
    const stage = (id: string) => tab()(id);
    params = { from, prep: "2" };
    assert.deepEqual([stage("2"), stage("1")], ["prep", "room"], "only that case");
    const open = tab();
    const passing = tab();
    assert.deepEqual([open("2"), passing("2")], ["prep", "prep"]);
    await data.workspaceStore.update((v) => markInRoom(v, "2", now));
    assert.equal(open("2"), "prep", "work on Prep does not turn the page under the finger");
    open();
    assert.deepEqual([open("2"), open("2")], ["room", "room"], "after the lock its page comes up anew, and it was worked on");
    assert.deepEqual([passing("1"), passing("2")], ["room", "room"], "and so after another case was the current one");
    assert.equal(stage("2"), "room", "the address outlives the first work on it");
    await data.workspaceStore.update((v) => v.map((c) => ({ ...c, roomAt: c.id === "1" ? now.toISOString() : undefined })));
    const hook = made();
    let back: undefined | (() => void);
    const use = () => {
      hook.module.Probe = function Probe() {
        back = hook.module.useRoomBack();
        return null;
      };
      hook.draw("Probe");
    };
    use();
    back!();
    assert.equal(went.at(-1), from);
    use();
    assert.equal(back, undefined, "said once");
    assert.deepEqual([params.prep, stage("2")], [undefined, "room"], "OR opened by its own tab shows In room");
    params = { from, prep: "2" };
    use();
    tapped();
    use();
    assert.equal(back, undefined, "a tap on the OR tab is a new way in");
    assert.equal(stage("2"), "room");
  }
  for (const other of [undefined, "", "/log", "/or", "https://example.org", ["/plan"]]) assert.equal(roomBackTarget(other), undefined);
});

test("S-948: Prep, In room, the lock: the OR page brings a case that was worked on back in In room, and one that was not on Prep", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("1")]);
  const lock = { locked: false, hidden: false };
  const params: { from: string; prep?: string } = { from: "/plan", prep: "1" };
  const tab = screen("app/(tabs)/or/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { useLock: () => lock, UnlockCard: "UnlockCard" },
    "expo-router": { useRouter: () => ({}), useLocalSearchParams: () => params, useNavigation: () => ({ setParams() {}, getParent: () => undefined }), useIsFocused: () => true },
    "features/case/orCaseCards": real("../features/case/orCaseCards"),
    "features/case/caseStatus": real("../features/case/caseStatus"),
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => null, isPending: () => false } },
    "services/shell": { useNativeShellPossible: () => false },
  });
  /** On which stage the case's page is drawn; it is a new page each time it was gone before. */
  const opens = () => tab.draw().find((n) => n.type === "CasePage")?.props.initialStage;
  const relock = () => {
    lock.locked = true;
    assert.equal(opens(), undefined);
    lock.locked = false;
    return opens();
  };
  assert.deepEqual([opens(), relock()], ["prep", "prep"]);
  await data.workspaceStore.update((v) => markInRoom(v, "1", now));
  assert.equal(opens(), "prep", "the page that is there keeps its answer; the resident's own choice stands over it (CasePage)");
  assert.deepEqual([relock(), relock()], ["room", "room"]);
});

test("S-948: Today, Plan, the In room bar and the OR tab use the one rule", () => {
  const flat = (f: string) => fileText(f).replace(/\s+/g, " ");
  assert.match(flat("app/(tabs)/today/index.tsx"), /const openInRoom = useRoomPage\("\/today"\);/);
  assert.match(flat("app/(tabs)/today/index.tsx"), /onPress=\{\(\) => c\.inRoom \? openInRoom\(c\.inRoom\) : router\.push\(/);
  assert.match(flat("app/(tabs)/plan/index.tsx"), /const openInRoom = useRoomPage\("\/plan"\);/);
  assert.match(flat("app/(tabs)/plan/index.tsx"), /onPress=\{\(\) => \(c\.inRoom \? openInRoom\(c\.id\) : router\.push\(c\.href as never\)\)\}/);
  assert.match(flat("components/shell/NativeShellTabs.ios.tsx"), /const current = roomCase\(cases, today\);/);
  // With a case and, once it is logged, without one: the way back does not go with the case.
  assert.equal(fileText("app/(tabs)/or/index.tsx").split("onBack={roomBack}").length - 1, 2);
});
