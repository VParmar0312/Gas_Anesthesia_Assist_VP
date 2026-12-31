/** S-666: the mark of a case Gas pressed Submit for once, at the ends of a backup (D-13). Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { wasPressed, type FilingState } from "../content/acgme/filingStatus";
import type { CaseLists } from "../content/storedCase";
import { readBackupFile, withReceipts } from "../content/workspaceBackup";
import { deleteLogged } from "../services/logTrash";
import { receiveFilings } from "../services/filingRestore";
import { addRows } from "../services/workspaceLog";
import { heldBy, launch, NOW, oldPhone, row } from "./helpers/cases";
import { at, logOf, open } from "./helpers/backups";

const ID = "G-7K3Q9";
const pressed: FilingState = { status: "ready", pressed: true };
const phone = async (filing: CaseLists["filing"], log: AcgmeCase[] = [row(ID)]) => launch(await oldPhone({ log, filing, pages: [], trash: [] }));

test("S-666 (1): a case here with no filing state, and a backup that says ready and pressed: it stays ready, with the mark", async () => {
  const text = withReceipts(acgmeCasesJson([row(ID)], NOW), { [ID]: pressed });
  for (const mine of [undefined, { status: "ready" }, heldBy] as (FilingState | undefined)[]) {
    const p = await phone(mine ? { [ID]: mine } : {});
    for (const b of readBackupFile(text).parts) {
      const toCheck = await receiveFilings({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash }, b, NOW);
      assert.equal(toCheck, 0, "nothing is said to check");
      if (b.kind === "acgme") await addRows(p.cases, b.cases);
    }
    const s = p.filing.snapshot().data[ID];
    assert.deepEqual([s.status, wasPressed(s)], [mine?.status ?? "ready", true], JSON.stringify(mine));
  }
});

test("S-666 (1), what must stay: a case here with no filing state, and a backup that says held and pressed: it is held here too, with the mark", async () => {
  for (const from of ["reset", "form", "restore", "older"] as const) {
    const text = withReceipts(acgmeCasesJson([row(ID)], NOW), { [ID]: { status: "held", heldAt: "2026-12-20T10:00:00.000Z", from, pressed: true } });
    const p = await phone({});
    for (const b of readBackupFile(text).parts) await receiveFilings({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash }, b, NOW);
    const s = p.filing.snapshot().data[ID];
    assert.deepEqual([s?.status, wasPressed(s)], ["held", true], from);
  }
});

test("S-666 (2): a full backup of a phone where the pressed case is only in Trash: brought back from an older log file on a new phone it is held, with the mark", async (t) => {
  at(t, NOW);
  const a = await open(t);
  const older = logOf([row(ID)]); // made before the press
  await a.data.caseRecords.change((l) => ({ next: { ...l, log: [row(ID)], filing: { [ID]: pressed } }, result: undefined }));
  await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
  assert.deepEqual([a.lists().trash.length, a.lists().filing[ID]], [1, pressed], "in Trash, the mark beside it");
  const full = await a.backUp();
  for (const order of [[full, older], [older, full]]) {
    const b = await open(t);
    for (const f of order) await b.choose(f);
    const s = b.lists().filing[ID];
    assert.deepEqual([b.lists().log.length, s?.status, wasPressed(s)], [1, "held", true], order[0] === full ? "full backup first" : "older log first");
  }
});

test("S-666: a full backup of a phone where the pressed case is only in Trash, restored where that case is: it stays ready, with the mark", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await a.data.caseRecords.change((l) => ({ next: { ...l, log: [row(ID)], filing: { [ID]: pressed } }, result: undefined }));
  await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW, a.data.maybeSent);
  const full = await a.backUp();
  const b = await open(t);
  await b.data.caseRecords.change((l) => ({ next: { ...l, log: [row(ID)] }, result: undefined }));
  await b.choose(full);
  assert.deepEqual(b.lists().filing[ID], pressed);
});
