/**
 * S-519 (question GAS2-S6-7, part 1): three older cases said to be on ACGME. ANSWER=a: they keep counting. ANSWER=b: they add 0
 * until site and attending are given. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../../../../expo/content/acgme/batch";
import { countedCases, deriveRequirements, notCountedLine, notCountedYet, progressLog, type CaseRecord } from "../../../../expo/content/cases";
import { toFinishCases } from "../../../../expo/features/log/logListsModel";
import { olderLog } from "../../../../expo/tests/helpers/olderLog";
import { Disk } from "../../../../expo/tests/helpers/iosStorage";
import { appStores } from "../../../../expo/tests/helpers/screen";

const older: CaseRecord[] = [3, 4, 5].map((m, i) => ({
  id: `old-${i}`, month: `2026-0${m}`, ageMonths: 480, asa: 2, emergency: false, procedure: `Older case ${i}`, techniques: ["spinal"], credits: [], note: "",
}));
const ANSWER = process.env.ANSWER ?? "a";

for (const [said, before] of [["Yes, all", ANSWER === "b" ? 0 : 3], ["No", 3]] as const)
  test(`S-519 (${ANSWER}): 3 older records answered ${said} are 3 to finish and ${before} counted; with site and attending given, 3 counted`, async (t) => {
    const { data } = appStores(t, new Disk());
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    await data.caseStore.update(() => older);
    const says = () => {
      const [log, pages, filing] = [data.acgmeCaseStore, data.workspaceStore, data.filingStore].map((s) => s.snapshot().data) as [any[], any[], any];
      const counting = progressLog(log, data.workspaceStore.snapshot(), data.filingStore.snapshot());
      return {
        finish: toFinishCases(log, pages, filing).length,
        counted: countedCases([], counting).counted.length,
        spinal: deriveRequirements(data.caseStore.snapshot().data, counting).find((r) => r.ruleId === "spinal")!.completed,
        ready: readyToFile(log, filing, requiredReviews(pages), "2026-12-23").length,
        line: notCountedLine(notCountedYet(counting)),
        status: [...new Set(log.map((c) => filing[c.caseId]?.status))],
      };
    };
    assert.equal(says().spinal, 3, "before they are brought in");
    await olderLog(data).bring(said);
    const now = says();
    console.log(`  ${said}: ${JSON.stringify(now)}`);
    assert.deepEqual([now.finish, now.counted, now.spinal], [3, before, before]);
    assert.ok(!now.status.includes("filed"));
    await data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, site: "Main OR", attending: "Attending A" })));
    const done = says();
    assert.deepEqual([done.finish, done.counted, done.spinal, done.ready, done.line], [said === "No" ? 3 : 0, 3, 3, 0, ""]);
  });
