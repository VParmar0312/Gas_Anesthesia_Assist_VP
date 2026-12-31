/**
 * S-791: "1 case not counted" stands only beside a count that leaves a case out: not where every case is counted, nor under a
 * week's count when the unreadable case is of another year. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import type { Trashed } from "../content/acgme/trash";
import { previousKey, recordKey } from "../content/storedCase";
import * as todayView from "../features/today/todayView";
import { addRows, finishLogged } from "../services/workspaceLog";
import { deleteLogged } from "../services/logTrash";
import { receiveFilings } from "../services/filingRestore";
import { bin, filed, heldBy, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, progressScreen, screen, textIn } from "./helpers/screen";

type Data = ReturnType<typeof appStores>["data"];
type Drawn = ReturnType<ReturnType<typeof screen>["draw"]>;
type Change = (d: Disk, n: (label: string) => number) => void;
const TODAY = "2026-12-24";
const SHORT = "1 case not counted";

const spinal = (id: string, date: string) => row(id, date, { anesthesia: ["Spinal"] } as Partial<AcgmeCase>);
const open = async (t: TestContext, d: Disk) => {
  const { data } = appStores(t, d);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
};
/** On ACGME since March 2025. */
const FILED: FilingState = { ...filed(), filedAt: "2025-03-11T15:01:00.000Z" } as FilingState;
/** Two cases of this week and one of March 2025, filed then (record `n`), then `change` on the disk, then the next launch. */
async function phone(t: TestContext, change: Change, trash: Trashed[] = [], old: FilingState = FILED) {
  t.mock.reset();
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 24, 12) });
  const d = new Disk();
  const a = await open(t, d);
  await a.acgmeCaseStore.update(() => [spinal("G-7K3Q2", "2026-12-22"), spinal("G-7K3Q3", "2026-12-23"), spinal("G-7K3Q4", "2025-03-10")]);
  await a.filingStore.update((v) => ({ ...v, "G-7K3Q4": old }));
  if (trash.length) await a.trashStore.update(() => trash);
  await a.preferencesStore.update((p) => ({ ...p, residencyStart: "2024-07-01", residencyYears: "3" }));
  const n = (label: string) => [1, 2, 3, 4, 5, 6].find((i) => d.text(recordKey(i))?.includes(`"caseId":"${label}"`))!;
  change(d, n);
  return open(t, d);
}
const words = (tree: Drawn) => tree.filter((x) => ["Txt", "Heading", "Notice"].includes(String(x.type))).map((x) => textIn(x).replace(/\s+/g, " ").trim());
/** Every place that says it: Today's two cards, the weekly review's sections, Progress. */
function said(data: Data): string[] {
  const today = words(screen("app/(tabs)/today/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) },
    "features/today/todayView": todayView,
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
/** A second record of a case. */
function second(d: Disk, text: string) {
  d.manifest[recordKey(9)] = null;
  d.files.set(recordKey(9), text);
}
const DAMAGED = "{not json";
const damage = (label: string, known: boolean): Change => (d, n) => {
  const k = n(label);
  if (known) d.manifest[previousKey(k)] = d.text(recordKey(k))!;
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
  const data = await phone(t, (d, n) => (second(d, d.text(recordKey(n("G-7K3Q2")))!)));
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3, "all three are in the log");
  assert.equal(data.caseRecords.problems().unread.length, 1, "the second record is still named, with its receipts");
  assert.deepEqual(said(data), []);
});
test("S-791: two sound records of one label in Trash: no count is short", async (t) => {
  const data = await phone(t, (d) => {
    const k = [1, 2, 3, 4, 5].find((i) => d.text(recordKey(i))?.includes("G-TRSH2"))!;
    second(d, d.text(recordKey(k))!);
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

const EVERYWHERE = ["Today: Pace", "Today: This week", "Weekly review: 2 logged this week", "Weekly review: Next seven days", "Progress"];
test("S-791, what must stay: a damaged record with no known date is short everywhere", async (t) => {
  const got = said(await phone(t, damage("G-7K3Q4", false)));
  for (const w of EVERYWHERE) assert.ok(got.includes(w), `${w} in ${got.join(", ")}`);
});
test("S-791, what must stay: a second record that also holds the only copy of another case is short", async (t) => {
  const data = await phone(t, (d, n) => {
    const r = JSON.parse(d.text(recordKey(n("G-7K3Q3")))!);
    // Its Trash part repeats a case; its log part is the only G-7K3Q3.
    r.deleted = [{ at: 0, value: bin("G-TRSH2", new Date(2026, 11, 22, 12).toISOString()) }];
    second(d, JSON.stringify(r).padEnd(1200));
    d.files.delete(recordKey(n("G-7K3Q3")));
    const k = n("G-7K3Q3");
    if (k) delete d.manifest[recordKey(k)];
    for (const i of [1, 2, 3, 4]) if (!d.text(recordKey(i))) delete d.manifest[recordKey(i)];
  }, [bin("G-TRSH2", new Date(2026, 11, 22, 12).toISOString())]);
  assert.deepEqual(data.acgmeCaseStore.snapshot().data.map((c) => c.caseId).sort(), ["G-7K3Q2", "G-7K3Q4"]);
  assert.ok(said(data).includes("Today: This week"));
});
test("S-791, what must stay: an old case last known as sent may have been filed this week: the card that counts filed cases is short", async (t) => {
  const got = said(await phone(t, damage("G-7K3Q4", true), [], submitted));
  for (const w of ["Today: Pace", "Today: This week", "Weekly review: Logged but not filed", "Progress"]) assert.ok(got.includes(w), `${w} in ${got.join(", ")}`);
});
test("S-791, what must stay: a second record of one label with another date may be another case", async (t) => {
  const data = await phone(t, (d, n) => {
    second(d, d.text(recordKey(n("G-7K3Q2")))!.replaceAll("2026-12-22", "2026-12-21"));
  });
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 3);
  assert.ok(said(data).includes("Today: This week"));
});

test("S-791: a damaged record of last week is missing from the weekly review, which shows last week's count, and not from this week's on Today", async (t) => {
  const last = (d: Disk, n: (l: string) => number) => {
    const k = n("G-7K3Q4");
    d.files.set(previousKey(k), d.text(recordKey(k))!.replaceAll("2025-03-10", "2026-12-16"));
    d.manifest[previousKey(k)] = null;
    d.manifest[recordKey(k)] = DAMAGED;
  };
  const data = await phone(t, last);
  const got = said(data);
  assert.ok(got.includes("Weekly review: 2 logged this week"), got.join(", "));
  assert.ok(!got.includes("Today: This week") && !got.includes("Weekly review: Next seven days"), got.join(", "));
  await data.preferencesStore.update((p) => ({ ...p, role: "student" }));
  assert.ok(!said(data).includes("Today: This week"), "a student's card, which counts logged cases alone");
});
test("S-791, what must stay (D-13): a second record that says something else of a sent case is named, and no count is short", async (t) => {
  const data = await phone(t, (d, n) => second(d, d.text(recordKey(n("G-7K3Q4")))!.replace('"asa":2', '"asa":3')));
  await finishLogged(data.caseRecords, new Date());
  assert.deepEqual([data.caseRecords.problems().unread.length, said(data)], [1, []]);
});
test("S-791: after a save beside a second record of a case the count it reached is said; beside a case that is not counted none is", async (t) => {
  const reached = async (change: Change) => {
    const data = await phone(t, change);
    await Promise.all([data.caseStore.load(), data.startingTotalsStore.load(), data.targetStore.load()]);
    return screen("services/milestones.ts", data).module.countsRead();
  };
  assert.equal(await reached((d, n) => second(d, d.text(recordKey(n("G-7K3Q2")))!)), true);
  assert.equal(await reached(damage("G-7K3Q2", true)), false);
});

/** The record of the case of 22 Dec: `before` is its receipt in the copy before the last change. The record itself is damaged. */
const damagedOf = (before?: FilingState): Change => (d, n) => {
  const k = n("G-7K3Q2");
  const r = JSON.parse(d.text(recordKey(k))!);
  d.files.set(previousKey(k), JSON.stringify({ ...r, ...(before ? { filing: { "G-7K3Q2": before } } : {}) }).padEnd(1200));
  d.manifest[previousKey(k)] = null;
  d.manifest[recordKey(k)] = DAMAGED;
};
/** A log file with the case and its receipt then, restored as Preferences does. */
async function restore(data: Data, then?: FilingState) {
  const cases = [spinal("G-7K3Q2", "2026-12-22")];
  const s = { filing: data.filingStore, log: data.acgmeCaseStore, workspace: data.workspaceStore, trash: data.trashStore };
  await receiveFilings(s, { kind: "acgme", cases, filings: then ? { "G-7K3Q2": then } : {} }, new Date());
  await addRows(data.caseRecords, cases, data.maybeSent);
}
const sentOn: FilingState = { ...submitted, submittedAt: "2026-12-22T20:00:00.000Z" } as FilingState;
const readOn: FilingState = { ...filed(), filedAt: "2026-12-23T10:00:00.000Z", submittedAt: "2026-12-22T20:00:00.000Z" } as FilingState;
test("S-791, what must stay: an unreadable case back in the log without its ACGME receipt is not a filed one that counts, so the counts say so", async (t) => {
  // [the receipt in the copy before the last change, the one in the file]
  const lost: [FilingState, FilingState | undefined][] = [
    [readOn, undefined],
    [sentOn, undefined],
    // The change that was lost can be the read that found it on the list.
    [sentOn, sentOn],
    [heldBy, undefined],
  ];
  for (const [there, file] of lost) {
    const data = await phone(t, damagedOf(there));
    await restore(data, file);
    assert.equal(data.acgmeCaseStore.snapshot().data.length, 3);
    const got = said(data);
    const what = `${there.status}, file ${file?.status}: ${got.join(", ")}`;
    for (const w of ["Today: Pace", "Today: This week", "Weekly review: 2 logged this week", "Progress"]) assert.ok(got.includes(w), what);
    await Promise.all([data.caseStore.load(), data.startingTotalsStore.load(), data.targetStore.load()]);
    assert.equal(screen("services/milestones.ts", data).module.countsRead(), false, what);
  }
});
test("S-791: an unreadable case back in the log with the receipt it had: it is counted, so no count is short", async (t) => {
  const data = await phone(t, damagedOf(readOn));
  await restore(data, readOn);
  assert.deepEqual([data.filingStore.snapshot().data["G-7K3Q2"], said(data)], [readOn, []]);
});
test("S-791, what must stay: an unreadable case back in the log from a file and then deleted here is still in the log there, so the counts are short", async (t) => {
  const data = await phone(t, damage("G-7K3Q2", true));
  await restore(data);
  const mine = data.acgmeCaseStore.snapshot().data.find((c) => c.caseId === "G-7K3Q2")!;
  await deleteLogged(data.caseRecords, mine, new Date(), data.maybeSent);
  assert.deepEqual([data.acgmeCaseStore.snapshot().data.length, data.trashStore.snapshot().data.length], [2, 1]);
  const got = said(data);
  for (const w of ["Today: Pace", "Today: This week", "Weekly review: 1 logged this week", "Progress"]) assert.ok(got.includes(w), got.join(", "));
});
test("S-791, what must stay: a second record that counts toward a minimum the one on screen does not is short", async (t) => {
  const data = await phone(t, (d, n) => second(d, d.text(recordKey(n("G-7K3Q2")))!.replace('"kind"', '"category":"Cesarean section","kind"')));
  assert.equal(data.caseRecords.problems().unread.length, 1);
  assert.ok(said(data).includes("Progress"));
});
