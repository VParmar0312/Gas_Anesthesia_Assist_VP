/** S-577: a backup made while the pages cannot be read does not doubt an answer that the case's list note calls answered. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { asGiven, withListAnswers } from "../../../../expo/content/acgme/caseModel";
import { countsTowardProgress } from "../../../../expo/content/cases";
import { unsureCases } from "../../../../expo/content/caseWorkspace";
import { oldPhone, OLD_KEYS, NOW, row } from "../../../../expo/tests/helpers/cases";
import { at, open } from "./app";

const LISTS = [
  "Imported from your ACGME list (case 12): confirm year in program, site, attending, age band and the rest of the form",
  "Imported from your case list: confirm age band, ASA and the rest",
];
const BOTH = ["ASA class", "Patient age band"];
const answered = (note: string, fields = BOTH) => row("G-AAAA2", "2026-12-01", { reconcile: withListAnswers([note], fields) });

test("S-577: unsureCases skips a field the list's note calls answered, and still doubts the other", () => {
  for (const note of LISTS) {
    const c = answered(note);
    assert.equal(countsTowardProgress(c), true, "as logged it counts");
    const [out] = unsureCases([c]);
    assert.deepEqual([out.reconcile, countsTowardProgress(out)], [c.reconcile, true], note);
    // A plain case with no list note is doubted as before.
    assert.match(unsureCases([row("G-AAAA3")])[0].reconcile!.join(), /May not have been answered: ASA class, Patient age band/);
    // One answered, the other not: that one is owed by the note itself.
    assert.equal(countsTowardProgress(unsureCases([answered(note, [BOTH[0]])])[0]), false);
    assert.equal(asGiven(answered(note, [BOTH[0]])).ageBand, "");
  }
});

test("S-577: the whole way: a full backup made with the pages unreadable, restored on a new phone, counts the case", async (t) => {
  at(t, NOW);
  const c = answered(LISTS[1]);
  const d = await oldPhone({ pages: [], log: [c], trash: [], filing: {} });
  delete d.manifest["gas:preferences:v1"];
  d.manifest[OLD_KEYS.pages] = "{oops";
  const a = await open(t, d);
  assert.ok(a.data.caseRecords.onOld && a.data.workspaceStore.snapshot().error);
  assert.equal(a.lists().log.filter(countsTowardProgress).length, 1, "here");
  const file = await a.backUp();
  const b = await open(t);
  await b.choose(file);
  assert.deepEqual([b.lists().log.length, b.lists().log.filter(countsTowardProgress).length], [1, 1], b.lists().log[0]?.reconcile?.join(" | "));
});
