/**
 * S-614, S-616, S-564, S-508, S-685 to S-687: rare orders of backups, over the app's own stores and its own "Check and restore". A value
 * nobody confirmed is asked and counts for nothing, and no case is lost or doubled. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { countsTowardProgress, progressLog } from "../content/cases";
import { confirmAsks, givenCases, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import type { PlanForm } from "../content/planForm";
import { recordKey, type CaseLists } from "../content/storedCase";
import { workspaceJson } from "../content/workspaceBackup";
import { statusWord } from "../features/case/caseStatus";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, finishLogged, saveToLog } from "../services/workspaceLog";
import { heldBy, type Launch, launch, later, NOW, oldPhone, page, row, same, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen } from "./helpers/screen";

const at = (t: TestContext, time: Date) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: time });
};
/** One launch of Gas over a disk, with Preferences to restore from. */
async function open(t: TestContext, disk = new Disk()) {
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await finishLogged(data.caseRecords, new Date());
  const picked = { text: "", made: "" };
  const about = screen("app/(tabs)/today/about.tsx", data, {
    "services/export": { exportText: async (_: string, text: string) => ((picked.made = text), true) },
    "services/pickText": { pickTextFile: async () => ({ name: "backup.json", text: picked.text }) },
    "expo-print": { printAsync: async () => {} },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useFocusEffect: () => {} },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
  });
  const lists = (): CaseLists => ({
    pages: data.workspaceStore.snapshot().data,
    log: data.acgmeCaseStore.snapshot().data,
    trash: data.trashStore.snapshot().data,
    filing: data.filingStore.snapshot().data,
  });
  return {
    disk, data, lists,
    choose: async (text: string) => {
      picked.text = text;
      await press(about.draw(), "Choose a backup file");
    },
    backUp: async () => {
      await press(about.draw(), "Back up Gas");
      return picked.made;
    },
  };
}
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
const cesareans = (l: CaseLists) =>
  progressLog(l.log, read(l.pages), read(l.filing)).filter((c) => countsTowardProgress(c) && minimumsCountedBy(c).includes("cesarean")).length;

/** A cesarean logged on the TestFlight build on 1 Dec: that Gas wrote what was owed in lower case, and only on the page. */
const DAY1 = "2026-12-01T18:00:00.000Z";
const cesarean = (n: number, asks: ("asa" | "ageBand")[]): GasCase => {
  const id = `G-CS${String(n).replace(/[01]/g, "Z").padStart(3, "Z")}`;
  const p = page(`p-${id}`, id);
  const words = asks.map((a) => (a === "asa" ? "asa class" : "patient age band")).join(", ");
  return {
    ...p,
    loggedAt: DAY1,
    draft: { ...p.draft, category: "Cesarean section" } as AcgmeCase,
    ...(asks.length ? { asks: confirmAsks(asks) } : {}),
    status: asks.length ? "done" : "ready",
    history: [...p.history, { at: DAY1, input: "manual", added: words ? `logged; still owed: ${words}` : "logged; ready to file" }],
  };
};
const plansOf = (pages: GasCase[], now = NOW) => workspaceJson(pages, [], [], now);
const logOf = (rows: AcgmeCase[], now = NOW) => acgmeCasesJson(rows, now);
const LABELS = [2, 3, 4, 5, 6, 7, 8, 9].flatMap((a) => [2, 3, 4, 5, 6].map((b) => a * 10 + b));

test("S-614: a TestFlight log file with a plans file of this build asks what nobody answered: 12 of 12, and 28 cesareans count", async (t) => {
  // 4 owe the class, 4 both, 4 the age band alone; 28 owe nothing.
  const kinds = [["asa"], ["asa", "ageBand"], ["ageBand"]] as const;
  const pages = LABELS.map((n, i) => cesarean(n, i < 12 ? [...kinds[i % 3]] : []));
  const asked = (l: CaseLists) => l.pages.filter((p) => openRequiredAsks(p).length).length;
  for (const closed of [false, true]) {
    at(t, NOW);
    const log = logOf(pages.map((p) => p.draft));
    let two = await open(t);
    await two.choose(plansOf(pages));
    if (closed) two = await open(t, two.disk);
    await two.choose(log);
    assert.deepEqual([asked(two.lists()), cesareans(two.lists())], [12, 28], "phone 2");
    const own = plansOf(two.lists().pages);
    for (const order of [[own, log], [log, own]]) {
      at(t, later(1));
      let three = await open(t);
      await three.choose(order[0]);
      if (closed) three = await open(t, three.disk);
      await three.choose(order[1]);
      const l = three.lists();
      assert.deepEqual([asked(l), cesareans(l), l.log.length, l.pages.length], [12, 28, 40, 40], `phone 3, ${order[0] === own ? "plans" : "log"} first, closed ${closed}`);
    }
  }
});

test("S-616: a page that lost its logged mark takes the time it was logged when the log file comes back", async (t) => {
  const p = cesarean(22, []);
  for (const closed of [false, true]) {
    at(t, later(6));
    let a = await open(t);
    await a.choose(plansOf([p]));
    assert.equal(a.lists().pages[0].loggedAt, undefined, "its log entry is not here");
    if (closed) a = await open(t, a.disk);
    await a.choose(logOf([p.draft]));
    assert.equal(a.lists().pages[0].loggedAt, DAY1);
    // Its own files, on the next phone.
    const files = [plansOf(a.lists().pages), logOf(a.lists().log)];
    at(t, later(9));
    const b = await open(t);
    for (const f of files) await b.choose(f);
    assert.equal(b.lists().pages[0].loggedAt, DAY1);
  }
});

/** The page of such a case as its plans file had it before it was logged, and the log file made after. */
const planned = (n: number) => {
  const { loggedAt: _, ...c } = cesarean(n, ["asa", "ageBand"]);
  return { ...c, status: "planned" as const, history: c.history.slice(0, 1) } as GasCase;
};
const BOTH = ["ASA class", "Patient age band"];
const asksAndCounts = (l: CaseLists) => [l.pages.map((p) => openRequiredAsks(p)), cesareans(l), l.log.length, l.pages.length];

test("S-685: a TestFlight plans file from before the case was logged, then a second phone's plans file and the TestFlight log: asks both, counts 0", async (t) => {
  const log = logOf([planned(22).draft]);
  for (const closed of [false, true])
    for (const second of ["plans first", "log first", "logged again there"]) {
      const files = [plansOf([planned(22)]), log];
      at(t, NOW);
      let two = await open(t);
      for (const f of second === "log first" ? files.reverse() : files) {
        await two.choose(f);
        if (closed) two = await open(t, two.disk);
      }
      if (second === "logged again there") {
        await deleteLogged(two.data.caseRecords, two.lists().log[0], NOW, two.data.maybeSent);
        await saveToLog(two.data.caseRecords, [two.lists().pages[0].id], NOW, "finish-later", undefined, two.data.maybeSent);
      }
      assert.deepEqual(asksAndCounts(two.lists()), [[BOTH], 0, 1, 1], `phone 2, ${second}`);
      const own = plansOf(two.lists().pages);
      for (const order of [[own, log], [log, own]]) {
        at(t, later(1));
        let three = await open(t);
        for (const f of order) {
          await three.choose(f);
          if (closed) three = await open(t, three.disk);
        }
        assert.deepEqual(asksAndCounts(three.lists()), [[BOTH], 0, 1, 1], `phone 3, ${second}, ${order[0] === own ? "plans" : "log"} first, closed ${closed}`);
        assert.ok(three.lists().pages[0].loggedAt);
      }
    }
});

test("S-686: a full backup of a phone that had only the TestFlight log answers nothing; one with the page in it is believed", async (t) => {
  for (const p of [planned(22), cesarean(22, ["asa", "ageBand"])]) {
    at(t, NOW);
    const two = await open(t);
    await two.choose(logOf([p.draft]));
    const full = await two.backUp();
    for (const order of [[plansOf([p]), full], [full, plansOf([p])]]) {
      at(t, later(1));
      const three = await open(t);
      for (const f of order) await three.choose(f);
      assert.deepEqual(asksAndCounts(three.lists()), [[BOTH], 0, 1, 1], order[0] === full ? "full backup first" : "plans first");
    }
  }
  // The page is in the full backup, and its questions were answered there: ASA 2, 12 to <65.
  at(t, NOW);
  const old = cesarean(22, ["asa", "ageBand"]);
  const two = await open(t);
  await two.choose(plansOf([{ ...old, asks: [] }]));
  await two.choose(logOf([old.draft]));
  const full = await two.backUp();
  const three = await open(t);
  await three.choose(plansOf([old]));
  await three.choose(full);
  assert.deepEqual(asksAndCounts(three.lists()), [[[]], 1, 1, 1]);
});

const A = "G-AAAA2";
const word = (c: GasCase) => statusWord(c, undefined, "2026-12-30");

test("S-508: Restore in Recovery of a case as it was before it was logged, with its log entry in Trash, reads Removed from log", async () => {
  const a0 = await launch(await oldPhone({ pages: [page("p1", A, false)], log: [], trash: [], filing: {} }));
  await saveToLog(a0.cases, ["p1"], NOW, "finish-later");
  const log = acgmeCasesJson(a0.lists().log, NOW);
  a0.disk.files.set(recordKey(1), "{");
  const a = await launch(a0.disk);
  await addRows(a.cases, JSON.parse(log).cases);
  await deleteLogged(a.cases, a.lists().log[0], later(1));
  await a.records.restore(1);
  assert.deepEqual([a.named(), a.lists().log.length, a.lists().trash.length], [[], 0, 1]);
  assert.equal(word(a.lists().pages[0]), "Removed from log");
  const text = same(a.lists());
  await finishLogged(a.cases, later(2));
  assert.equal(same(a.lists()), text, "the next launch changes nothing");
  await restoreLogged(a.cases, a.lists().trash[0], later(2));
  assert.deepEqual([a.lists().log.length, a.lists().trash.length, !!a.lists().pages[0].loggedAt], [1, 0, true]);
});

/** The record of a case, as a build that does not know its version reads it, and `meanwhile`; then it reads again. */
async function readAgain(first: Disk, meanwhile: (b: Launch) => Promise<unknown>, pages = 2) {
  const text = first.text(recordKey(1))!;
  first.files.set(recordKey(1), text.replace('"version":1', '"version":9'));
  const b = await launch(first, later(2));
  assert.deepEqual(b.named(), [1]);
  await meanwhile(b);
  b.disk.files.set(recordKey(1), text);
  const c = await launch(b.disk, later(3));
  assert.equal(c.lists().pages.length, pages);
  await finishLogged(c.cases, later(3));
  assert.equal(same((await launch(c.disk, later(4))).lists()), same(c.lists()), "as saved");
  await finishLogged(c.cases, later(5));
  assert.equal(same((await launch(c.disk, later(6))).lists()), same(c.lists()), "the next launch changes nothing");
  return c.lists();
}

test("S-508: a case that could not be read at one launch and can at the next has one page, the one changed last or filed, with the notes of both", async () => {
  const at0 = { ...page("p1", A), notes: "first" } as GasCase;
  for (const [here, back, want] of [
    [{ updatedAt: later(1).toISOString(), notes: "later" }, {}, "later\nfirst"],
    [{}, { updatedAt: later(2).toISOString(), notes: "edited since" }, "edited since\nfirst"],
    [{ filedAt: NOW.toISOString(), notes: "filed" }, { updatedAt: later(2).toISOString() }, "filed\nfirst"],
  ] as [Partial<GasCase>, Partial<GasCase>, string][]) {
    const a = await launch(await oldPhone({ pages: [{ ...at0, ...here }], log: [row(A)], trash: [], filing: {} }));
    const l = await readAgain(a.disk, (b) => addPages(b.cases, [{ ...at0, ...back }]));
    assert.deepEqual([l.pages.length, l.pages[0].notes, !!l.pages[0].loggedAt, !!l.pages[0].filedAt, l.log.length], [1, want, true, !!here.filedAt, 1]);
  }
});

test("S-508: what the resident wrote on a page that was there twice is on the one that stays, also when that one was only logged later", async () => {
  const item = (text: string, done = false) => ({ text, done, from: "mine" as const, phase: "Before" });
  const plan = (more: Partial<PlanForm>): PlanForm => ({ chips: { induction: ["Propofol"] }, notes: {}, updatedAt: NOW.toISOString(), ...more });
  const day1 = { ...page("p1", A, false), notes: "first", planForm: plan({}), checklist: [item("Warm the room")] } as GasCase;
  const day2 = {
    ...day1,
    updatedAt: later(1).toISOString(),
    notes: "first; written on day 2",
    planForm: plan({ chips: { induction: ["Ketamine"] }, notes: { intro: "Video first" } }),
    checklist: [item("Warm the room", true), item("Second IV")],
    draft: { ...day1.draft, site: "Annex" },
  } as GasCase;
  const a = await launch(await oldPhone({ pages: [day2], log: [], trash: [], filing: {} }));
  const l = await readAgain(a.disk, async (b) => {
    await addPages(b.cases, [day1]);
    await saveToLog(b.cases, ["p1"], later(2), "finish-later");
  });
  assert.deepEqual([l.pages.length, l.log.length, l.log[0].site, !!l.pages[0].loggedAt], [1, 1, "Main OR", true]);
  const [p] = l.pages;
  assert.equal(p.notes, "first; written on day 2");
  assert.deepEqual([p.planForm!.chips, p.planForm!.notes], [{ induction: ["Propofol", "Ketamine"] }, { intro: "Video first" }]);
  assert.deepEqual(p.checklist.map((i) => i.text), ["Warm the room", "Second IV"]);
  // Its entry counts; what the other copy said of the case is named, as in S-356.
  assert.equal(p.history.at(-1)!.added, "this page was here twice; the other copy had site Annex");
});

const inPlaces = (l: CaseLists) => [l.log.map((c) => c.caseId), l.trash.map((t) => t.case.caseId), l.pages.map((p) => [!!p.loggedAt, word(p)])];
const oneRow = (r: AcgmeCase) => oldPhone({ pages: [], log: [r], trash: [], filing: {} });

test("S-687: a case that came back from its log file while it could not be read, and was deleted, is in the log only once it reads again", async () => {
  const back = async (b: Launch, more: Partial<AcgmeCase> = {}) => {
    await addRows(b.cases, [row(A, undefined, more)]);
    await deleteLogged(b.cases, b.lists().log[0], later(2));
  };
  assert.deepEqual(inPlaces(await readAgain((await launch(await oneRow(row(A)))).disk, back, 0)), [[A], [], []]);
  // With its page, which names what only the deleted copy had.
  const p = page("p1", A);
  const phone = async () => (await launch(await oldPhone({ pages: [p], log: [row(A)], trash: [], filing: {} }))).disk;
  for (const [more, said] of [[{}, []], [{ site: "Annex", asa: 3 }, ["this case was in the log and in Trash; the copy in Trash had ASA 3; site Annex"]]] as const) {
    const l = await readAgain(await phone(), (b) => back(b, more as Partial<AcgmeCase>), 1);
    assert.deepEqual([inPlaces(l), l.log[0].site], [[[A], [], [[true, word(p)]]], "Main OR"]);
    assert.deepEqual(l.pages[0].history.map((h) => h.added).filter((x) => x.startsWith("this case was")), said);
  }
  // Its page came back too, and reads Removed from log there.
  const both = await readAgain(await phone(), async (b) => {
    await addPages(b.cases, [p]);
    await back(b);
  });
  assert.deepEqual(inPlaces(both), [[A], [], [[true, word(p)]]]);
  // The deleted copy is the one that could not be read, and it says something else: with no page to say it, both stay.
  const gone = await oldPhone({ pages: [], log: [], trash: [{ case: row(A), deletedAt: NOW.toISOString() }], filing: {} });
  const add = (site: string) => (b: Launch) => addRows(b.cases, [row(A, undefined, { site })]);
  assert.deepEqual(inPlaces(await readAgain((await launch(gone.clone())).disk, add("Main OR"), 0)), [[A], [], []]);
  assert.deepEqual(inPlaces(await readAgain((await launch(gone)).disk, add("Annex"), 0)), [[A], [A], []]);
});

test("S-687: a page that says Removed from log reads logged once its entry is back from a file and it can be read again", async () => {
  const a = await launch(await oldPhone({ pages: [page("p1", A)], log: [row(A)], trash: [], filing: {} }));
  await deleteLogged(a.cases, a.lists().log[0], later(1));
  await a.trash.update(() => []);
  const l = await readAgain(a.disk, (b) => addRows(b.cases, [row(A)]), 1);
  assert.deepEqual(inPlaces(l), [[A], [], [[true, word(page("p1", A))]]]);
});

test("S-687: the answers of a deleted case are asked again, not lost to the placeholders of a log file added while it could not be read", async () => {
  const phone = async (own: Partial<AcgmeCase>, more: Partial<GasCase> = {}, filing: CaseLists["filing"] = {}) => {
    const p = page("p1", A);
    const a = await launch(await oldPhone({ pages: [{ ...p, ...more, draft: { ...p.draft, ...own } as AcgmeCase }], log: [row(A, undefined, own)], trash: [], filing }));
    await deleteLogged(a.cases, a.lists().log[0], later(1));
    return a.disk;
  };
  // The TestFlight log says ASA 2 and 12 to <65 for whatever nobody answered.
  const back = (b: Launch) => addRows(b.cases, [row(A)]);
  const said = (l: CaseLists) => {
    const [c] = givenCases(l.log, l.pages) as { asa?: number; ageBand?: string }[];
    return [inPlaces(l).slice(0, 2), !!l.pages[0].loggedAt, openRequiredAsks(l.pages[0]), c.asa, c.ageBand || undefined];
  };
  const answers = { asa: 3, ageBand: "≥65 years" } as Partial<AcgmeCase>;
  const l = await readAgain(await phone(answers), back, 1);
  assert.deepEqual(said(l), [[[A], []], true, BOTH, undefined, undefined]);
  assert.ok(l.pages[0].history.some((h) => /ASA 3/.test(h.added) && /≥65 years/.test(h.added)), "its history names them");
  // One answer differs: only that one is asked.
  assert.deepEqual(said(await readAgain(await phone({ asa: 3 } as Partial<AcgmeCase>), back, 1)), [[[A], []], true, [BOTH[0]], undefined, "12 to <65 years"]);
  // The same answers: nothing to ask. Nobody answered: both are still asked.
  assert.deepEqual(said(await readAgain(await phone({}), back, 1)), [[[A], []], true, [], 2, "12 to <65 years"]);
  assert.deepEqual(said(await readAgain(await phone({}, { asks: confirmAsks(["asa", "ageBand"]) }), back, 1)), [[[A], []], true, BOTH, undefined, undefined]);
  // Also when it was logged in this Gas, whose own log file would say what is owed: the file can be the TestFlight one.
  const logged = { at: NOW.toISOString(), input: "manual" as const, added: "logged; still owed: ASA class, patient age band" };
  const here = { asks: confirmAsks(["asa", "ageBand"]), history: [...page("p1", A).history, logged] };
  assert.deepEqual(said(await readAgain(await phone({}, here), back, 1)), [[[A], []], true, BOTH, undefined, undefined]);
  // D-13: on ACGME already, so nothing is asked and its entry stays as it is.
  const sent = await readAgain(await phone(answers, {}, { [A]: submitted }), back, 1);
  assert.deepEqual([openRequiredAsks(sent.pages[0]), sent.log[0], sent.filing[A]?.status], [[], row(A), "submitted"]);
});

test("S-687 (D-13): an older case that came back under another label is in the log once; the sent copy stays, or else the finished one, held when the other may be on ACGME", async () => {
  const B = "G-BBBB2";
  const older = (label: string, more: Partial<AcgmeCase> = {}) => row(label, undefined, { legacyId: "old-1", ...more } as Partial<AcgmeCase>);
  const unfinished = { site: "", reconcile: ["Finish: Site"] };
  for (const [mine, its, sent, held, stays] of [
    [{}, {}, "", "", A],
    [unfinished, {}, "", "", B],
    [{}, {}, B, "", B],
    [{}, {}, A, "", A],
    [{}, {}, "", B, A],
  ] as const) {
    const first = (await launch(await oldPhone({ pages: [], log: [older(A, mine as Partial<AcgmeCase>)], trash: [], filing: sent === A ? { [A]: submitted } : {} }))).disk;
    const l = await readAgain(first, async (b) => {
      await addRows(b.cases, [older(B, its)]);
      await b.filing.update(() => ({ ...(sent === B ? { [B]: submitted } : held === B ? { [B]: heldBy } : {}) }));
    }, 0);
    assert.deepEqual(l.log.map((c) => c.caseId), [stays]);
    assert.deepEqual(l.trash.map((t) => t.case.caseId), [stays === A ? B : A], "the other copy is not lost");
    assert.equal(l.filing[stays]?.status, sent ? "submitted" : held ? "held" : undefined);
  }
  // Both on ACGME: neither is touched.
  const sentA = (await launch(await oldPhone({ pages: [], log: [older(A)], trash: [], filing: { [A]: submitted } }))).disk;
  const l = await readAgain(sentA, async (b) => {
    await addRows(b.cases, [older(B)]);
    await b.filing.update((v) => ({ ...v, [B]: submitted }));
  }, 0);
  assert.deepEqual([l.log.length, l.trash.length], [2, 0]);
});
