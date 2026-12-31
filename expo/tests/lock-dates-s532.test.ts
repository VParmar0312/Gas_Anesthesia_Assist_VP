// S-532 (B-14b): Gas takes the residency form away while it is locked, on Today's training card and on the first-run
// sheet. A start and a program length typed there are still there after the unlock. Synthetic data only.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen } from "./helpers/screen";
import { firstRun } from "./helpers/sheetPages";

const START = "Residency start (YYYY-MM-DD)";
const LENGTH = "Program length";
async function open(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const lock = { locked: false };
  const modules = {
    "features/AppLock": {
      useLock: () => lock,
      Private: ({ children, fallback = { type: "UnlockCard", props: {} } }: any) => (lock.locked ? fallback : children),
      GuardedModal: "GuardedModal",
    },
    "expo-router": { useRouter: () => ({ push: () => {} }), useIsFocused: () => true },
    "services/useServiceDay": { useLocalDay: () => "2026-12-23" },
  };
  return { data, lock, modules };
}

test("S-532: Today's training card keeps the site, start and length typed before the lock, and saves them", async (t) => {
  const { data, lock, modules } = await open(t);
  const card = screen("features/TrainingSetup.tsx", data, modules);
  const draw = () => card.draw("TrainingQuestion");
  const field = (label: string) => draw().find((n) => n.props.label === label)?.props;
  field("Main site (optional)")!.onChange("Synthetic Gen");
  field(START)!.onChange("2025-07-0");
  field(LENGTH)!.onChange("4 years");
  lock.locked = true;
  assert.deepEqual(draw(), []);
  lock.locked = false;
  assert.deepEqual(["Main site (optional)", START, LENGTH].map((x) => field(x)!.value), ["Synthetic Gen", "2025-07-0", "4 years"]);
  field(START)!.onChange("2025-07-01");
  await press(draw(), "Save");
  const { residencyStart, residencyYears } = data.preferencesStore.snapshot().data;
  assert.deepEqual([residencyStart, residencyYears], ["2025-07-01", "4"]);
});

test("S-532: a form with no owner's state starts from the residency on file and keeps its own", async (t) => {
  const { data, modules } = await open(t);
  const form = screen("features/TrainingSetup.tsx", data, modules);
  const values = (props?: object) => form.draw("ResidencyForm", props).filter((n) => n.props.label).map((n) => n.props.value);
  assert.deepEqual(values({ saved: { start: "2024-07-01", years: 4 } }), ["2024-07-01", "4 years"]);
  const empty = screen("features/TrainingSetup.tsx", data, modules);
  const draw = () => empty.draw("ResidencyForm");
  assert.deepEqual(draw().filter((n) => n.props.label).map((n) => n.props.value), ["", "3 years"]);
  draw().find((n) => n.props.label === LENGTH)!.props.onChange("4 years");
  draw().find((n) => n.props.label === START)!.props.onChange("2025-07-01");
  assert.deepEqual(draw().filter((n) => n.props.label).map((n) => n.props.value), ["2025-07-01", "4 years"]);
});

// C3.6c (T-C3.6), table procedure: was drawn without React, over a stub that drew nothing at all while locked. Now both sheets, under it.
test("S-532: the first-run sheet keeps an exact start and length typed before the lock", async (t) => {
  for (const sheet of [true, false]) {
    const p = await firstRun(t, { sheet });
    // C3.6d (S-888, 91): one "Program length" now, the sheet's own.
    const last = (label: string) => p.parts().filter((n) => n.props.label === label).at(-1)!.props;
    await p.tap("Set up");
    await p.tap("Enter the exact start date");
    await p.step("tap", () => last(START).onChange("2025-08-15"));
    await p.step("tap", () => last(LENGTH).onChange("4 years"));
    await p.lock({ locked: true, hidden: false });
    assert.equal(p.parts().some((n) => n.props.label === START), false);
    await p.lock({ locked: false, hidden: false });
    assert.deepEqual([last(START).value, last(LENGTH).value], ["2025-08-15", "4 years"]);
    await p.close();
  }
});

test("the first-run sheet's exact start date takes the program length chosen above it, and starts empty each time", async (t) => {
  const { data, modules } = await open(t);
  await data.acgmeCaseStore.update(() => [{ ...row("G-22222"), sample: true }]);
  const sheet = screen("features/welcome/FirstRunSheet.tsx", data, { ...modules, "features/TrainingSetup": DRAWN, "content/shell": { nativeSheetOn: () => false } });
  const draw = () => sheet.draw("FirstRunSheet");
  const field = (label: string) => draw().filter((n) => n.props.label === label).map((n) => n.props);
  press(draw(), "Set up");
  field(LENGTH)[0].onChange("4 years");
  press(draw(), "Enter the exact start date");
  // C3.6d (S-888, 91), table procedure: was the length twice, and the start stored by a Save of its own over Done. One length and one
  // way to keep the start now: Done.
  assert.deepEqual(field(LENGTH).map((f) => f.value), ["4 years"]);
  assert.deepEqual(draw().map((n) => n.props.title).filter((x) => x === "Save" || x === "Done"), ["Done"]);
  field(START)[0].onChange("2025-07-15");
  // The year answers the start too; asked for again, the exact start is empty.
  const year = draw().find((n) => n.props.label === "Year")!.props;
  year.onChange("CA-1");
  assert.equal(field(START).length, 0);
  press(draw(), "Enter the exact start date");
  assert.equal(field(START)[0].value, "");
  field(START)[0].onChange("2025-07-15");
  press(draw(), "Done");
  await new Promise((done) => setTimeout(done, 20));
  const { residencyStart, residencyYears, trainingAsked } = data.preferencesStore.snapshot().data;
  assert.deepEqual([residencyStart, residencyYears, trainingAsked], ["2025-07-15", "4", true]);
});
