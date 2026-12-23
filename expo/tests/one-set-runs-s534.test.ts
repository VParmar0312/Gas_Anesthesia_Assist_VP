/**
 * S-534 to S-541: random runs on the case records and on the four old stores: log, edit from four screens, paste a plan,
 * delete, restore from Trash, restore a log file and a plans file on a new phone in both orders, sent and held cases, and
 * Gas closed after each storage step. What must be there is a plain list kept by this test (Plain), which never asks the
 * app's own rules. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { isSent, mayBeOffered, type FilingState } from "../content/acgme/filingStatus";
import { draftMark, fieldMarks, type Trashed } from "../content/acgme/trash";
import { confirmAsks, enrichFromPlan, givenCases, type GasCase } from "../content/caseWorkspace";
import { countsTowardProgress, progressLog } from "../content/cases";
import { changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { readBackupFile, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { toFinishCases } from "../features/log/logListsModel";
import { receiveFilings } from "../services/filingRestore";
import { deleteCase, deleteLogged, RESTORE_CHANGED, restoreLogged } from "../services/logTrash";
import { addPages, addRows, confirmLogged, editCaseFields, editPages, finishLogged, saveToLog } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, markerOf, NOW, oldPhone, page, row, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";

const A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const label = (i: number) => `G-2222${A[i % 32]}`;
const NOTE = "Imported from your ACGME list (case 1): confirm year in program, site, attending, age band and the rest of the form";
const PLAN = { fields: { category: "Cesarean section", vascularAccess: ["Arterial line"] }, plan: { setupIds: [] }, clean: "" } as never;
const seeded = (seed: number) => (n: number) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), (seed >>> 8) % n);
const edited = (p: GasCase, more: object): GasCase => ({ ...p, draft: { ...p.draft, ...more } as AcgmeCase });
const BOTH: ((d: Disk) => Promise<Launch>)[] = [
  (d) => launch(d),
  (d) => launch(d, NOW, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key))),
];
/** No cases yet, and one receipt: with nothing at all to move, a phone goes over to the case records. */
const empty = () => oldPhone({ pages: [], log: [], trash: [], filing: { "G-ZZZZZ": heldBy } });

/** What the resident would say of a case: where it is, and what was answered. `note`: a list's own check, still open. */
type Plain = { at: "log" | "trash" | "page"; page: boolean; asa?: number; band?: string; site: string; note: boolean; state?: FilingState };
type Book = Record<string, Plain>;
const copy = (b: Book): Book => JSON.parse(JSON.stringify(b));
/** In the log with every detail. A list's check alone holds a case back from ACGME, not from Progress. */
const done = (c: Plain) => c.at === "log" && !!c.asa && !!c.band && !!c.site;
const counted = (b: Book) => Object.keys(b).filter((id) => done(b[id])).sort();
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
const progress = (l: CaseLists) => progressLog(l.log, read(l.pages), read(l.filing)).filter(countsTowardProgress).map((c) => c.caseId).sort();
const sentOn = (l: CaseLists) => (id: string) => isSent(l.filing[id]);
const onAcgme = (l: CaseLists) => (id: string) => !mayBeOffered(l.filing[id]);

/**
 * The page and the entry of each logged case say the same, an open question aside, and the three lists name the same
 * cases. `between`: Gas closed on the old stores, which save a delete list by list, so its page can still read logged
 * while its entry is in Trash (ADR-007 §10).
 */
function together(l: CaseLists, at: string, between = false) {
  const facts = (c: AcgmeCase, p: GasCase) => {
    const { reconcile: _, legacyId: _older, ...d } = givenCases([c], [p])[0] as ProcedureCase;
    return JSON.stringify(Object.entries(d.asa ? d : { ...d, emergency: false }).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  for (const p of l.pages) {
    const r = p.loggedAt ? l.log.find((x) => x.caseId === p.draft.caseId) : undefined;
    if (r) assert.equal(facts(p.draft, p), facts(r, p), `${at}: ${r.caseId}`);
    else if (between && l.trash.some((t) => t.case.caseId === p.draft.caseId)) return;
    else if (p.loggedAt) assert.ok(isSent(l.filing[p.draft.caseId]), `${at}: ${p.draft.caseId} reads logged and is in no log`);
  }
  const labels = (rows: { kind: string; id: string }[]) => rows.map((f) => (f.kind === "log" ? f.id : l.pages.find((p) => p.id === f.id)!.draft.caseId)).sort();
  const log = toFinishCases(l.log, l.pages, l.filing).map((c) => c.caseId).sort();
  assert.deepEqual(labels(toFinish(l.pages, l.log, l.filing)), log, `${at}: Today and Log`);
  assert.deepEqual(labels(weeklyReview(l.log, l.pages, null, "2026-12-22", l.filing).toFinish), log, `${at}: Weekly review and Log`);
}
/** Every answer that an action took off a page is named once in what the action added to its history. */
function named(was: readonly GasCase[], now: readonly GasCase[], at: string) {
  for (const p of was) {
    const to = now.find((x) => x.id === p.id);
    if (!to) continue;
    const said = to.history.slice(p.history.length).map((h) => h.added).join(" | ");
    const [a, b] = [p, to].map((x) => x.draft as ProcedureCase);
    const open = (f: string) => !!p.asks?.some((q) => q.field === f);
    const gone: [string, boolean][] = [
      [`site ${a.site}`, !!a.site && a.site !== b.site],
      [`ASA ${a.asa}`, a.asa !== b.asa && !open("asa")],
      [`age band ${a.ageBand}`, a.ageBand !== b.ageBand && !open("ageBand")],
    ];
    for (const [words, replaced] of gone) assert.equal(said.split(words).length - 1, replaced ? 1 : 0, `${at}: ${words} in "${said}"`);
  }
}
const has = (l: CaseLists) => new Set([...l.log, ...l.pages.map((p) => p.draft), ...l.trash.map((t) => t.case)].map((c) => c.caseId));

type Act = { name: string; run: (a: Launch) => Promise<unknown>; then: (b: Book) => void; quiet?: boolean; deletes?: string };

function nextAct(l: CaseLists, book: Book, rnd: (n: number) => number, i: number): Act | undefined {
  const any = <T,>(xs: readonly T[]): T | undefined => xs[rnd(xs.length || 1)];
  const free = Array.from({ length: 6 }, (_, k) => label(k)).find((id) => !book[id]);
  const sent = sentOn(l);
  const logged = l.pages.filter((p) => book[p.draft.caseId]?.at === "log");
  const op = rnd(11);
  if (op <= 1 && free) {
    // A case logged from its page, with what is not known yet left open; or one of a list, beside its page.
    const [asks, site] = [(["asa", "ageBand"] as const).filter(() => !rnd(3)), rnd(4) ? "Main OR" : ""];
    const listed = op === 1;
    const open = listed ? (["asa", "ageBand"] as const) : asks;
    const p = { ...edited(page(`p-${i}-${free}`, free, false), { site }), ...(open.length ? { asks: confirmAsks([...open]) } : {}) };
    return {
      name: listed ? "a list's case" : "log",
      run: async (a) => {
        await a.pages.update((v) => [...v.filter((x) => x.id !== p.id), p]);
        await (listed
          ? addRows(a.cases, [row(free, "2026-12-01", { site, reconcile: [NOTE] })], sent)
          : saveToLog(a.cases, [p.id], NOW, "finish-later", undefined, sent));
      },
      then: (b) =>
        void (b[free] = {
          at: "log", page: true, site, note: listed,
          ...(open.some((f) => f === "asa") ? {} : { asa: 2 }), ...(open.some((f) => f === "ageBand") ? {} : { band: "12 to <65 years" }),
        }),
    };
  }
  if (op === 2 || op === 3 || op === 4) {
    const p = any(logged.filter((x) => !sent(x.draft.caseId)));
    if (!p) return;
    const id = p.draft.caseId;
    const [field, value, key] = ([["asa", String(1 + rnd(5)), "asa"], ["ageBand", rnd(2) ? "12 to <65 years" : "≥65 years", "band"], ["site", `OR ${i}`, "site"]] as [LogField, string, "asa" | "band" | "site"][])[rnd(3)];
    const answer = (c: GasCase) => (c.id === p.id ? changeLogAnswer(c, field, [value], NOW) : c);
    const how = [
      { name: "the log sheet", run: (a: Launch) => editCaseFields(a.cases, p.id, answer, (b, c) => savedFields(field, b, c), sent) },
      { name: "Wrap up", run: (a: Launch) => editPages(a.cases, (v) => v.map(answer), sent) },
      { name: "the case page", run: (a: Launch) => a.pages.update((v) => v.map(answer)) },
    ][rnd(3)];
    return { name: `${how.name}: ${field} ${value}`, run: how.run, then: (b) => void Object.assign(b[id], { [key]: field === "asa" ? Number(value) : value }) };
  }
  if (op === 5) {
    // The Log tab's sheet, saved with every detail answered.
    const r = any(l.log.filter((x) => !sent(x.caseId)));
    if (!r) return;
    const to = { asa: 1 + rnd(5), ageBand: "≥65 years", site: `West ${i}` };
    return {
      name: "the Log tab's sheet",
      run: (a) => confirmLogged(a.cases, a.lists().log.find((x) => x.caseId === r.caseId)!, { ...r, ...to, reconcile: undefined } as AcgmeCase),
      then: (b) => void Object.assign(b[r.caseId], { asa: to.asa, band: to.ageBand, site: to.site, note: false }),
    };
  }
  if (op === 6) {
    const p = any(l.pages);
    if (!p) return;
    // As the two screens that take a plan save it. A case not in the log is only in Trash or on its page here.
    if (book[p.draft.caseId].at !== "log") return;
    return {
      name: "a pasted plan",
      run: (a) => a.pages.update((v) => v.map((c) => (c.id === p.id ? enrichFromPlan(c, PLAN, "plan", NOW, () => undefined, (s) => s, onAcgme(l)).case : c))),
      then: () => {},
    };
  }
  if (op === 7 || op === 8) {
    const r = any(l.log);
    if (!r) return;
    const [id, p] = [r.caseId, l.pages.find((x) => x.draft.caseId === r.caseId)];
    if (op === 8 && p)
      return {
        name: "Delete this case", deletes: id,
        run: (a) => deleteCase(a.cases, p.id, NOW, sent),
        then: (b) => void Object.assign(b[id], { page: false, at: sent(id) ? "log" : "trash" }),
      };
    return {
      name: "delete the entry", quiet: true, deletes: id,
      run: (a) => deleteLogged(a.cases, a.lists().log.find((x) => x.caseId === id)!, NOW, sent),
      then: (b) => void (b[id].at = "trash"),
    };
  }
  if (op === 9) {
    const t = any(l.trash);
    if (!t || book[t.case.caseId].at !== "trash") return;
    return {
      name: "Restore from Trash", quiet: true,
      run: (a) => restoreLogged(a.cases, a.lists().trash.find((x) => x.case.caseId === t.case.caseId)!, NOW, sent),
      then: (b) => void (b[t.case.caseId].at = "log"),
    };
  }
  // Only a finished case goes to ACGME; any case can be held or marked on ACGME by the resident.
  const id = any(Object.keys(book).filter((x) => book[x].at === "log" && !isSent(book[x].state)));
  if (!id) return;
  const state = any([heldBy, byWord, ...(done(book[id]) && !book[id].note ? [submitted, filed()] : [])])!;
  return { name: `filing: ${state.status}`, run: (a) => a.filing.update((v) => ({ ...v, [id]: state })), then: (b) => void (b[id].state = state) };
}

/** A phone of the version before S-356: an entry in Trash, whose page says another class and band (S-540). */
async function start(rnd: (n: number) => number) {
  const p = page("p-old", label(0), false);
  const entry = row(label(0), "2026-12-01", { asa: 1, ageBand: "≥65 years" });
  const was: GasCase = { ...p, history: [...p.history, { at: NOW.toISOString(), input: "manual", added: "deleted from the case log" }] };
  const bin: Trashed = { case: entry, deletedAt: NOW.toISOString(), pageId: p.id, pageMark: draftMark(p.draft), pageFields: fieldMarks(p.draft), loggedAt: NOW.toISOString() };
  const book: Book = rnd(3) ? { [label(0)]: { at: "trash", page: true, asa: 1, band: "≥65 years", site: "Main OR", note: false } } : {};
  return { book, disk: Object.keys(book).length ? await oldPhone({ pages: [was], log: [], trash: [bin], filing: {} }) : await empty() };
}

/** The log file and the plans file that Preferences & data writes, read back and put on a phone as it does. */
function fromFiles(from: CaseLists, first: "log" | "plans", pages: GasCase[]) {
  const log = withReceipts(acgmeCasesJson(from.log, NOW, givenCases(from.log, from.pages)), from.filing);
  const files = [log, withReceipts(workspaceJson(pages, [], [], NOW), from.filing)].map((text) => readBackupFile(text).parts[0]);
  if (first === "plans") files.reverse();
  return (a: Launch) =>
    files.map((b) => async () => {
      await receiveFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, b, NOW);
      await (b.kind === "acgme" ? addRows(a.cases, b.cases, sentOn(a.lists())) : addPages(a.cases, b.cases, sentOn(a.lists())));
    });
}
/** The entries by label, without what they still owe: a file writes that on each entry, a phone keeps it on the page. */
const entries = (rows: readonly AcgmeCase[]) =>
  [...rows].sort((x, y) => (x.caseId < y.caseId ? -1 : 1)).map(({ reconcile: _, ...r }) => r);

test("S-534 to S-541: after any run of actions the page and entry are the same, no case is lost, no sent entry changes, what is replaced is named once, and the counts are a plain list's", async () => {
  const seen: Record<string, number> = {};
  for (const [back, open] of BOTH.entries())
    for (let game = 0; game < 30; game++) {
      const rnd = seeded(534 + game);
      let { book, disk } = await start(rnd);
      let a = await open(disk);
      for (let i = 0; i < 24; i++) {
        const was = a.lists();
        const act = nextAct(was, book, rnd, i);
        const at = `back end ${back}, game ${game}, step ${i}: ${act?.name}`;
        if (act) {
          const before = a.disk.clone();
          const next = copy(book);
          act.then(next);
          let refused = false;
          await act.run(a).catch((e: Error) => {
            assert.equal(e.message, RESTORE_CHANGED, at);
            refused = true;
          });
          const l = a.lists();
          const sentRow = (x: CaseLists, id: string) => JSON.stringify(x.log.find((r) => r.caseId === id) ?? x.trash.find((t) => t.case.caseId === id)?.case);
          const held = (x: CaseLists, whole: boolean) => {
            for (const id of has(was)) assert.ok(has(x).has(id), `${at}: ${id} is lost`);
            for (const id of Object.keys(was.filing)) if (isSent(was.filing[id])) assert.equal(sentRow(x, id), sentRow(was, id), `${at}: the sent entry ${id}, ${whole}`);
          };
          held(l, true);
          together(l, at);
          if (act.quiet) named(was.pages, l.pages, at);
          if (act.name === "a pasted plan")
            for (const r of was.log) if (onAcgme(was)(r.caseId)) assert.equal(JSON.stringify(l.log.find((x) => x.caseId === r.caseId)), JSON.stringify(r), at);
          if (!refused) {
            // Closed after each storage step: each case is as it was or as the action leaves it, and nothing is lost.
            if (i % 4 === 3)
              for (let k = 0, dead = true; dead; k++) {
                const b = await open(before.clone());
                b.raw.killAt = b.raw.steps + k;
                await act.run(b).catch(() => {});
                dead = b.raw.dead;
                const c = await open(b.disk);
                await finishLogged(c.cases, NOW);
                const got = c.lists();
                held(got, false);
                together(got, `${at}, closed after ${k} steps`, back === 1);
                const now = new Set(progress(got));
                for (const id of Object.keys(next))
                  assert.ok([book, next].some((x) => (x[id] ? done(x[id]) : false) === now.has(id)), `${at}, closed after ${k} steps: ${id} counts ${now.has(id)}`);
                seen.closed = (seen.closed ?? 0) + 1;
              }
            book = next;
          }
          assert.deepEqual(progress(l), counted(book), at);
          const kind = act.name.split(":")[0];
          seen[refused ? "refused" : kind] = (seen[refused ? "refused" : kind] ?? 0) + 1;
        }
        if (i % 8 !== 7) continue;
        // A new phone, from both files. Some pages of the plans file are from before the case was logged, with another site.
        const from = a.lists();
        const pages = from.pages.map((p) => {
          const c = book[p.draft.caseId];
          // A site that the entry lacks comes from the page.
          if (rnd(3) || c.at !== "log" || !c.site) return p;
          const { loggedAt: _, ...own } = p;
          return edited(own as GasCase, { site: "Planned" });
        });
        const first = rnd(2) ? "log" : "plans";
        const files = fromFiles(from, first, pages);
        const there = copy(book);
        for (const id of Object.keys(there)) {
          const c = there[id];
          if (c.at === "trash") {
            // A backup has no Trash: only the page is left.
            if (!c.page) delete there[id];
            else c.at = "page";
          }
          if (there[id] && !isSent(c.state) && c.state?.status !== "byWord") c.state = heldBy;
        }
        const placed = `${at}; new phone, ${first} first`;
        const b = await open(await empty());
        const steps = files(b);
        await steps[0]();
        together(b.lists(), placed);
        assert.deepEqual(progress(b.lists()), first === "plans" ? [] : counted(there), `${placed}: after one file`);
        if (first === "plans") assert.deepEqual(toFinish(b.lists().pages, b.lists().log, b.lists().filing), [], placed);
        await steps[1]();
        const l = b.lists();
        together(l, placed);
        named(pages, l.pages, placed);
        assert.deepEqual(entries(l.log), entries(from.log), `${placed}: the entries are the file's`);
        assert.deepEqual(progress(l), counted(there), placed);
        for (const p of l.pages) assert.equal(!!p.loggedAt, there[p.draft.caseId].at === "log" || isSent(l.filing[p.draft.caseId]), `${placed}: ${p.draft.caseId}`);
        // Closed on the way, then both files again.
        for (let k = rnd(3); ; k += 3) {
          const c = await open(await empty());
          c.raw.killAt = c.raw.steps + k;
          for (const step of files(c)) await step().catch(() => {});
          const d = await open(c.disk);
          await finishLogged(d.cases, NOW);
          together(d.lists(), `${placed}, closed after ${k} steps`);
          for (const step of files(d)) await step();
          together(d.lists(), `${placed}, closed after ${k} steps, again`);
          assert.deepEqual(entries(d.lists().log), entries(from.log), `${placed}, closed after ${k} steps, again`);
          assert.deepEqual(progress(d.lists()), counted(there), `${placed}, closed after ${k} steps, again`);
          if (!c.raw.dead) break;
        }
        seen["new phone"] = (seen["new phone"] ?? 0) + 1;
        // The run goes on there. A case that is on its page only is set aside, as its label is taken.
        [a, book] = [b, there];
        assert.equal(!!markerOf(a.disk), back === 0, placed);
      }
    }
  for (const name of ["log", "a list's case", "the log sheet", "Wrap up", "the case page", "the Log tab's sheet", "a pasted plan", "delete the entry", "Delete this case", "Restore from Trash", "filing", "new phone", "closed"])
    assert.ok(seen[name] > 20, `${name}: ${seen[name]}`);
});
