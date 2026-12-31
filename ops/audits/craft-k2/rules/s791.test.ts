/** S-791 on today's code: "1 case not counted" where every case is counted, or where the unreadable one is of another year. */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { app } from "./root";

const { Disk } = app("tests/helpers/iosStorage.ts");
const { appStores, progressScreen, screen, textIn } = app("tests/helpers/screen.ts");
const { previousKey, recordKey } = app("content/storedCase.ts");
const { row, bin, filed, submitted } = app("tests/helpers/cases.ts");
const { addRows } = app("services/workspaceLog.ts");
const TODAY = "2026-12-24";
const SHORT = "1 case not counted";

const spinal = (id: string, date: string) => row(id, date, { anesthesia: ["Spinal"] });
const open = async (t: TestContext, d: any) => {
  const { data } = appStores(t, d);
  await Promise.all(data.allStores.map(({ store }: any) => store.load()));
  return data;
};
/** On ACGME since March 2025. */
const FILED = { ...filed(), filedAt: "2025-03-11T15:01:00.000Z" };
/** Two cases of this week and one of March 2025, filed then (record `n`), then `change` on the disk, then the next launch. */
async function phone(t: TestContext, change: (d: any, n: (label: string) => number) => void, trash: any[] = [], old: any = FILED) {
  t.mock.reset();
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 24, 12) });
  const d = new Disk();
  const a = await open(t, d);
  await a.acgmeCaseStore.update(() => [spinal("G-7K3Q2", "2026-12-22"), spinal("G-7K3Q3", "2026-12-23"), spinal("G-7K3Q4", "2025-03-10")]);
  await a.filingStore.update((v: any) => ({ ...v, "G-7K3Q4": old }));
  if (trash.length) await a.trashStore.update(() => trash);
  await a.preferencesStore.update((p: any) => ({ ...p, residencyStart: "2024-07-01", residencyYears: "3" }));
  const n = (label: string) => [1, 2, 3, 4, 5, 6].find((i) => d.text(recordKey(i))?.includes(`"caseId":"${label}"`))!;
  change(d, n);
  return open(t, d);
}
const words = (tree: any[]) => tree.filter((x) => ["Txt", "Heading", "Notice"].includes(x.type)).map((x) => textIn(x).replace(/\s+/g, " ").trim());
/** Every place that says it: Today's two cards, the weekly review's sections, Progress. */
function said(data: any): string[] {
  const { createRequire } = require("node:module");
  const real = createRequire(app("tests/helpers/screen.ts") && require("./root").ROOT + "/tests/x.test.ts");
  const today = words(screen("app/(tabs)/today/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { Private: ({ children }: any) => children, useLock: () => ({ locked: false }) },
    "features/today/todayView": real("../features/today/todayView"),
    "features/dev/crashProbe": { crashProbe: () => {} },
  }).draw());
  const out: string[] = [];
  const at = (list: string[], where: (i: number) => string) => list.forEach((w, i) => w === SHORT && out.push(where(i)));
  const week = today.indexOf("This week");
  at(today, (i) => (i > week ? "Today: This week" : "Today: Pace"));
  const tree = screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => TODAY } }).draw();
  let heading = "";
  for (const n of tree) {
    if (n.type === "Heading") heading = textIn(n);
    if (n.type === "Txt" && textIn(n) === SHORT) out.push(`Weekly review: ${heading}`);
  }
  if (words(progressScreen(data, { "services/useServiceDay": { useLocalDay: () => TODAY } }).draw()).includes(SHORT)) out.push("Progress");
  return out;
}
const DAMAGED = "{not json";
const damage = (label: string, known: boolean) => (d: any, n: (l: string) => number) => {
  const k = n(label);
  if (known) d.manifest[previousKey(k)] = d.text(recordKey(k));
  else {
    delete d.manifest[previousKey(k)];
    d.files.delete(previousKey(k));
  }
  d.manifest[recordKey(k)] = DAMAGED;
};

test("the phone itself: three cases read, nothing is short", async (t) => {
  const data = await phone(t, () => {});
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3);
  assert.deepEqual(said(data), []);
});

test("S-791: two sound records of one label: the case is counted once, so no count is short", async (t) => {
  const data = await phone(t, (d, n) => (d.manifest[recordKey(9)] = null, d.files.set(recordKey(9), d.text(recordKey(n("G-7K3Q2"))))));
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3, "all three are in the log");
  assert.equal(data.caseRecords.problems().unread.length, 1, "the second record is still named, with its receipts");
  assert.deepEqual(said(data), []);
});
test("S-791: two sound records of one label in Trash: no count is short", async (t) => {
  const data = await phone(t, (d) => {
    const k = [1, 2, 3, 4, 5].find((i) => d.text(recordKey(i))?.includes("G-TRSH2"))!;
    d.manifest[recordKey(9)] = null;
    d.files.set(recordKey(9), d.text(recordKey(k)));
  }, [bin("G-TRSH2", new Date(2026, 11, 22, 12).toISOString())]);
  assert.equal(data.caseRecords.problems().unread.length, 1);
  assert.deepEqual(said(data), []);
});
test("S-791: the unreadable case is back in the log from a file: it is counted", async (t) => {
  const data = await phone(t, damage("G-7K3Q2", true));
  await addRows(data.caseRecords, [spinal("G-7K3Q2", "2026-12-22")]);
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3);
  assert.deepEqual(said(data), []);
});
test("S-791: a damaged record of March 2025 is not missing from this week's count, nor from the next seven days", async (t) => {
  const got = said(await phone(t, damage("G-7K3Q4", true)));
  assert.deepEqual(got.filter((w) => /This week|this week|seven days/.test(w)), [], got.join(", "));
  // The minimums are of all the years, and it may be the case still to file or to finish.
  for (const w of ["Today: Pace", "Progress"]) assert.ok(got.includes(w), w);
});

const EVERYWHERE = ["Today: Pace", "Today: This week", "Weekly review: 2 logged this week", "Progress"];
test("S-791, what must stay: a damaged record with no known date is short everywhere", async (t) => {
  const got = said(await phone(t, damage("G-7K3Q4", false)));
  for (const w of EVERYWHERE) assert.ok(got.includes(w), `${w} in ${got.join(", ")}`);
});
test("S-791, what must stay: a second record that also holds the only copy of another case is short", async (t) => {
  const data = await phone(t, (d, n) => {
    const r = JSON.parse(d.text(recordKey(n("G-7K3Q3"))));
    // Its Trash part repeats a case; its log part is the only G-7K3Q3.
    r.deleted = [{ at: 0, value: bin("G-TRSH2", new Date(2026, 11, 22, 12).toISOString()) }];
    d.files.set(recordKey(9), JSON.stringify(r).padEnd(1200));
    d.manifest[recordKey(9)] = null;
    d.files.delete(recordKey(n("G-7K3Q3")));
    const k = n("G-7K3Q3");
    if (k) delete d.manifest[recordKey(k)];
    for (const i of [1, 2, 3, 4]) if (!d.text(recordKey(i))) delete d.manifest[recordKey(i)];
  }, [bin("G-TRSH2", new Date(2026, 11, 22, 12).toISOString())]);
  assert.deepEqual(data.acgmeCaseStore.snapshot().data.map((c: any) => c.caseId).sort(), ["G-7K3Q2", "G-7K3Q4"]);
  assert.ok(said(data).includes("Today: This week"));
});
test("S-791, what must stay: an old case last known as sent may have been filed this week: the card that counts filed cases is short", async (t) => {
  const got = said(await phone(t, damage("G-7K3Q4", true), [], submitted));
  for (const w of ["Today: Pace", "Today: This week", "Weekly review: Logged but not filed", "Progress"]) assert.ok(got.includes(w), `${w} in ${got.join(", ")}`);
});
test("S-791, what must stay: a second record of one label with another date may be another case", async (t) => {
  const data = await phone(t, (d, n) => {
    d.manifest[recordKey(9)] = null;
    d.files.set(recordKey(9), d.text(recordKey(n("G-7K3Q2"))).replaceAll("2026-12-22", "2026-12-21"));
  });
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3);
  assert.ok(said(data).includes("Today: This week"));
});
