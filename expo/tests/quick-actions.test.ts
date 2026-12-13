import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../services/store";
import { repeatOnHold, undoQuickSave } from "../services/quickActions";
import {
  draftFromTemplate,
  isAcgmeCases,
  starterTemplates,
} from "../content/acgme/quickLog";
import {
  isFilingStates,
  type FilingState,
} from "../content/acgme/filingStatus";
import { isGasCases, startFromText } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";

const day = "2027-03-04";
const defaults = {
  site: "Main OR",
  attending: "Attending A",
  yearInProgram: 2 as const,
  today: day,
};
const row = draftFromTemplate(starterTemplates[0], defaults);
async function setup(first = row) {
  const disk = new Map<string, string>();
  let fail = false;
  const kv = {
    getItem: async (key: string) => disk.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      if (fail && key === "log") throw Error("synthetic refusal");
      disk.set(key, value);
    },
  };
  const log = new Store(kv, "log", [], isAcgmeCases);
  const work = new Store(kv, "workspace", [], isGasCases);
  const filing = new Store<Record<string, FilingState>>(
    kv,
    "filing",
    {},
    isFilingStates,
  );
  await Promise.all([log.update(() => [first]), work.load(), filing.load()]);
  return {
    log,
    work,
    filing,
    refuse: (value: boolean) => {
      fail = value;
    },
    repeat: () => repeatOnHold(log, work, first, "2027-03-05"),
    undo: (selected = first) => undoQuickSave(log, work, filing, selected),
    saved: () => JSON.parse(disk.get("log")!).data,
  };
}
test("W-09d: a long press requires an unchanged source and confirmed fields", async () => {
  for (const source of [
    { ...row, reconcile: ["Check technique"] },
    { ...row, site: "" },
  ]) {
    const t = await setup(source);
    assert.equal(await t.repeat(), undefined);
    assert.deepEqual(t.saved(), [source]);
  }
  const t = await setup();
  const c = startFromText(
    "lap chole",
    day,
    defaults,
    [],
    "prep",
    new Date(),
    checklistFor,
    (s) => s,
    () => [],
  )!.case;
  await t.work.update(() => [
    { ...c, draft: { ...c.draft, caseId: row.caseId } },
  ]);
  assert.equal(await t.repeat(), undefined);
  assert.deepEqual(t.saved(), [row]);
  await t.work.update(() => []);
  const edit = t.log.update(() => [{ ...row, site: "Other OR" }]);
  assert.equal(await t.repeat(), undefined);
  await edit;
  assert.equal(t.saved().length, 1);
});
test("W-09d: competing holds save one copy and failed Undo can be retried", async () => {
  const t = await setup();
  const [copy, duplicate] = await Promise.all([t.repeat(), t.repeat()]);
  assert.ok(copy);
  assert.equal(copy.date, "2027-03-05");
  assert.equal(duplicate, undefined);
  t.refuse(true);
  await assert.rejects(t.undo(copy));
  assert.equal(t.saved().length, 2);
  t.refuse(false);
  assert.equal(await t.undo(copy), true);
  assert.deepEqual(t.saved(), [row]);
});
test("W-09d: a restored instance, pending tap, submitted or filed case survives stale Undo", async () => {
  const t = await setup();
  const replacement = t.log.update(() => [{ ...row }]);
  assert.equal(await t.undo(), false);
  await replacement;
  assert.deepEqual(t.saved(), [row]);
  const common = { mapVersion: 1, fingerprint: "test" };
  const sent = {
    ...common,
    status: "submitted",
    submittedAt: new Date().toISOString(),
  } as const;
  const filed = {
    ...common,
    status: "filed",
    filedAt: new Date().toISOString(),
    acgmeCaseNumber: "123",
  } as const;
  const receipts: FilingState[] = [
    sent,
    { ...sent, awaitingReply: true, caseDate: day },
    filed,
    { ...filed, status: "changed" },
  ];
  for (const receipt of receipts) {
    const st = await setup();
    await st.filing.update(() => ({ [row.caseId]: receipt }));
    assert.equal(await st.undo(), false, receipt.status);
    assert.deepEqual(st.saved(), [row]);
  }
});
