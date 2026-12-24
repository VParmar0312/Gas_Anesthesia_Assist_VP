/**
 * S-343, S-240, S-245: which cases Progress counts (one rule for the bars, the header, the intracerebral line and the
 * save message), when the intracerebral minimum is met, and where pace starts. Synthetic cases only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { asGiven, withoutAnswers, type AcgmeCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import { fromCaseRecord } from "../content/acgme/migrate";
import { paceRows, type Residency } from "../content/acgme/pace";
import { asUnfinished } from "../content/acgme/quickLog";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { logCases } from "../content/caseNow";
import {
  countedCases,
  countsTowardProgress,
  deriveRequirements,
  intracerebralSplit,
  notCountedLine,
  notCountedYet,
  progressLog,
  type CaseRecord,
} from "../content/cases";
import { confirmAsks, givenCases, startFromText, unsureCases, type GasCase } from "../content/caseWorkspace";
import { SCENE_KEYS, scene } from "../content/devScenes";
import { toFinish } from "../content/todayCases";
import * as logView from "../features/log/logView";
import { receiveFilings } from "../services/filingRestore";
import { addPages, addRows } from "../services/workspaceLog";
import { byWord, filed, heldBy, page as pageOf, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, progressScreen, screen, textIn } from "./helpers/screen";

const NOW = new Date("2026-12-23T12:00:00Z");
const DAY = "2026-12-23";
const OWES = "1 saved case doesn't count yet: it needs details the ACGME form requires. Finish it under To finish.";
const G = (i: number) => `G-${"23456789ABCDEFGHJKLMNPQR"[i]}2222`;
const count = (log: AcgmeCase[], id: string, older: CaseRecord[] = []) =>
  deriveRequirements(older, log).find((r) => r.id === id)!.completed;

/** "hip fracture spinal", typed and logged with its ASA class and age band still open. */
function typed(): { page: GasCase; saved: AcgmeCase } {
  const made = startFromText(
    "hip fracture spinal",
    DAY,
    { yearInProgram: 2, site: "Main OR", attending: "Attending A" },
    [],
    "c1",
    NOW,
    checklistFor,
    (x) => x,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
  const { cases, log } = logCases([made], [], [made.id], NOW);
  return { page: cases[0], saved: log[0] };
}
const brains = (n: number, category: string, from = 0) =>
  Array.from({ length: n }, (_, i) => row(G(from + i), DAY, { category } as Partial<AcgmeCase>));
const older = (id: string, more: Partial<CaseRecord> = {}): CaseRecord => ({
  id,
  month: "2026-10",
  ageMonths: 600,
  asa: 3,
  emergency: false,
  procedure: "Craniotomy",
  techniques: ["general"],
  credits: ["brain"],
  note: "",
  ...more,
});

/** The Log tab's Progress as it is drawn, over the app's own stores; `now` is the phone's date. */
async function progress(
  t: TestContext,
  s: {
    log?: AcgmeCase[];
    pages?: GasCase[];
    filing?: Record<string, FilingState>;
    older?: CaseRecord[];
    residency?: Residency;
    today?: string;
    then?: (data: ReturnType<typeof appStores>["data"]) => Promise<unknown>;
  },
) {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(`${s.today ?? DAY}T12:00:00`) });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => s.pages ?? []);
  await data.acgmeCaseStore.update(() => s.log ?? []);
  await data.filingStore.update(() => s.filing ?? {});
  await s.then?.(data);
  await data.caseStore.update(() => s.older ?? []);
  if (s.residency)
    await data.preferencesStore.update((p) => ({
      ...p,
      residencyStart: s.residency!.start,
      residencyYears: s.residency!.years === 4 ? "4" : "3",
    }));
  const log = screen("app/(tabs)/log/index.tsx", data);
  log.draw().find((n) => n.type === "Segmented")!.props.onChange("progress");
  assert.equal(log.draw().filter((n) => n.type === "ProgressView").length, 1);
  const tree = progressScreen(data).draw();
  const texts = tree.filter((n) => n.type === "Txt" || n.type === "Notice").map((n) => textIn(n).replace(/\s+/g, " ").trim());
  const card = (label: string) =>
    tree.filter((n) => n.type === "Card").find((n) => textInProgress(n, label))!;
  return {
    data,
    header: tree.find((n) => n.type === "Panel")!.props.title as string,
    texts,
    line: (start: string) => texts.find((x) => x.startsWith(start)),
    bar: (label: string) => tree.find((n) => n.type === "Progress" && n.props.label === label)!.props.value as number,
    pace: (label: string) => textIn(card(label)),
  };
}
const textInProgress = (n: { props: Record<string, any> }, label: string) =>
  [n.props.children].flat().some((x: any) => x?.type === "Progress" && x.props.label === label);

test("S-343: a typed case logged with its questions open adds 0 and is named; answering both adds 1", async (t) => {
  const { page, saved } = typed();
  assert.deepEqual(page.asks?.map((a) => a.field).filter((f) => f === "asa" || f === "ageBand").sort(), ["ageBand", "asa"]);
  assert.equal(saved.reconcile, undefined); // only the page knows
  const before = await progress(t, { log: [saved], pages: [page] });
  assert.equal(before.bar("Spinal anesthesia"), 0);
  assert.equal(before.header, "0 recorded cases");
  assert.ok(before.texts.includes(OWES), before.texts.join("\n"));

  const answer = { asa: 3, ageBand: "≥65 years" } as Partial<AcgmeCase>;
  const done = { ...saved, ...answer } as AcgmeCase;
  t.mock.reset();
  const after = await progress(t, { log: [done], pages: [{ ...page, asks: [], draft: { ...page.draft, ...answer } as AcgmeCase }] });
  assert.equal(after.bar("Spinal anesthesia"), 1);
  assert.equal(after.header, "1 recorded case");
  assert.equal(after.line("1 saved case doesn't count"), undefined);
});

test("S-343: a row saved to finish later without its ASA class adds 0 and is named; a carried-over older case still counts", () => {
  const later = asUnfinished(withoutAnswers(row(G(1), DAY, { anesthesia: ["Spinal"] } as Partial<AcgmeCase>), ["ASA class"]));
  assert.deepEqual(later.reconcile, ["Finish: ASA class"]);
  assert.equal(countsTowardProgress(later), false);
  assert.equal(count([later], "spinal"), 0);
  assert.equal(notCountedLine(notCountedYet([later])), OWES);
  const { reconcile: _, ...finished } = later;
  assert.equal(count([finished as AcgmeCase], "spinal"), 1);

  // A case carried over from the older log still counts, and pages that cannot be read take no case out.
  const carried = fromCaseRecord(older("o1", { techniques: ["spinal"], credits: [] }));
  assert.equal(countsTowardProgress(asGiven(carried)), true);
  assert.equal(count([carried], "spinal"), 1);
  // A page that asks for the age band takes no credit from it either.
  const infant = { ...carried, ageBand: "<3 months" } as AcgmeCase;
  const asks = { ...pageOf("p9", infant.caseId, true), draft: infant, asks: confirmAsks(["ageBand"]) } as GasCase;
  const read = <T,>(data: T) => ({ data, loaded: true, error: null });
  assert.equal(count(progressLog([infant], read([asks]), read({})), "p3m"), 1);
  const { page, saved } = typed();
  assert.equal(count(givenCases([saved], [page]), "spinal"), 0);
  assert.equal(count(unsureCases([saved]), "spinal"), 1);
});

const ID = "G-22222";
const asking = (): GasCase => ({
  ...pageOf("p1", ID, false),
  draft: row(ID, "2026-12-01", { anesthesia: ["Spinal"] } as Partial<AcgmeCase>),
  asks: confirmAsks(["asa", "ageBand"]),
});
const answered = row(ID, "2026-12-01", { anesthesia: ["Spinal"], asa: 3, ageBand: "≥65 years" } as Partial<AcgmeCase>);
const waits = (texts: string[]) => texts.some((x) => /count yet/.test(x));

for (const order of ["pages file first", "log file first"])
  test(`S-343: a case filed on ACGME counts though a restored older page still asks (${order})`, async (t) => {
    let left = -1;
    const p = await progress(t, {
      then: async (data) => {
        const S = { filing: data.filingStore, log: data.acgmeCaseStore, workspace: data.workspaceStore, trash: data.trashStore };
        const pagesFile = async () => {
          await receiveFilings(S, { kind: "workspace", cases: [asking()], filings: {} } as never, NOW);
          await addPages(data.caseRecords, [asking()], data.maybeSent);
        };
        const logFile = async () => {
          await receiveFilings(S, { kind: "acgme", cases: [answered], filings: { [ID]: filed() } } as never, NOW);
          await addRows(data.caseRecords, [answered], data.maybeSent);
        };
        for (const f of order === "pages file first" ? [pagesFile, logFile] : [logFile, pagesFile]) await f();
        const filing = data.filingStore.snapshot().data;
        assert.equal(filing[ID].status, "filed");
        left = toFinish(data.workspaceStore.snapshot().data, data.acgmeCaseStore.snapshot().data, filing).length;
      },
    });
    assert.equal(left, 0);
    assert.equal(p.bar("Spinal anesthesia"), 1);
    assert.equal(p.header, "1 recorded case");
    assert.equal(waits(p.texts), false, p.texts.join("\n"));
  });

test("S-343: a case sent to ACGME counts whatever its page or notes ask; one not sent waits, and To finish holds it", async (t) => {
  const changed = { ...filed(), status: "changed" } as FilingState;
  const noted = { ...answered, reconcile: ["Finish: ASA class"] } as AcgmeCase;
  const listed = { ...answered, asa: 2, reconcile: ["Imported from your case list: confirm ASA and the rest"] } as AcgmeCase;
  for (const [state, counts] of [
    [submitted, 1],
    [filed(), 1],
    [changed, 1],
    [heldBy, 0],
    [byWord, 0],
    [{ status: "ready" } as FilingState, 0],
  ] as const)
    for (const [log, pages] of [
      [answered, [asking()]],
      [noted, []],
      [listed, []],
    ] as [AcgmeCase, GasCase[]][]) {
      const logged = pages.map((c) => ({ ...c, loggedAt: NOW.toISOString() }));
      const filing = { [ID]: state };
      const p = await progress(t, { log: [log], pages: logged, filing });
      const what = `${state.status}, ${pages.length ? "page" : log.reconcile}`;
      assert.equal(p.bar("Spinal anesthesia"), counts, what);
      assert.equal(waits(p.texts), counts === 0, what);
      assert.equal(toFinish(logged, [log], filing).length, 1 - counts, what);
      t.mock.reset();
    }
});

test("S-343: with the filing record unread every saved count stays, and the printed summary counts as Progress does", async (t) => {
  const pages = { data: [asking()], loaded: true, error: null };
  const spinal = (filings: { loaded: boolean; error: string | null }) =>
    count(progressLog([answered], pages, { data: {}, ...filings }), "spinal");
  assert.equal(spinal({ loaded: true, error: null }), 0);
  assert.equal(spinal({ loaded: false, error: null }), 1);
  assert.equal(spinal({ loaded: true, error: "unread" }), 1);

  for (const [filing, n] of [[{ [ID]: filed() }, 1], [{}, 0]] as const) {
    const { data } = await progress(t, { log: [answered], pages: [asking()], filing });
    let html = "";
    const printed = { printAsync: async (o: { html: string }) => void (html = o.html) };
    await press(screen("features/ExportCases.tsx", data, { "expo-print": printed }).draw(), "Summary as PDF (print, share or save to Files)");
    assert.match(html, new RegExp(`<td>Spinal anesthesia</td><td>[^<]*</td><td class="n">${n}</td>`));
    t.mock.reset();
  }
});

test("S-343: the save message shows no count for a case that still owes an answer, and does once it owes none", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const { page, saved } = typed();
  await data.workspaceStore.update(() => [page]);
  const line = screen("features/log/useCountLine.ts", data, { "features/log/logView": logView }).module.useCountLine();
  assert.equal(line([], [saved]), null);
  // Read at the call: the same function sees the page as it is now.
  await data.workspaceStore.update((v) => v.map((c) => ({ ...c, asks: [] })));
  assert.equal(line([], [saved]), "In your Gas log: Spinal anesthesia 0 → 1 of 40");
});

test("S-240: a log kept only in 2.0 shows its cases in the header and in the intracerebral line", async (t) => {
  const demo = scene("demo", DAY) as Record<string, string>;
  const list = (k: string) => JSON.parse(demo[k]).data;
  const p = await progress(t, { log: list(SCENE_KEYS.cases), pages: list(SCENE_KEYS.workspace) });
  const counted = (list(SCENE_KEYS.cases) as AcgmeCase[]).filter(countsTowardProgress).length;
  assert.ok(counted > 100);
  assert.equal(p.header, `${counted} recorded cases`);
  const n = p.bar("Intracerebral procedures");
  assert.ok(n > 0);
  assert.match(p.line("Open intracerebral procedures:")!, new RegExp(`^Open intracerebral procedures: \\d+ / ${n}\\. Confirm`));
});

test("S-240: the intracerebral minimum is met only with 20 cases and more than half of them open", async (t) => {
  const res: Residency = { start: "2025-07-01", years: 3 };
  const status = (log: AcgmeCase[]) => paceRows(deriveRequirements([], log), res, DAY).find((r) => r.id === "brain")!.status;
  const endo = "Intracerebral, endovascular";
  const open = "Intracerebral, open vascular";
  assert.notEqual(status(brains(20, endo)), "met");
  assert.notEqual(status([...brains(10, open), ...brains(10, endo, 10)]), "met");
  assert.equal(status([...brains(11, open), ...brains(9, endo, 11)]), "met");
  assert.notEqual(status(brains(19, open)), "met");

  const log = [...brains(8, open), ...brains(12, endo, 8)];
  const p = await progress(t, { log, residency: res });
  assert.match(p.pace("Intracerebral procedures"), /^8 open of 20; a majority of 20 needs 3 more open · this year 20 · ACGME PR /);
  assert.match(p.line("Open intracerebral procedures:")!, /^Open intracerebral procedures: 8 \/ 20\. /);
  t.mock.reset();
  // With no residency start there is no pace, and the words still show.
  const bare = await progress(t, { log });
  assert.match(bare.pace("Intracerebral procedures"), /^8 open of 20; a majority of 20 needs 3 more open · this year 20/);
});

test("S-240: the intracerebral row names the older cases that do not say open or closed", async (t) => {
  const many = Array.from({ length: 20 }, (_, i) => older(`o${i}`));
  const p = await progress(t, { older: many });
  assert.match(p.pace("Intracerebral procedures"), /^0 open of 20, 20 unclassified; a majority of 20 needs up to 11 more open · this year /);
  assert.match(p.line("Open intracerebral procedures:")!, /^Open intracerebral procedures: 0 \/ 20, 20 unclassified\. /);
  t.mock.reset();
  const closed = await progress(t, { older: many.map((c) => ({ ...c, intracerebralOpen: false })) });
  assert.match(closed.pace("Intracerebral procedures"), /^0 open of 20; a majority of 20 needs 11 more open · /);
});

test("S-240: an older case with no open or closed value is unclassified, before and after it is carried over", async (t) => {
  const records = [older("o1"), older("o2", { intracerebralOpen: true }), older("o3", { intracerebralOpen: false })];
  const split = (cases: CaseRecord[], log: AcgmeCase[]) => intracerebralSplit(countedCases(cases, log));
  const p = await progress(t, { older: records });
  assert.equal(p.header, "3 recorded cases");
  assert.match(p.line("Open intracerebral procedures:")!, /^Open intracerebral procedures: 1 \/ 3, 1 unclassified\. /);
  assert.deepEqual(split(records, []), { total: 3, open: 1, unclassified: 1 });
  // The copy's category cannot tell "endovascular" from "not said", so a closed one asks again too.
  const copies = records.map((r) => fromCaseRecord(r));
  const after = split(records, copies);
  assert.deepEqual([after.total, after.open], [3, 1]);
  assert.ok(after.unclassified >= 1);
  assert.equal(after.total, count(copies, "brain", records));
  const { reconcile: _, ...confirmed } = copies[0];
  assert.equal(split([records[0]], [confirmed as AcgmeCase]).unclassified, 0);
});

const three: Residency = { start: "2027-07-01", years: 3 };
const four: Residency = { start: "2026-07-01", years: 4 };
test("S-245: pace runs from CA-1 in a four-year program, first-year cases count, and three years are unchanged", () => {
  // The program, the day, what is logged of 40; then the expected count, status, behind by, forecast and rate.
  for (const [r, today, logged, ...want] of [
    [three, "2027-07-01", 0, 0, "on pace", 0, null, 1.2],
    [four, "2027-07-01", 0, 0, "on pace", 0, null, 1.2],
    [four, "2027-07-01", 3, 0, "on pace", 0, null, 1.1],
    [three, "2029-01-01", 20, 20, "on pace", 0, 40, 1.2],
    [four, "2029-01-01", 20, 20, "on pace", 0, 40, 1.2],
    [four, "2029-01-01", 3, 20, "behind", 17, 6, 2.1],
    [four, "2027-01-01", 3, 0, "on pace", 0, null, 1.1],
  ] as const) {
    const [p] = paceRows([{ id: "spinal", ruleId: "spinal", title: "Spinal", minimum: 40, completed: logged }], r, today);
    assert.deepEqual(
      [p.completed, p.expected, p.status, p.behindBy, p.forecast, p.perMonth],
      [logged, ...want],
      `${r.years} years, ${today}, ${logged} logged`,
    );
  }
});

test("S-245: Progress says where pace starts for a four-year program, and nothing new for three years", async (t) => {
  const p = await progress(t, { residency: four, today: "2027-07-01" });
  assert.match(p.line("Residency ")!, /· 25% through · deficits first · Pace starts at CA-1$/);
  t.mock.reset();
  const q = await progress(t, { residency: three, today: "2027-07-01" });
  assert.match(q.line("Residency ")!, /· 0% through · deficits first$/);
});
