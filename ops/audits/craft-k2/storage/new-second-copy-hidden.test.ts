/** Found here (no row yet): a case that came back from its files while its record could not be read keeps what was written on it since, once the record reads again. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { acgmeCasesJson } from "../../../../expo/content/acgme/exportCases";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import type { GasCase } from "../../../../expo/content/caseWorkspace";
import { recordKey } from "../../../../expo/content/storedCase";
import { readBackup, workspaceJson } from "../../../../expo/content/workspaceBackup";
import { receiveFilings } from "../../../../expo/services/filingRestore";
import { addPages, addRows, editCaseFields, finishLogged } from "../../../../expo/services/workspaceLog";
import { launch, later, NOW, oldPhone, page, row, type Launch } from "../../../../expo/tests/helpers/cases";
import { hide } from "./app";

const A = "G-AAAA2";
const restore = async (a: Launch, text: string) => {
  const b = readBackup(text);
  await receiveFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, b, later(1));
  if (b.kind === "acgme") await addRows(a.cases, b.cases, a.records.hides);
  else await addPages(a.cases, b.cases, a.records.hides);
};
test("a logged case unreadable, its page and log entry restored from files, a note typed: the note is on the page once the record reads again", async (t) => {
  const p = { ...page("p1", A), notes: "first" } as GasCase;
  const first = await launch(await oldPhone({ pages: [p], log: [row(A)], trash: [], filing: {} }));
  const text = hide(first.disk);
  const b = await launch(first.disk, later(1));
  assert.deepEqual(b.named(), [1]);
  await restore(b, workspaceJson([p], [], [], NOW));
  await restore(b, acgmeCasesJson([row(A)], NOW));
  await editCaseFields(b.cases, "p1", (c) => ({ ...c, notes: "first\ntyped since", updatedAt: later(1).toISOString() }), []);
  assert.equal(b.lists().pages[0].notes, "first\ntyped since");
  b.disk.files.set(recordKey(1), text);
  const c = await launch(b.disk, later(2));
  await finishLogged(c.cases, later(2));
  const problems = c.records.problems().unread;
  t.diagnostic(JSON.stringify({ notes: c.lists().pages.map((x) => x.notes), named: problems.map((u) => ({ n: u.n, labels: u.labels, restorable: u.restorable })) }));
  assert.deepEqual([c.lists().pages.length, c.lists().log.length], [1, 1]);
  assert.match(c.lists().pages[0].notes ?? "", /typed since/);
});
type _ = AcgmeCase;
