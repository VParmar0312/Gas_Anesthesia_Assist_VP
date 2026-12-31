/**
 * S-948: while a case is in the room, its card on Today and on Plan opens the OR tab, which is its page, and Back there leads to the
 * tab the card is on. It opened a second page of the same case. Synthetic cases only.
 */
import assert from "node:assert/strict";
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

const now = new Date();
const day = (n: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const TODAY = day(0);
const mk = (id: string, date = TODAY): GasCase => newCase(id, row(`G-7K3Q${id}`, date, { procedure: `Synthetic ${id}` }), "name", "synthetic", now);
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
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("1"), mk("2")]);
  const went: unknown[] = [];
  let params: { from?: string } = {};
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
  for (const from of ["/today", "/plan"] as const) {
    went.length = 0;
    made().module.useRoomPage(from)("1");
    await new Promise(setImmediate);
    assert.deepEqual(went, [["dismissTo", roomHref(from)]], "never a second page over what was left open on OR");
    assert.ok(data.workspaceStore.snapshot().data.find((c) => c.id === "1")!.roomAt, "S-241: it stays the current case past midnight");
    params = { from };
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
    params = { from };
    use();
    tapped();
    use();
    assert.equal(back, undefined, "a tap on the OR tab is a new way in");
  }
  for (const other of [undefined, "", "/log", "/or", "https://example.org", ["/plan"]]) assert.equal(roomBackTarget(other), undefined);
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
