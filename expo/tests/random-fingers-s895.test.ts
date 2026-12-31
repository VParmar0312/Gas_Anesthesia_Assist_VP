/**
 * S-895: thousands of made-up movements of one to three fingers over Crisis and the rows round it, on React Native's installed touch
 * code. Two rules hold in each: a row acts only if no finger came down on Crisis since its own did, and a finger lifted where it came
 * down on Crisis opens the list, once. The runs are the same each time; a failure names its seed and what the fingers did.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { nativeBinary } from "./helpers/nativeBinary";
import { Box, pressable, touchPhone } from "./helpers/touchPhone";

const RUNS = 4000;
const PLACES = {
  row: [100, 400], "row/label": [140, 410], second: [100, 220], "second/label": [150, 230], Crisis: [310, 40], "Crisis/label": [325, 40], page: [100, 700],
} as const;
type Place = keyof typeof PLACES;
type Finger = { on: Place; from: number[]; at: number[]; still: boolean; refused: boolean; acts: number };
const control = (p: Place) => p.split("/")[0];

/** Numbers that look random and are the same for the same seed (mulberry32). */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function screen(t: TestContext) {
  const guard = await import("../utils/tapGuard");
  const spot = guard.spotGuard(() => Date.now());
  const bin = nativeBinary({ present: [], given: { "utils/tapGuard": { ...guard, spot } } });
  t.after(() => bin.close());
  const { Pressable } = bin.load("components/ui/Pressable");
  const did: string[] = [];
  const draw = (name: string, more = {}) => bin.h(Pressable, { key: name, testID: name, onPress: () => did.push(name), ...more });
  const tree = await bin.render(bin.h("View", {}, draw("row", { onLongPress: () => did.push("row") }), draw("second"), draw("Crisis", { anyFinger: true })));
  let touching = false;
  const root = new Box("root", { onStartShouldSetResponderCapture: (e: any) => (spot.down(e.nativeEvent.pageX, e.nativeEvent.pageY, e.nativeEvent.touches.length), false) }, null);
  const page = new Box("page", { onScrollShouldSetResponder: () => touching, onTouchStart: () => (touching = true), onTouchEnd: (e: any) => (touching = e.nativeEvent.touches.length > 0) }, root);
  const boxes = { page } as Record<Place, Box>;
  for (const [name, rect] of [["row", [0, 380, 390, 60]], ["second", [0, 200, 390, 60]], ["Crisis", [283, 16, 76, 48]]] as [Place, number[]][]) {
    boxes[name] = new Box(name, pressable(tree.find((n: any) => n.props.testID === name)!.props), page, rect);
    boxes[`${name}/label` as Place] = new Box(`${name}/label`, {}, boxes[name]);
  }
  return { did, spot, boxes };
}

function run(t: TestContext, { did, spot, boxes }: Awaited<ReturnType<typeof screen>>, seed: number, most: number) {
  const roll = dice(seed);
  const pick = <T,>(x: readonly T[]) => x[Math.floor(roll() * x.length)];
  const phone = touchPhone({ fingers: !!(seed & 1), views: !!(seed & 2) });
  const down = new Map<number, Finger>();
  const log: string[] = [];
  /** What Crisis had come to as each row's own press began. */
  const begun: Record<string, number[]> = {};
  let crisis = 0, acts = 0;
  const fail = (what: string) => assert.fail(`${what}\n  seed ${seed}, up to ${most} finger(s): ${log.join("; ")}`);
  const look = (lifted: Finger[] = []) => {
    for (const name of did.splice(0)) {
      if (name !== "Crisis") {
        if (!begun[name]?.includes(crisis)) fail(`${name} acted, though a finger came down on Crisis after its own`);
      } else {
        crisis++;
        acts++;
        if (!lifted.some((f) => control(f.on) === "Crisis")) fail("Crisis opened, and no finger was lifted from it");
      }
    }
  };
  const land = () => {
    const free = [0, 1, 2].slice(0, most).filter((i) => !down.has(i)).slice(0, roll() < 0.4 ? 2 : 1);
    if (!free.length) return;
    const list = free.map((i) => ({ i, on: pick(Object.keys(PLACES) as Place[]), dx: Math.floor(roll() * 12), dy: Math.floor(roll() * 6) }));
    log.push(`down ${list.map((l) => `${l.i} on ${l.on}`).join(" and ")}`);
    const before = new Set([...down.values()].map((f) => control(f.on)));
    phone.down(list.map((l) => [l.i, PLACES[l.on][0] + l.dx, PLACES[l.on][1] + l.dy, boxes[l.on]]));
    const refused = spot.refused();
    const was = crisis;
    if (!refused && list.some((l) => control(l.on) === "Crisis")) crisis++;
    // Of a row and Crisis touched in one frame, either may be told first. Once Crisis has opened, neither is newer than it.
    for (const l of list) if (!before.has(control(l.on))) begun[control(l.on)] = [was, crisis];
    for (const l of list) {
      const from = [PLACES[l.on][0] + l.dx, PLACES[l.on][1] + l.dy];
      down.set(l.i, { on: l.on, from, at: [...from], still: true, refused, acts });
    }
    look();
  };
  const move = () => {
    const far = roll() < 0.25 ? 90 : 2;
    const list = [...down].filter(() => roll() < 0.7).map(([i, f]) => {
      f.at = roll() < 0.3 ? [...f.from] : f.at.map((x) => x + Math.floor((roll() - 0.5) * far));
      if (Math.hypot(f.at[0] - f.from[0], f.at[1] - f.from[1]) > 10) f.still = false;
      return [i, ...f.at] as [number, number, number];
    });
    if (!list.length) return;
    log.push(`move ${list.map(([i, x, y]) => `${i} to ${x},${y}`).join(" and ")}`);
    phone.move(list);
    look();
  };
  const lift = () => {
    const ids = [...down.keys()].filter(() => roll() < 0.5);
    if (!ids.length) ids.push([...down.keys()][0]);
    const lifted = ids.map((i) => down.get(i)!);
    log.push(`up ${ids.join(" and ")}`);
    const were = acts;
    phone.up(ids);
    ids.forEach((i) => down.delete(i));
    look(lifted);
    if (acts > were + 1) fail("Crisis opened twice");
    if (acts === were && lifted.some((f) => control(f.on) === "Crisis" && f.still && !f.refused && f.acts === were)) fail("Crisis did not open");
  };
  const other = () => {
    const what = pick(["wait", "wait", "scroll", "change"]);
    log.push(what);
    if (what === "wait") t.mock.timers.tick(pick([20, 100, 600]));
    else if (what === "scroll" && down.size) phone.scrolled(boxes.page);
    else if (what === "change") spot.changed();
    look();
  };
  for (let i = 6 + Math.floor(roll() * 14); i > 0; i--) pick([land, land, down.size ? move : land, down.size ? lift : land, other])();
  while (down.size) lift();
  t.mock.timers.tick(2000);
  look();
  return acts;
}

for (const most of [1, 2, 3])
  test(`S-895: ${RUNS} runs of up to ${most} finger(s): no row acts over Crisis, and Crisis opens once for each finger lifted from it`, async (t) => {
    const s = await screen(t);
    t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10_000 });
    let opened = 0;
    for (let seed = 1; seed <= RUNS; seed++) opened += run(t, s, seed, most);
    assert.ok(opened > RUNS / 4, `Crisis was opened ${opened} times`);
  });
