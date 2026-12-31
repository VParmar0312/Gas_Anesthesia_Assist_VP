/**
 * K-29a: one line, once, when a new case makes an ACGME minimum met or is the 100th, 250th or 500th in Gas. Driven
 * through the phone's stores and the hook every log path uses. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { milestone } from "../content/acgme/milestones";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen } from "./helpers/screen";

const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
/** The nth case label: G- and five characters. */
const label = (n: number) => `G-${[4, 3, 2, 1, 0].map((p) => LETTERS[Math.floor(n / LETTERS.length ** p) % LETTERS.length]).join("")}`;
const day = (n: number) => new Date(Date.UTC(2025, 11, 1) + Math.floor(n / 2) * 86_400_000).toISOString().slice(0, 10);
const plain = (n: number, more: object = {}): AcgmeCase => row(label(n), day(n), { yearInProgram: 1, procedure: "Lap chole", ...more } as Partial<AcgmeCase>);
const MILESTONE = /Minimums? met: [^.]*|\d+th case in Gas/;
const real = createRequire(__filename);

async function phone(t: TestContext, before: AcgmeCase[] = []) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  if (before.length) await data.acgmeCaseStore.update(() => before);
  const log = () => data.acgmeCaseStore.snapshot().data;
  const hook = screen("features/log/useCountLine.ts", data, { "features/log/logView": real("../features/log/logView") });
  /** A save as the log paths make it: the write, then the line for its message. */
  const save = async (...rows: AcgmeCase[]): Promise<string | undefined> => {
    const was = log();
    await data.acgmeCaseStore.update((v) => [...v, ...rows]);
    const line = hook.module.useCountLine()(was, log());
    // What was said is kept without holding the message up.
    await new Promise((r) => setTimeout(r, 0));
    return line?.match(MILESTONE)?.[0];
  };
  const drop = (id: string) => data.acgmeCaseStore.update((v) => v.filter((c) => c.caseId !== id));
  return { data, log, save, drop };
}

test("K-29a: over a synthetic year each milestone is said once, on the case that reached it", async (t) => {
  const p = await phone(t);
  // A repeating service: every 5th a spinal, every 7th a cardiac bypass case, every 11th a child under 12.
  const kind = (n: number) => ({
    ...(n % 5 === 0 ? { anesthesia: ["Spinal"] } : {}),
    ...(n % 7 === 0 ? { category: "Cardiac with CPB" } : {}),
    ...(n % 11 === 0 ? { ageBand: "3 to <12 years" } : {}),
  });
  const said: [number, string][] = [];
  for (let n = 1; n <= 505; n++) {
    const line = await p.save(plain(n, kind(n)));
    if (line) said.push([n, line]);
  }
  assert.deepEqual(said, [
    [70, "Minimum met: Cardiopulmonary bypass"], // the 10th, of 10
    [100, "100th case in Gas"],
    [140, "Minimum met: Cardiac surgery"], // the 20th, of 20
    [200, "Minimum met: Spinal anesthesia"], // the 40th, of 40
    [250, "250th case in Gas"],
    [500, "500th case in Gas"],
  ]);
});

test("K-29a: an undo and the same case logged again, or a delete and a new one, say nothing twice; a new launch remembers", async (t) => {
  const p = await phone(t, Array.from({ length: 99 }, (_, n) => plain(n)));
  assert.equal(await p.save(plain(99)), "100th case in Gas");
  await p.drop(label(99));
  assert.equal(await p.save(plain(99)), undefined);
  await p.drop(label(99));
  assert.equal(await p.save(plain(200)), undefined);
  assert.deepEqual(JSON.parse((await p.data.gasStorage.getItem("gas:preferences:v1"))!).data.milestones, ["cases:100"]);
});

test("K-29a: the minimum comes first and alone; two at once are one line; a batch counts as one save", async (t) => {
  const p = await phone(t, [
    ...Array.from({ length: 80 }, (_, n) => plain(n)),
    ...Array.from({ length: 19 }, (_, n) => plain(80 + n, { category: "Cesarean section" })),
  ]);
  assert.equal(await p.save(plain(99, { category: "Cesarean section" })), "Minimum met: Cesarean deliveries", "also the 100th");
  await p.save(...Array.from({ length: 39 }, (_, n) => plain(200 + n, { anesthesia: ["Combined spinal-epidural"] })));
  assert.equal(await p.save(plain(300, { anesthesia: ["Combined spinal-epidural"] })), "Minimums met: Epidural anesthesia, Spinal anesthesia");
  assert.equal(await p.save(...Array.from({ length: 120 }, (_, n) => plain(400 + n))), "250th case in Gas");
});

test("K-29a: a case that cannot be filed yet, the sample, an edit, typed totals, a whole list brought in and a student's log say nothing", async (t) => {
  const p = await phone(t, Array.from({ length: 99 }, (_, n) => plain(n)));
  assert.equal(await p.save(plain(500, { site: "" })), undefined, "no site: it does not count yet");
  assert.equal(await p.save(plain(501, { sample: true })), undefined);
  // The same case again, now with its site: an edit, whatever it makes true.
  const start = { totals: null, filings: {} };
  assert.equal(milestone([], p.log(), p.log().map((c) => ({ ...c, site: "Main OR" })), start), null);
  // Typing ACGME's totals makes a minimum met with no save, and the next case finds it met.
  const totals = { asOf: "2025-11-30", cutoff: "2025-11-30T23:59:59.000Z", counts: { spinal: 40, epidural: 39 } };
  await p.data.startingTotalsStore.update(() => totals);
  await p.drop(label(98));
  assert.equal(await p.save(plain(502, { anesthesia: ["Spinal"] })), undefined);
  await p.data.preferencesStore.update((v) => ({ ...v, role: "student" }));
  assert.equal(await p.save(plain(503)), undefined);
  await p.data.preferencesStore.update((v) => ({ ...v, role: "resident" }));
  // A list brought in at once is not a save: no path of it asks for the line, and the next case is past the number.
  await p.data.acgmeCaseStore.update((v) => [...v, ...Array.from({ length: 60 }, (_, n) => plain(600 + n))]);
  assert.equal(await p.save(plain(700)), undefined);
});

test("K-29a: met is ACGME's number, with its typed total and not the resident's higher target", async (t) => {
  const p = await phone(t);
  await p.data.startingTotalsStore.update(() => ({ asOf: "2025-11-30", cutoff: "2025-11-30T23:59:59.000Z", counts: { epidural: 39 } }));
  await p.data.targetStore.update(() => ({ epidural: 60 }));
  // S-354: a case ACGME's total may already hold adds nothing; one after its day does.
  assert.equal(await p.save(plain(0, { anesthesia: ["Epidural"], date: "2025-11-20" })), undefined);
  assert.equal(await p.save(plain(1, { anesthesia: ["Epidural"], date: "2025-12-02" })), "Minimum met: Epidural anesthesia");
});

test("K-29a: the Log tab's receipt carries it in the toast, with no new button", async (t) => {
  const p = await phone(t, Array.from({ length: 99 }, (_, n) => plain(n)));
  const kept = Object.fromEntries(["receiptModel", "logListsModel", "tally", "toFinish", "caseLine", "logView"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  // One copy for the save and its receipt, over the same stores.
  const said = screen("services/milestones.ts", p.data).module;
  const modules = {
    ...kept,
    "services/milestones": said,
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
    "expo-router": { useRouter: () => ({ push() {}, setParams() {} }), useNavigation: () => ({ setParams() {} }), useLocalSearchParams: () => ({}), useFocusEffect: () => {} },
  };
  const quick = screen("features/log/quickLogState.ts", p.data, modules);
  let api!: ReturnType<typeof import("../features/log/quickLogState")["useQuickLogState"]>;
  quick.module.probe = () => void (api = quick.module.useQuickLogState(true));
  const q = () => (quick.draw("probe"), api);
  const receipt = screen("features/log/Receipt.tsx", p.data, modules);
  const toast = () => {
    const { saved, savedAll, cases, canFile } = q();
    return receipt.draw("Receipt", { saved, savedAll, cases, canFile, acgme: true, onFile() {}, onUndo() {} }).find((n) => n.type === "Toast")!.props;
  };
  q().startLast();
  await q().save();
  assert.match(toast().message, /^Saved G-.*\. 100th case in Gas$/);
  assert.ok(toast().onUndo);
  q().undo();
  for (let i = 0; i < 400 && p.log().length > 99; i++) await new Promise((r) => setTimeout(r, 5));
  q().startLast();
  await q().save();
  assert.equal(p.log().length, 100);
  assert.doesNotMatch(toast().message, /100th/);
});
