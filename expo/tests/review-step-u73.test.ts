/**
 * F-09 (U7.3): the review step says in one line how many preferences the plan's attending has saved. It proposes nothing
 * from the plan's own words and keeps nothing (F-09a was measured and left out). Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { addAttendingPrefs, newCase } from "../content/caseWorkspace";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22", now = new Date(2026, 11, 22, 12);
const DAY = { today: TODAY, date: TODAY, choice: "today", choose: () => {}, retain: () => {}, reset: () => {} };
const PLAN = "62M lap chole at Main OR with Dr Quill, GETA with a grade 1 view, ASA 2. Dr Quill likes sux for RSI. Pt of Dr Quill wants spinal. Dr Quill likes Dr Lee's bougie trick.";
const LINE = /saved preference/;
const real = createRequire(__filename);
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
type Data = Parameters<typeof screen>[1];

async function phone(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => [row("G-7K3Q9", "2026-12-01", { attending: "Dr Quill" })]);
  await data.preferencesStore.update((p) => ({ ...p, homeSite: "Main OR" }));
  const keep = (name: string, ...items: string[]) => data.attendingPrefsStore.update(() => [{ name, items, updatedAt: now.toISOString() }]);
  return { data, keep, saved: () => data.attendingPrefsStore.snapshot().data.map((l) => [l.name, ...l.items]) };
}
/** The part as the screen draws it, with the props the screen gave it. */
const part = (data: Data, tree: Tree) => {
  const found = tree.find((n) => n.type === "PlanPrefs");
  return found ? screen("features/attending/PlanPrefs.tsx", data).draw("PlanPrefs", found.props) : [];
};
const line = (data: Data, tree: Tree) => part(data, tree).filter((n) => n.type === "Txt" && LINE.test(textIn(n))).map(textIn);
/** Taps whatever it offers to keep. */
const tickAll = (data: Data, tree: Tree) => part(data, tree).forEach((n) => n.props.onPress?.());

async function pastePlan(t: TestContext, params: object = {}, plan = PLAN) {
  const p = await phone(t);
  const s = screen("app/paste-plan.tsx", p.data, {
    "expo-router": { useLocalSearchParams: () => ({ fields: "1", ...params }), useRouter: () => ({ push: () => {}, replace: () => {} }), Redirect: "Redirect" },
    "services/useServiceDay": { useServiceDay: () => DAY },
    "features/DeidReview": { __esModule: true, default: "DeidReview" },
    "services/caseBuild": { buildInBackground: () => {} },
  });
  const read = async () => {
    s.draw().find((n) => n.type === "Field")!.props.onChange(plan);
    await press(s.draw(), "Check for identifiers");
    const review = s.draw().find((n) => n.type === "DeidReview")!;
    // The resident keeps every word, "Dr Lee's" included.
    review.props.onAccept(plan);
    const band = s.draw().find((n) => n.type === "Choice" && n.props.label === "Patient age band");
    band?.props.onChange(band.props.options[3]);
    return s.draw();
  };
  return { ...p, draw: () => s.draw(), read };
}

async function capture(t: TestContext, params: object = {}) {
  const p = await phone(t);
  const s = screen("features/capture/CaptureSheet.tsx", p.data, {
    "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }), useIsFocused: () => true },
    "services/useServiceDay": { useServiceDay: () => DAY },
    "services/caseBuild": { buildInBackground: () => {} },
    "services/captureNote": { captureNote: { forget: async () => {}, get: () => undefined, subscribe: () => () => {} }, stillHolds: () => true },
    "features/capture/readCapture": real("../features/capture/readCapture"),
    "features/capture/boardStaff": real("../features/capture/boardStaff"),
  }, true);
  const read = async (text: string) => {
    s.draw();
    s.draw().find((n) => n.type === "Field")!.props.onChange(text);
    s.draw();
    await new Promise((r) => setTimeout(r, 350));
    return s.draw();
  };
  return { ...p, draw: () => s.draw(), read };
}
const SAMPLE = newCase("s1", row("G-7K3Q1", TODAY, { attending: "Sample attending", procedure: "Lap chole", sample: true }), "name", "synthetic", now);

test("U7.3: a plan's own words about its attending are never offered as a preference nor kept, on either review step", async (t) => {
  for (const button of ["Start a case from this plan", "Add to tonight's board"]) {
    const a = await pastePlan(t);
    tickAll(a.data, await a.read());
    assert.deepEqual(part(a.data, a.draw()).map((n) => n.props.label ?? textIn(n)), [], "no list yet, so no line");
    await press(a.draw(), button);
    assert.deepEqual(a.saved(), [], button);
    assert.equal(a.data.workspaceStore.snapshot().data.length + a.data.boardStore.snapshot().data.length, 1, button);
  }
  const b = await capture(t);
  tickAll(b.data, await b.read(PLAN));
  await press(b.draw(), "Build case");
  await press(b.draw(), "Looks right");
  assert.equal(b.data.workspaceStore.snapshot().data.length, 1);
  assert.deepEqual(b.saved(), []);
});

test("U7.3: text added to the welcome sample keeps nothing under its made-up attending, and says nothing of them", async (t) => {
  const words = "Attending prefers sux for RSI. Two large IVs.";
  const a = await pastePlan(t, { into: "s1" }, words);
  await a.data.workspaceStore.update(() => [SAMPLE]);
  tickAll(a.data, await a.read());
  await press(a.draw(), "Add to this case");
  assert.deepEqual(a.saved(), []);
  const b = await capture(t, { into: "s1" });
  await b.data.workspaceStore.update(() => [SAMPLE]);
  tickAll(b.data, await b.read(words));
  await press(b.draw(), "Add to this case");
  assert.deepEqual(b.saved(), []);
  const c = await capture(t, { into: "s1" });
  await c.data.workspaceStore.update(() => [SAMPLE]);
  await c.keep("Sample attending", "Warm room");
  assert.deepEqual(line(c.data, await c.read(words)), []);
});

test("F-09: the attending's list is told in one line on both review steps, and still fills the case", async (t) => {
  const a = await pastePlan(t);
  await a.keep("Dr Quill", "Sux for RSI", "Warm the room");
  assert.deepEqual(line(a.data, await a.read()), ["Dr Quill has 2 saved preferences. Add them from the case page."]);
  await press(a.draw(), "Start a case from this plan");
  const r = addAttendingPrefs(a.data.workspaceStore.snapshot().data[0], a.data.attendingPrefsStore.snapshot().data[0], now);
  assert.deepEqual(r.case.checklist.slice(-2).map((i) => [i.text, i.done]), [["Sux for RSI", false], ["Warm the room", false]]);
  const b = await capture(t);
  await b.keep("Dr Quill", "Sux for RSI");
  assert.deepEqual(line(b.data, await b.read(PLAN)), ["Dr Quill has 1 saved preference. Add it from the case page."]);
  assert.deepEqual(line(b.data, await b.read("lap chole 45F GETA Dr Quill likes sux\nTURP 71M spinal\nhip ORIF 80F spinal")), [], "not for a board");
});
