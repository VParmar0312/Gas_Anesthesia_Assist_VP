/**
 * S-349: what the proof of ADR-007 asks besides the kill points (tests/case-records.test.ts, scripts/kill-test.py): the
 * same two backups restored twice, and a phone that comes straight from the App Store version 1.0.0. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { scene } from "../content/devScenes";
import { readBackup, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { receiveFilings } from "../services/filingRestore";
import { addPages, addRows } from "../services/workspaceLog";
import { bin, filed, launch, later, NOW, oldPhone, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores } from "./helpers/screen";

/** What "Check and restore" on the Data page does with the cases of a backup. */
async function restore(a: Launch, text: string) {
  const b = readBackup(text);
  await receiveFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, b, later(3));
  const sent = (id: string) => ["submitted", "filed", "changed"].includes(a.filing.snapshot().data[id]?.status ?? "");
  return b.kind === "acgme" ? addRows(a.cases, b.cases, sent) : addPages(a.cases, b.cases, sent);
}

test("S-349: an older log backup and an older plans backup restored twice: the second time adds nothing and changes nothing", async () => {
  const before = await launch(
    await oldPhone({
      pages: [page("p1", "G-AAAA1"), page("p2", "G-AAAA2", false), page("p3", "G-AAAA3")],
      log: [row("G-AAAA1"), row("G-AAAA3"), row("G-AAAA4"), row("G-AAAA5")],
      trash: [],
      filing: { "G-AAAA1": filed(), "G-AAAA4": submitted },
    }),
  );
  const l = before.lists();
  const files = [
    withReceipts(acgmeCasesJson(l.log, NOW), l.filing),
    withReceipts(workspaceJson(l.pages, [], [], NOW), l.filing),
  ];
  // Since the backup: one case edited, one deleted, one filed, one new.
  const since = async () => {
    const a = await launch(before.disk.clone());
    await a.log.update((v) => [
      ...v.filter((c) => c.caseId !== "G-AAAA5").map((c) => (c.caseId === "G-AAAA3" ? ({ ...c, site: "Other OR" } as AcgmeCase) : c)),
      row("G-AAAA6"),
    ]);
    await a.trash.update(() => [bin("G-AAAA5")]);
    await a.filing.update((v) => ({ ...v, "G-AAAA4": filed("M-4") }));
    return a.disk;
  };
  for (const [phone, make] of [["this phone, later", since], ["a new phone", async () => new Disk()]] as const)
    for (const order of [files, [...files].reverse()]) {
      const d = await make();
      const a = await launch(d);
      for (const f of order) await restore(a, f);
      const once = same(a.lists());
      assert.equal(same((await launch(d)).lists()), once, `${phone}: as saved`);
      const b = await launch(d);
      for (const f of order) assert.equal((await restore(b, f)).added, 0, phone);
      assert.equal(same(b.lists()), once, phone);
      assert.equal(same((await launch(d)).lists()), once, `${phone}: as saved the second time`);
      const { log, trash, filing } = b.lists();
      assert.equal(new Set([...log.map((c) => c.caseId), ...trash.map((t) => t.case.caseId)]).size, log.length + trash.length, "no label twice");
      assert.equal(filing["G-AAAA1"]?.status, "filed", phone);
      if (phone === "this phone, later") {
        assert.deepEqual([filing["G-AAAA4"]?.status, trash.length, log.find((c) => c.caseId === "G-AAAA3")?.site], ["filed", 1, "Other OR"]);
        assert.ok(log.some((c) => c.caseId === "G-AAAA6"));
      } else assert.deepEqual(log.map((c) => filing[c.caseId]?.status).sort(), ["filed", "held", "held", "submitted"], "none ready to file");
    }
});

test("S-349: straight from version 1.0.0: its 8 cases are there, twice over and after a case is logged, and its own store is not touched", async (t) => {
  const [key, text] = Object.entries(scene("v1", "2026-12-23"))[0];
  const d = new Disk();
  d.manifest[key] = null;
  d.files.set(key, text);
  const ids = (JSON.parse(text) as { id: string }[]).map((c) => c.id).sort();
  assert.equal(ids.length, 8);
  for (const time of ["first", "second", "third"]) {
    const { data } = appStores(t, d);
    await Promise.all([data.caseStore.load(), data.caseRecords.load()]);
    assert.deepEqual(data.caseStore.snapshot().data.map((c) => c.id).sort(), ids, time);
    assert.equal(data.caseStore.snapshot().error, null, time);
    assert.equal(data.acgmeCaseStore.snapshot().data.length, time === "third" ? 1 : 0, time);
    if (time === "second") await data.acgmeCaseStore.update((v) => [...v, row("G-AAAA1")]);
    assert.equal(d.text(key), text, time);
  }
});
