/** S-439: taking the case pages away in storage recovery, or while they cannot be read, never turns an open question into an answer. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../../../../expo/content/acgme/batch";
import { UNSURE, type AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { quickRepeat } from "../../../../expo/content/acgme/quickLog";
import { countsTowardProgress, progressLog } from "../../../../expo/content/cases";
import { givenCases, type GasCase } from "../../../../expo/content/caseWorkspace";
import { recordNumber, type CaseLists } from "../../../../expo/content/storedCase";
import { finishLogged } from "../../../../expo/services/workspaceLog";
import { bin, launch, later, NOW, oldPhone, OLD_KEYS, row, submitted, type Launch } from "../../../../expo/tests/helpers/cases";
import { type Disk, IosStorage } from "../../../../expo/tests/helpers/iosStorage";
import * as caseLine from "../../../../expo/features/log/caseLine";
import * as logListsModel from "../../../../expo/features/log/logListsModel";
import { appStores, screen, textIn } from "../../../../expo/tests/helpers/screen";
import { cesarean, read } from "./app";

const ID = "G-AAAA2";
const PHONES: [string, (d: Disk, when?: Date) => Promise<Launch>][] = [
  ["records", (d, when = NOW) => launch(d, when)],
  ["old stores", (d, when = NOW) => launch(d, when, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)))],
];
const asking = cesarean(ID, ["asa", "ageBand"]);
/** What every screen and count takes the log's case for. */
const says = (l: CaseLists) => {
  const [c] = givenCases(l.log, l.pages) as { asa?: number; ageBand?: string }[];
  return { asa: c.asa, ageBand: c.ageBand || undefined, counts: progressLog(l.log, read(l.pages), read(l.filing)).filter(countsTowardProgress).length };
};
const NOBODY = { asa: undefined, ageBand: undefined, counts: 0 };

for (const [name, start] of PHONES)
  test(`S-439, ${name}: Reset cases with the pages sound: the log row says what is owed`, async () => {
    const a = await start(await oldPhone({ pages: [asking], log: [asking.draft], trash: [], filing: {} }));
    await finishLogged(a.cases, NOW);
    assert.deepEqual(says(a.lists()), NOBODY, "before");
    await a.pages.startFresh();
    assert.deepEqual([a.lists().pages.length, says(a.lists())], [0, NOBODY]);
  });

const ready = (l: CaseLists) => readyToFile(l.log, l.filing, requiredReviews(l.pages), "2026-12-22").map((c) => c.caseId);
test("S-439, old stores: Reset cases while the pages cannot be read: each row in the log and in Trash says that its ASA 2 and adult band may not have been answered, and is not ready to file", async () => {
  const [IN_TRASH, SENT, OWN] = ["G-AAAA4", "G-AAAA5", "G-AAAA6"];
  const own = { ...row(OWN), asa: 4, ageBand: "≥65 years" } as AcgmeCase;
  const d = await oldPhone({ pages: [asking], log: [asking.draft, row(SENT), own], trash: [bin(IN_TRASH)], filing: { [SENT]: submitted } });
  const s = new IosStorage(d);
  for (const k of [OLD_KEYS.pages, `${OLD_KEYS.pages}:previous`]) await s.setItem(k, "{oops");
  const a = await PHONES[1][1](d);
  assert.ok(a.records.onOld && a.pages.snapshot().error);
  await a.pages.startFresh();
  await finishLogged(a.cases, later(1));
  const l = a.lists();
  const note = `${UNSURE}ASA class, Patient age band`;
  const notes = (c?: AcgmeCase) => c?.reconcile?.join(" | ");
  assert.deepEqual(
    { ready: ready(l), log: notes(l.log.find((c) => c.caseId === ID)), trash: notes(l.trash[0].case), sent: notes(l.log.find((c) => c.caseId === SENT)), own: notes(l.log.find((c) => c.caseId === OWN)) },
    { ready: [OWN], log: note, trash: note, sent: undefined, own: undefined },
  );
});

test("S-439, old stores: Restore previous cases, whose copy does not have the page: the log row says what is owed", async () => {
  const d = await oldPhone({ pages: [], log: [asking.draft], trash: [], filing: {} });
  const a = await PHONES[1][1](d);
  // The page came from a plans file: one change, so the copy before it has no page.
  await a.cases.change((l) => ({ next: { ...l, pages: [asking] }, result: undefined }));
  assert.deepEqual(says(a.lists()), NOBODY, "before");
  await a.pages.recoverPrevious();
  assert.deepEqual([a.lists().pages.length, says(a.lists())], [0, NOBODY]);
});

/** The Trash rows as the Log tab draws them, with the pages in this state. */
async function trashRow(t: Parameters<typeof appStores>[0], state: "loading" | "unreadable") {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { loggedAt: _, ...open } = asking;
  const d = await oldPhone({ pages: [open as GasCase], log: [row("G-AAAA3")], trash: [{ ...bin(ID), case: asking.draft }], filing: {} });
  if (state === "unreadable") d.manifest[OLD_KEYS.pages] = "{oops";
  const { data } = appStores(t, d, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key)));
  const keep = state === "loading" ? data.allStores.filter(({ store }) => !Object.is(store, data.workspaceStore)) : data.allStores;
  await Promise.all(keep.map(({ store }) => store.load()));
  t.diagnostic(`pages: ${JSON.stringify({ ...data.workspaceStore.snapshot(), data: data.workspaceStore.snapshot().data.length })}`);
  const s = screen("features/CaseList.tsx", data, { "services/useServiceDay": { useLocalDay: () => "2026-12-22" }, "expo-router": { useRouter: () => ({}), useFocusEffect: () => {} }, "features/log/logListsModel": logListsModel, "features/log/caseLine": caseLine });
  const toggle = s.draw().find((n) => /^Trash/.test(n.props.title ?? ""))!;
  toggle.props.onPress();
  return s.draw().filter((n) => n.type === "Txt").map(textIn).find((x) => x.includes(ID))!;
}
test("S-439: a Trash row names no ASA class or age band while the pages load or cannot be read", async (t) => {
  for (const state of ["loading", "unreadable"] as const) {
    const said = await trashRow(t, state);
    assert.doesNotMatch(said, /ASA 2|12 to <65/, `${state}: ${said}`);
  }
});
test("S-439, kept as it is: Repeat while the pages cannot be read opens the sheet and asks both, so it writes no answer nobody gave", () => {
  const given = { ...row(ID), asa: 4, ageBand: "≥65 years" } as AcgmeCase;
  assert.equal(quickRepeat(givenCases([given], undefined), "2026-12-22"), undefined);
});
