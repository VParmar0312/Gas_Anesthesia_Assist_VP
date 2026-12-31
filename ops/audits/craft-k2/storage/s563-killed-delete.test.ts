/** S-563: on the old stores, Gas closed after each storage step of a delete; what the next launch shows. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmAsks, openRequiredAsks, type GasCase } from "../../../../expo/content/caseWorkspace";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { removedFromLog } from "../../../../expo/content/logFlow";
import { recordNumber, type CaseLists } from "../../../../expo/content/storedCase";
import { deleteCase, deleteLogged } from "../../../../expo/services/logTrash";
import { finishLogged } from "../../../../expo/services/workspaceLog";
import { bin, launch, later, NOW, oldPhone, page, row, type Launch } from "../../../../expo/tests/helpers/cases";
import { type Disk, IosStorage } from "../../../../expo/tests/helpers/iosStorage";

const ID = "G-DEL22";
const old = (d: Disk, when = NOW) => launch(d, when, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)));
const more = (n: number, k: number) => Array.from({ length: n }, (_, i) => `G-M${k}${i + 2}XX`);
const rowOf = (a: Launch) => a.lists().log.find((r) => r.caseId === ID)!;
const DELETES: Record<string, (a: Launch) => Promise<unknown>> = {
  Delete: (a) => deleteLogged(a.cases, rowOf(a), later(1), () => false),
  "Delete this case": (a) => deleteCase(a.cases, "p1", later(1), () => false),
};
/** Where the case is, in words. */
const state = (l: CaseLists) => {
  const p = l.pages.find((c) => c.id === "p1");
  return [
    p ? (p.loggedAt ? "page logged" : removedFromLog(p) ? "page Removed from log" : "page not logged") : "no page",
    l.log.some((r) => r.caseId === ID) ? "in the log" : "",
    l.trash.some((t) => t.case.caseId === ID) ? "in Trash" : "",
  ].filter(Boolean).join(", ");
};
const WAS = "page logged, in the log";
/** Trash is written first (ADR-007 §10): the case is in both, and Delete or Restore finishes. */
const BOTH = "page logged, in the log, in Trash";
const REMOVED = "page Removed from log, in Trash";

for (const [name, run] of Object.entries(DELETES))
  for (const [size, n] of [["short lists, in the manifest", 0], ["long lists, each a file", 6]] as const)
    for (const [asks, own] of [["nothing asked", {}], ["ASA class asked", { asks: confirmAsks(["asa"]) }]] as const)
      for (const [next, start] of [["old stores", old], ["case records", (d: Disk, when?: Date) => launch(d, when)]] as const)
        test(`S-563: ${name}, ${size}, ${asks}; then a launch on the ${next}`, async (t) => {
          const p = { ...page("p1", ID), ...own } as GasCase;
          const base = await oldPhone({ pages: [p, ...more(n, 1).map((id) => page(`p-${id}`, id))], log: [p.draft as AcgmeCase, ...more(n, 1).map((id) => row(id))], trash: more(n, 2).map((id) => bin(id)), filing: {} });
          const seen: Record<string, number> = {};
          /** Launches that find the fault itself, before the launch's own repair (finishLogged). */
          let faults = 0;
          for (let k = 0, dead = true; dead; k++) {
            const a = await old(base.clone());
            a.raw.killAt = a.raw.steps + k;
            await run(a).catch(() => {});
            dead = a.raw.dead;
            const b = await start(a.disk, later(2));
            if (state(b.lists()) === "page logged, in Trash") faults++;
            await finishLogged(b.cases, later(2));
            const l = b.lists();
            const now = state(l);
            seen[now] = (seen[now] ?? 0) + 1;
            const allowed = [WAS, BOTH, REMOVED, ...(name === "Delete this case" ? ["no page, in Trash"] : [])];
            assert.ok(allowed.includes(now), `stopped after ${k} steps: ${now}`);
            const page1 = l.pages.find((c) => c.id === "p1");
            const kept = l.trash.find((x) => x.case.caseId === ID)?.case;
            if ("asks" in own) assert.ok(page1 ? openRequiredAsks(page1).includes("ASA class") : kept!.reconcile?.join().includes("ASA class"), `step ${k}: still asked`);
            // Run again, or restored from Trash, the case is whole.
            if (now === BOTH) {
              await run(b);
              assert.ok([REMOVED, "no page, in Trash"].includes(state(b.lists())), `step ${k}: Delete again finishes`);
            }
          }
          assert.ok(faults > 0, "a stop does leave the page logged with its entry in Trash, so the repair is what is tested");
          t.diagnostic(JSON.stringify({ ...seen, faults }));
        });
