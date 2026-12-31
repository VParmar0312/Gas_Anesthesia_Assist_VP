/** S-743, S-744, S-747: a case record that cannot be read at one launch, and files restored meanwhile. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { givenCases, openRequiredAsks } from "../../../../expo/content/caseWorkspace";
import { recordKey } from "../../../../expo/content/storedCase";
import { deleteLogged } from "../../../../expo/services/logTrash";
import { addRows, finishLogged } from "../../../../expo/services/workspaceLog";
import { filed, later, launch, NOW, oldPhone, page, row, submitted } from "../../../../expo/tests/helpers/cases";
import { appStores } from "../../../../expo/tests/helpers/screen";
import { asksAndCounts, at, BOTH, cesarean, hide, logOf, open, planned, plansOf } from "./app";

const ID = "G-AAAA2";

for (const [name, theirs] of [["planned page", planned(ID)], ["logged page", cesarean(ID, ["asa", "ageBand"])]] as const)
  test(`S-743: ${name} that asks both, record unreadable, TestFlight log, then plans: asked, 0 counted, during and after`, async (t) => {
    at(t, NOW);
    const first = await open(t);
    await first.choose(plansOf([planned(ID)]));
    assert.deepEqual(asksAndCounts(first.lists()), [[BOTH], 0, 0, 1], "at the start");
    const text = hide(first.disk);
    at(t, later(1));
    const b = await open(t, first.disk);
    assert.deepEqual(b.data.caseRecords.problems().unread.map((u) => u.n), [1]);
    await b.choose(logOf([planned(ID).draft]));
    await b.choose(plansOf([theirs]));
    const during = asksAndCounts(b.lists());
    b.disk.files.set(recordKey(1), text);
    at(t, later(2));
    const c = await open(t, b.disk);
    const after = asksAndCounts(c.lists());
    assert.deepEqual({ during, after }, { during: [[BOTH], 0, 1, 1], after: [[BOTH], 0, 1, 1] });
  });

test("S-744: a page not in the log, answered ASA 3; record unreadable, TestFlight log restored, record reads again: the class is asked, nothing counts", async (t) => {
  at(t, NOW);
  const first = await open(t);
  // The resident answered both; the TestFlight log has the placeholders.
  const p = planned(ID);
  const mine = { ...p, asks: [], draft: { ...p.draft, asa: 3 } as AcgmeCase };
  await first.data.caseRecords.change((l) => ({ next: { ...l, pages: [mine] }, result: undefined }));
  const text = hide(first.disk);
  at(t, later(1));
  const b = await open(t, first.disk);
  await b.choose(logOf([planned(ID).draft]));
  b.disk.files.set(recordKey(1), text);
  at(t, later(2));
  const c = await open(t, b.disk);
  const l = c.lists();
  t.diagnostic(JSON.stringify({ history: l.pages[0].history.at(-1)!.added, row: (l.log[0] as { asa?: number }).asa, page: (l.pages[0].draft as { asa?: number }).asa }));
  assert.deepEqual(asksAndCounts(l), [[["ASA class"]], 0, 1, 1]);
  assert.equal((givenCases(l.log, l.pages)[0] as { asa?: number }).asa, undefined);
});

for (const [state, name] of [[submitted, "submitted"], [filed(), "filed"]] as const)
  test(`S-747: a ${name} case (ASA 3) deleted while unreadable after the file (ASA 2) was restored: the copy that was sent stays in the log`, async () => {
    const own = { asa: 3 } as Partial<AcgmeCase>;
    const p = page("p1", ID);
    const sentPage = { ...p, draft: { ...p.draft, ...own } as AcgmeCase, ...(name === "filed" ? { filedAt: NOW.toISOString() } : {}) };
    const a = await launch(await oldPhone({ pages: [sentPage], log: [row(ID, undefined, own)], trash: [], filing: { [ID]: state } }));
    await deleteLogged(a.cases, a.lists().log[0], later(1), () => true);
    const text = hide(a.disk);
    const b = await launch(a.disk, later(2));
    assert.deepEqual(b.named(), [1]);
    await addRows(b.cases, [row(ID)], b.records.hides);
    b.disk.files.set(recordKey(1), text);
    const c = await launch(b.disk, later(3));
    await finishLogged(c.cases, later(3));
    const l = c.lists();
    assert.deepEqual(
      { log: l.log.map((r) => (r as { asa: number }).asa), page: (l.pages[0].draft as { asa: number }).asa, asks: openRequiredAsks(l.pages[0]), filing: l.filing[ID]?.status },
      { log: [3], page: 3, asks: [], filing: state.status },
    );
  });
void appStores;
