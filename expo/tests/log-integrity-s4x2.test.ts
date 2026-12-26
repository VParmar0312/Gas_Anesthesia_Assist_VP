/**
 * S-175, S-177, S-183 (unit s4-x2): three log-integrity fixes. Synthetic cases only.
 * - S-175: deleting a logged case clears its case page's logged state (Restore puts it back); a sent case keeps it.
 * - S-177: a case whose label is not a Gas label gets a new one from its log sheet and can then be logged.
 * - S-183: /log?wrap=1 opens the wrap-up every time it arrives on a mounted Log tab.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { deleteLogged, RESTORE_CHANGED, restoreLogged } from "../services/logTrash";
import { editCaseFields, saveToLog } from "../services/workspaceLog";
import { daysLeft, isTrash, type Trashed } from "../content/acgme/trash";
import { fixYears } from "../content/acgme/graduation";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { caseProblems, type AcgmeCase, type ProcedureCase } from "../content/acgme/caseModel";
import { deriveStatus, isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { currentCase, logGroups, toLogThroughToday } from "../content/caseNow";
import { shiftReminder } from "../content/shiftReminder";
import { batchKeep, batchSplit } from "../features/log/logBatch";
import { wrapUpOpen } from "../features/log/wrapUpModel";
import { wrapUpKeep } from "../features/log/wrapUpWrite";
import {
  confirmSummary,
  labelFault,
  logTitle,
  owedLine,
  relabel,
  RESTORED_MESSAGE,
  RESTORE_FROM_TRASH,
  removedFromLog,
  removedLine,
} from "../content/logFlow";
import { caseSubtitle, statusWord } from "../features/case/caseStatus";
import { fileText } from "./helpers/source";

const now = new Date("2026-12-13T12:00:00Z");
const later = new Date("2026-12-13T13:00:00Z");
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-12",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const gas = (id: string, patch: Partial<ProcedureCase> = {}): GasCase =>
  newCase(id, { ...complete, ...patch } as AcgmeCase, "manual", "x", now);

function memory() {
  const contents = new Map<string, string>();
  return {
    async getItem(k: string) {
      return contents.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      contents.set(k, v);
    },
  };
}

/** A workspace with `cases`, each logged into the case log through the app's own saveToLog. */
async function stores(cases: GasCase[], log = true) {
  const kv = memory();
  const workspace = new Store<GasCase[]>(kv, "work", cases, isGasCases);
  const acgme = new Store<AcgmeCase[]>(kv, "log", [], isAcgmeCases);
  const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
  await Promise.all([workspace.load(), acgme.load(), trash.load()]);
  const over = casesOver({ pages: workspace, log: acgme, trash });
  if (log)
    await saveToLog(over, cases.map((c) => c.id), now, "finish-later");
  return { workspace, acgme, trash, cases: over };
}
const one = (s: Store<GasCase[]>, id: string) => s.snapshot().data.find((c) => c.id === id)!;

test("S-175: deleting a logged case leaves its case page offering logging again; Restore brings both back", async () => {
  const s = await stores([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })]);
  const loggedAt = one(s.workspace, "case-1").loggedAt;
  assert.ok(loggedAt, "logged first");
  assert.equal(confirmSummary(one(s.workspace, "case-1")).action, "Done", "the log sheet of a logged case");

  const row = s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9")!;
  const entry = await deleteLogged(s.cases, row, later);
  assert.ok(entry);
  assert.equal(entry.loggedAt, loggedAt, "the trash entry keeps when it was logged");
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["G-8M4R2"]);

  // The case page reads the workspace case: no longer logged, so FinishCase draws no "In your case log" line and its
  // log sheet offers logging ("Log case", never "Done"). S-209: only its own page logs it again; it is not put back in
  // the lists of cases to log (Today's and OR's batch, the wrap-up, the shift reminder).
  const page = one(s.workspace, "case-1");
  assert.equal(page.loggedAt, undefined);
  assert.equal(page.status, deriveStatus(page));
  assert.ok(!["done", "ready", "filed"].includes(page.status));
  assert.equal(confirmSummary(page).action, "Log case");
  assert.ok(!toLogThroughToday(s.workspace.snapshot().data, "2026-12-13").some((c) => c.id === "case-1"));
  assert.match(page.history.at(-1)!.added, /deleted from the case log/);
  assert.ok(one(s.workspace, "case-2").loggedAt, "another case keeps its logged state");

  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId).sort(), ["G-7K3Q9", "G-8M4R2"]);
  assert.deepEqual(s.trash.snapshot().data, []);
  const back = one(s.workspace, "case-1");
  assert.equal(back.loggedAt, loggedAt, "logged again at its old time");
  assert.equal(back.status, deriveStatus(back));
  assert.equal(confirmSummary(back).action, "Done");
});

test("S-175: logging the case again after a delete never adds a second copy; a later Restore keeps the new time", async () => {
  const s = await stores([gas("case-1")]);
  const row = s.acgme.snapshot().data[0];
  await deleteLogged(s.cases, row, later);
  // The page offers logging again: logging it puts it back without a second copy, as the Quick Log never duplicates.
  const relog = new Date("2026-12-13T14:00:00Z");
  // As a build that left the Trash entry in place (before S-210).
  await saveToLog(casesOver({ pages: s.workspace, log: s.acgme }), ["case-1"], relog, "ready");
  assert.equal(s.acgme.snapshot().data.length, 1);
  assert.equal(one(s.workspace, "case-1").loggedAt, relog.toISOString());
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.equal(s.acgme.snapshot().data.length, 1, "the identical copy is not added twice");
  assert.equal(one(s.workspace, "case-1").loggedAt, relog.toISOString(), "the later logging time stays");
});

test("S-175 (D-13, ADR-001): a sent or filed case keeps its logged state and its filing record", async () => {
  const s = await stores([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })]);
  // case-2 was filed after read-back; case-1 is submitted on ACGME (the filing record CaseList passes as `sent`).
  await s.workspace.update((all) =>
    all.map((c) => (c.id === "case-2" ? { ...c, filedAt: later.toISOString(), status: "filed" } : c)),
  );
  const filing = new Store<Record<string, { status: string }>>(
    memory(),
    "filing",
    { "G-7K3Q9": { status: "submitted" } },
    (v): v is Record<string, { status: string }> => !!v && typeof v === "object",
  );
  await filing.load();
  const before = JSON.stringify(filing.snapshot().data);
  const sent = (id: string) => ["filed", "submitted", "changed"].includes(filing.snapshot().data[id]?.status ?? "");
  const [first, second] = s.acgme.snapshot().data;
  const workBefore = s.workspace.snapshot().data;
  const e1 = await deleteLogged(s.cases, first, later, sent);
  const e2 = await deleteLogged(s.cases, second, later, sent);
  assert.equal(e1?.loggedAt, undefined);
  assert.equal(e2?.loggedAt, undefined);
  assert.deepEqual(s.workspace.snapshot().data, workBefore, "no case page changed");
  assert.equal(JSON.stringify(filing.snapshot().data), before, "the filing record is untouched");
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.deepEqual(s.workspace.snapshot().data, workBefore);
});

test("S-175: without a workspace the old calls behave as before (D-14 trash, tests/trash.test.ts)", async () => {
  const s = await stores([gas("case-1")]);
  const entry = await deleteLogged(casesOver({ log: s.acgme, trash: s.trash }), s.acgme.snapshot().data[0], later);
  assert.equal(entry?.loggedAt, undefined);
  assert.ok(one(s.workspace, "case-1").loggedAt, "untouched");
  assert.ok(isTrash(s.trash.snapshot().data));
  assert.ok(isTrash([{ case: complete, deletedAt: now.toISOString(), loggedAt: now.toISOString() }]));
  assert.ok(!isTrash([{ case: complete, deletedAt: now.toISOString(), loggedAt: 5 }]));
});

test("S-175: the Log tab passes the workspace and the sent filter to delete and restore", () => {
  const list = fileText("features/CaseList.tsx").replace(/\s+/g, " ");
  assert.match(list, /deleteLogged\( caseRecords, selected, new Date\(\), \(id\) => !filing\.loaded \|\| !!filing\.error \|\| isSent\(filing\.data\[id\]\), \)/);
  assert.match(list, /restoreLogged\(caseRecords, item, new Date\(\), maybeSent\)/);
  // FinishCase's "In your case log" lines key on the workspace case's loggedAt, which the delete clears.
  assert.match(fileText("features/case/FinishCase.tsx").replace(/\s+/g, " "), /\{c\.loggedAt \? \(/);
});

test("S-177: a case whose label is not a Gas label gets a new one, and can then be logged as ready", async () => {
  const bad = gas("case-1", { caseId: "12345" });
  assert.ok(labelFault(bad));
  assert.ok(!labelFault(gas("case-2")));
  assert.equal(confirmSummary(bad).action, "Log it · finish later", "before: the only way on");
  const taken = ["G-22222", "G-7K3Q9"];
  const fixed = relabel(bad, taken, later, () => 0); // a fixed source gives G-22222, taken, so another is drawn
  assert.match(fixed.draft.caseId, /^G-[2-9A-HJ-NP-Z]{5}$/);
  assert.ok(!taken.includes(fixed.draft.caseId));
  assert.deepEqual(caseProblems(fixed.draft), []);
  assert.ok(!labelFault(fixed));
  assert.ok(!JSON.stringify(fixed.history).includes("12345"), "the old label is never copied into history (D-07)");
  assert.equal(confirmSummary(fixed).action, "Log case");

  // Through the stores, as the sheet does it: the label first (editCaseFields), then Log case ("ready").
  const s = await stores([bad], false);
  await editCaseFields(s.cases, "case-1", (x) => relabel(x, taken, later), ["caseId"]);
  const id = one(s.workspace, "case-1").draft.caseId;
  await saveToLog(s.cases, ["case-1"], later, "ready");
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), [id]);
  assert.equal(deriveStatus(one(s.workspace, "case-1")), "ready", "logged, owing nothing");
});

test("S-177: a logged case with a bad label is relabelled in the case log too", async () => {
  const s = await stores([gas("case-1", { caseId: "12345" })]);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["12345"]);
  await editCaseFields(s.cases, "case-1", (x) => relabel(x, ["12345"], later), ["caseId"]);
  const id = one(s.workspace, "case-1").draft.caseId;
  assert.notEqual(id, "12345");
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), [id]);
});

test("S-177: the log sheet offers Make a new Gas label for a bad label, never for a sent or filed case", () => {
  const flow = fileText("features/LogFlow.tsx").replace(/\s+/g, " ");
  assert.match(flow, /const newLabel = labelFault\(c\) && !sent && !c\.filedAt && known && !isHeld\(\{ status: filingStatus \}\) \? \(\) => void save\(\(x\) => \{/);
  assert.match(flow, /return relabel\(x, taken, new Date\(\)\); \}, \["caseId"\]\)/);
  assert.match(flow, /trashStore\.snapshot\(\)\.data\.map\(\(t\) => t\.case\.caseId\)/);
  // Fix pass (hierarchy): the fix is the Case ID row's own action, first in the entry's list, with the fault under the
  // label; no free-standing button below the card, and the card's top lines no longer repeat the label fault.
  assert.match(
    flow,
    /lead=\{\{ label: "Case ID", value: caseId, fault: summary\.faults\.find\(isLabelFault\), action: newLabel \? \{ title: "Make a new Gas label", hint: "[^"]+", onPress: newLabel, \} : checkList && labelFault\(c\) \? \{ title: "Check ACGME list", hint: "[^"]+", onPress: checkList, \} : undefined, \}\}/,
  );
  assert.match(flow, /faults=\{summary\.faults\.filter\(\(f\) => !isLabelFault\(f\)\)\}/);
  assert.doesNotMatch(flow, /<Button title="Make a new Gas label"/, "no bordered button below the card");
  const card = fileText("components/flow/LogConfirmCard.tsx").replace(/\s+/g, " ");
  assert.match(card, /const rows = lead \? \[lead, \.\.\.fieldRows\] : fieldRows;/, "the lead row is the list's first");
  assert.match(card, /\{row\.fault \? warn\(row\.fault\) : null\}/, "the fault under the value, the card's caution line");
  assert.match(card, /<Button plain title=\{row\.action\.title\} hint=\{row\.action\.hint\} onPress=\{row\.action\.onPress\} \/>/);
  assert.match(card, /accessible=\{!field && !row\.action\}/, "a row with its own button is not one element");
  // Fix pass (copy): the title says there is something to fix while the fault shows.
  assert.match(flow, /logTitle\(step, !!c\.loggedAt, sent \? 0 : summary\.faults\.length\)/);
});

test("S-177 fix pass (copy): the sheet's title and the case page's line for a bad label", () => {
  const confirm = { stage: "confirm" as const, shown: [], index: 0, total: 0, mode: "none" as const };
  assert.equal(logTitle(confirm, false), "Ready to log");
  assert.equal(logTitle(confirm, false, 1), "One thing to fix");
  assert.equal(logTitle(confirm, true, 2), "2 things to fix");
  assert.equal(logTitle(confirm, true), "Your log entry");
  const bad = gas("case-1", { caseId: "OLD-7" });
  assert.equal(owedLine(bad), "Before you log it: make a new Gas label (G- and five characters).");
  assert.doesNotMatch(owedLine(bad), /case id must|gas label \(g-/, "the fault is never lowercased");
  const both = gas("case-2", { caseId: "OLD-7", site: "" });
  assert.equal(
    owedLine(both),
    "When you log it, Gas will ask for: site. Before you log it: make a new Gas label (G- and five characters).",
  );
  assert.equal(owedLine(gas("case-3", { site: "" })), "When you log it, Gas will ask for: site.", "as before");
  assert.equal(owedLine(gas("case-4")), "");
  const logged = { ...bad, loggedAt: now.toISOString() };
  assert.equal(owedLine(logged), "In your case log. Before it can be filed: make a new Gas label (G- and five characters).");
  assert.equal(
    owedLine({ ...gas("case-5", { site: "" }), loggedAt: now.toISOString() }),
    "In your case log; site still owed before it can be filed.",
    "as before",
  );
  const finish = fileText("features/case/FinishCase.tsx").replace(/\s+/g, " ");
  assert.match(finish, /const needs = owedLine\(c\);/);
  assert.doesNotMatch(finish, /\.toLowerCase\(\)/, "the page lowercases nothing itself");
  assert.doesNotMatch(finish, /Gas will ask for: \{needs\}/);
});

test("S-175 fix pass (states): a deleted case's page says it was removed and where it is, never 'Planned'", async () => {
  const s = await stores([gas("case-1")]);
  assert.ok(!removedFromLog(one(s.workspace, "case-1")));
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  const page = one(s.workspace, "case-1");
  assert.ok(removedFromLog(page));
  assert.equal(statusWord(page, undefined, "2026-12-13"), "Removed from log");
  assert.doesNotMatch(caseSubtitle(page), /Planned|Prepared/);
  assert.equal(
    removedLine(true),
    "Removed from your case log. Restore it to keep the original entry, or log it again as new.",
  );
  assert.equal(removedLine(false), "Removed from your case log. Log it again to count it.");
  // Restore, or logging it again, ends it.
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.ok(!removedFromLog(one(s.workspace, "case-1")));
  assert.notEqual(statusWord(one(s.workspace, "case-1"), undefined, "2026-12-13"), "Removed from log");
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  await saveToLog(s.cases, ["case-1"], later, "ready");
  assert.ok(!removedFromLog(one(s.workspace, "case-1")));
  // A case never logged keeps its old word.
  assert.equal(statusWord(gas("case-9"), undefined, "2026-12-13"), "Planned");
  // The page draws the line under its heading, naming Trash only while the entry is there.
  const finish = fileText("features/case/FinishCase.tsx").replace(/\s+/g, " ");
  assert.match(
    finish,
    /const entry = removed \? trash\.find\(\(t\) => t\.case\.caseId === c\.draft\.caseId && daysLeft\(t, new Date\(\)\) > 0\) : undefined; const inTrash = !!entry;/,
  );
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
  assert.match(finish, /\{removed \? \( <Txt muted role="body"> \{removedLine\(inTrash\)\} <\/Txt> \) : null\}/);
  const fn = finish.slice(finish.indexOf("export function FinishCase("));
  assert.ok(fn.indexOf("useStore(trashStore)") > 0, "read in FinishCase");
  assert.ok(fn.indexOf("useStore(trashStore)") < fn.indexOf("return ("), "the hook is read before the one return");
});

// S-183: the WrapUp state as the component holds it: `openFor` and the route's wrap param, with the pinned line
// `const open = openFor.wrap === wrap ? openFor.open : !!wrap`; when the source has them, the render-time line that makes
// the state follow the param, and the effect that takes the param away once it has arrived.
const wrapSrc = fileText("features/log/WrapUp.tsx").replace(/\s+/g, " ");
// The hook file is new with S-183; on the old code it is absent, and both pins read false.
const hookSrc = (() => {
  try {
    return fileText("features/log/useWrapOpen.ts").replace(/\s+/g, " ");
  } catch {
    return "";
  }
})();
const follows = /if \(openFor\.wrap !== wrap\) setOpenFor\(\{ open: !!wrap \|\| openFor\.open, wrap \}\);/.test(hookSrc);
// The screen's own navigation, so the param of this route is the one taken away (router.setParams missed it on web).
const consumes =
  /const navigation = useNavigation\(\);/.test(hookSrc) &&
  /useEffect\(\(\) => \{ if \(wrap\) navigation\.setParams\(\{ wrap: undefined \} as never\); \}, \[wrap, navigation\]\);/.test(hookSrc);

function wrapModel(paramCleared = consumes) {
  let wrap: string | undefined;
  let openFor: { open: boolean; wrap: string | undefined } = { open: false, wrap: undefined };
  const open = () => (openFor.wrap === wrap ? openFor.open : !!wrap);
  const render = () => {
    if (follows && openFor.wrap !== wrap) openFor = { open: !!wrap || openFor.open, wrap };
  };
  return {
    open,
    /** router.push("/log?wrap=1") on the mounted tab: the param takes the value (unchanged if it is still there). */
    arrive(v: string) {
      wrap = v;
      render();
      const seen = open();
      if (paramCleared && wrap) {
        wrap = undefined; // navigation.setParams({ wrap: undefined }) after the render
        render();
      }
      return seen && open();
    },
    close() {
      openFor = { open: false, wrap };
      render();
    },
  };
}

test("S-183: /log?wrap=1 twice on a mounted Log tab opens the wrap-up both times", () => {
  assert.match(wrapSrc, /const open = openFor\.wrap === wrap \? openFor\.open : !!wrap/, "the pinned line stays");
  assert.ok(follows, "the state follows the param during render");
  assert.ok(consumes, "the wrap param is taken away once it has arrived");
  const m = wrapModel();
  assert.equal(m.arrive("1"), true, "first arrival opens, and stays open once the param is gone");
  m.close();
  assert.equal(m.open(), false, "closing closes");
  assert.equal(m.arrive("1"), true, "second arrival with the same value opens again");
  m.close();
  assert.equal(m.arrive("7"), true, "a new nonce still opens (S-185)");
  m.close();
  assert.equal(m.open(), false);
  // Should the param never be taken away, the sheet still opens and still closes.
  const kept = wrapModel(false);
  assert.equal(kept.arrive("1"), true);
  kept.close();
  assert.equal(kept.open(), false);
  // WrapUp reads its state from the hook, first, above the early return, so hooks keep their order.
  assert.match(wrapSrc, /const \{ wrap, openFor, setOpenFor \} = useWrapOpen\(\);/);
  assert.ok(wrapSrc.indexOf("useWrapOpen();") < wrapSrc.indexOf("return null;"));
  assert.match(hookSrc, /const \{ wrap \} = useLocalSearchParams<\{ wrap\?: string \}>\(\);/);
});

test("S-175 fix 2 (states): a deleted case's page restores its Trash entry with the Log tab's own restore", async () => {
  const s = await stores([gas("case-1")]);
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  // What the page finds: the Trash entry for its own label, inside its 30 days; restoring it puts both back.
  const page = one(s.workspace, "case-1");
  const entry = s.trash
    .snapshot()
    .data.find((t) => t.case.caseId === page.draft.caseId && daysLeft(t, later) > 0);
  assert.ok(entry && removedFromLog(page));
  await restoreLogged(s.cases, entry, later);
  assert.deepEqual(s.acgme.snapshot().data.map((c) => c.caseId), [page.draft.caseId]);
  assert.equal(s.trash.snapshot().data.length, 0);
  assert.ok(one(s.workspace, "case-1").loggedAt && !removedFromLog(one(s.workspace, "case-1")));
  // An entry past its 30 days is not offered.
  assert.equal(daysLeft({ ...entry, deletedAt: "2026-10-01T12:00:00.000Z" }, later), 0);
  assert.equal(RESTORE_FROM_TRASH, "Restore from Trash");
  const finish = fileText("features/case/FinishCase.tsx").replace(/\s+/g, " ");
  const fn = finish.slice(finish.indexOf("export function FinishCase("));
  // The same call, with the same stores, as the Log tab's Trash (features/CaseList.tsx `restore`).
  const call = "restoreLogged(caseRecords, entry, new Date(), maybeSent)";
  assert.ok(fn.includes(call), "the page runs the Log tab's restore");
  assert.match(
    fileText("features/CaseList.tsx").replace(/\s+/g, " "),
    /restoreLogged\(caseRecords, item, new Date\(\), maybeSent\)/,
  );
  assert.match(fn, /title: RESTORE_FROM_TRASH,/);
  assert.match(fn, /if \(restoring\) return; setRestoring\(true\);/, "a second tap while it runs does nothing");
  // A plain row in the page's action list (above the folds, Add to this case first among them), never a filled
  // button: the footer's "Case done · log it" stays the one primary.
  assert.match(fn, /actions=\{sent \|\| \(c\.loggedAt && !missing\.length\) \? \[edit\] : restore \? \[restore\] : \[\]\}/);
  assert.doesNotMatch(fn, /<Button title=\{RESTORE_FROM_TRASH\}/);
  // Critic (native feel): it acts in place, so no chevron (a chevron promises a new screen), and it looks inert while
  // the restore runs; ActionList passes both through to Row.
  assert.match(fn, /title: RESTORE_FROM_TRASH,[^}]*?chevron: false,\s*disabled: restoring,\s*hint: "/);
  const list = fileText("features/case/Details.tsx").replace(/\s+/g, " ");
  assert.match(list, /a\.chevron === false \? \(.*?chevron=\{false\} disabled=\{a\.disabled\} hint=\{a\.hint\}/);
  assert.equal(RESTORED_MESSAGE, "Restored to your case log.");
});

// S-208 to S-210 (session 4 stranger review of the S-175 delete and Restore). Synthetic cases only.
const snap = (s: { workspace: Store<GasCase[]>; acgme: Store<AcgmeCase[]>; trash: Store<Trashed[]> }) =>
  JSON.stringify([s.workspace.snapshot().data, s.acgme.snapshot().data, s.trash.snapshot().data]);

test("S-208: Restore refuses a case edited on its page after the delete, and changes nothing", async () => {
  const s = await stores([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })]);
  const row = s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9")!;
  await deleteLogged(s.cases, row, later);
  await editCaseFields(s.cases, "case-1", (c) => ({ ...c, draft: { ...c.draft, asa: 3 } as AcgmeCase }), ["asa"]);
  const before = snap(s);
  assert.equal(RESTORE_CHANGED, "This case changed after it was deleted. Log it again from its page instead.");
  await assert.rejects(
    restoreLogged(s.cases, s.trash.snapshot().data[0], later),
    (e: Error) => e.message === RESTORE_CHANGED,
  );
  assert.equal(snap(s), before, "log row, Trash entry and page unchanged");
  const page = one(s.workspace, "case-1");
  assert.ok(removedFromLog(page) && !page.loggedAt, "the page still offers logging again");
  assert.equal((page.draft as ProcedureCase).asa, 3);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["G-8M4R2"]);
  // Logging it again from its page logs what the page shows.
  await saveToLog(s.cases, ["case-1"], later, "ready");
  assert.equal((s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9") as ProcedureCase).asa, 3);
  assert.equal(deriveStatus(one(s.workspace, "case-1")), "ready");
});

test("S-208: Restore with no edit on the page still restores both, whatever the order of the draft's keys", async () => {
  const s = await stores([gas("case-1")]);
  const loggedAt = one(s.workspace, "case-1").loggedAt;
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  // An edit that writes the same values in another key order (as a patch can) is no change.
  await editCaseFields(
    s.cases,
    "case-1",
    (c) => ({ ...c, draft: Object.fromEntries(Object.entries(c.draft).reverse()) as AcgmeCase }),
    [],
  );
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["G-7K3Q9"]);
  assert.deepEqual(s.trash.snapshot().data, []);
  assert.equal(one(s.workspace, "case-1").loggedAt, loggedAt);
});

test("S-209: a deleted case is left out of OR's current case, the batch, the wrap-up and the shift reminder", async () => {
  const today = "2026-12-13";
  const dup = gas("dup", { date: today });
  const room = newCase("room", { ...complete, caseId: "G-8M4R2", date: today } as AcgmeCase, "manual", "x", new Date("2026-12-13T11:00:00Z"));
  const s = await stores([dup, room], false);
  await saveToLog(s.cases, ["dup"], now, "ready");
  const drawn = s.workspace.snapshot().data;
  const touched = one(s.workspace, "dup").updatedAt;
  const all = () => s.workspace.snapshot().data;
  assert.equal(currentCase(all(), today).current?.id, "room");
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  assert.ok(removedFromLog(one(s.workspace, "dup")));
  assert.equal(one(s.workspace, "dup").updatedAt, touched, "the delete does not make it the case touched last");
  const cur = currentCase(all(), today);
  assert.equal(cur.current?.id, "room");
  assert.ok(!cur.others.some((c) => c.id === "dup"));
  assert.deepEqual(toLogThroughToday(all(), today).map((c) => c.id), ["room"]);
  const g = logGroups(all(), today);
  assert.deepEqual(g.today.map((c) => c.id), ["room"]);
  assert.deepEqual(batchSplit(g.today).log.map((c) => c.id), ["room"]);
  assert.deepEqual(wrapUpOpen(all(), today).map((c) => c.id), ["room"]);
  assert.equal(shiftReminder(all(), new Date(2026, 11, 13, 9, 0), 18)?.count, 1);
  // A list drawn before the delete cannot log it either: the batch's and the wrap-up's keep refuse it under the queue.
  assert.equal(batchKeep(one(s.workspace, "dup")), false);
  assert.equal(wrapUpKeep(drawn)(one(s.workspace, "dup")), false);
  const batch = await saveToLog(s.cases, ["dup", "room"], later, "ready", batchKeep);
  assert.deepEqual(batch.left, ["dup"]);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["G-8M4R2"]);
  assert.ok(removedFromLog(one(s.workspace, "dup")));
  // The page's own Log case still logs it.
  assert.equal(confirmSummary(one(s.workspace, "dup")).action, "Log case");
  await saveToLog(s.cases, ["dup"], later, "ready");
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId).sort(), ["G-7K3Q9", "G-8M4R2"]);
  assert.ok(one(s.workspace, "dup").loggedAt && !removedFromLog(one(s.workspace, "dup")));
});

test("S-210: logging a deleted case again from its page drops its old Trash entry; delete and Restore then work", async () => {
  const s = await stores([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })]);
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  await s.trash.update((rows) => [...rows, { case: { ...complete, caseId: "G-9P5S3" }, deletedAt: later.toISOString() }]);
  await editCaseFields(s.cases, "case-1", (c) => ({ ...c, draft: { ...c.draft, asa: 3 } as AcgmeCase }), ["asa"]);
  const relog = new Date("2026-12-13T14:00:00Z");
  await saveToLog(s.cases, ["case-1"], relog, "ready");
  assert.deepEqual(s.trash.snapshot().data.map((t) => t.case.caseId), ["G-9P5S3"], "only this label's entry goes");
  const row = s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9")!;
  assert.equal((row as ProcedureCase).asa, 3);
  const entry = await deleteLogged(s.cases, row, later);
  assert.equal(entry?.loggedAt, relog.toISOString());
  assert.equal((entry?.case as ProcedureCase).asa, 3);
  await restoreLogged(s.cases, entry!, later);
  assert.equal((s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9") as ProcedureCase).asa, 3);
  assert.equal(one(s.workspace, "case-1").loggedAt, relog.toISOString());
  assert.deepEqual(s.trash.snapshot().data.map((t) => t.case.caseId), ["G-9P5S3"]);
});

test("S-208 to S-210 (D-13, ADR-001): a filed or sent case's filing record and page are untouched in every path", async () => {
  const s = await stores([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })]);
  // case-2 was filed after read-back and then edited on its page; case-1 is submitted on ACGME.
  await s.workspace.update((all) =>
    all.map((c) =>
      c.id === "case-2"
        ? { ...c, filedAt: later.toISOString(), status: "filed", draft: { ...c.draft, asa: 3 } as AcgmeCase }
        : c,
    ),
  );
  const filing = new Store<Record<string, { status: string }>>(
    memory(),
    "filing",
    { "G-7K3Q9": { status: "submitted" }, "G-8M4R2": { status: "filed" } },
    (v): v is Record<string, { status: string }> => !!v && typeof v === "object",
  );
  await filing.load();
  const record = JSON.stringify(filing.snapshot().data);
  const sent = (id: string) => ["filed", "submitted", "changed"].includes(filing.snapshot().data[id]?.status ?? "");
  const workBefore = JSON.stringify(s.workspace.snapshot().data);
  for (const row of [...s.acgme.snapshot().data]) await deleteLogged(s.cases, row, later, sent);
  assert.equal(JSON.stringify(s.workspace.snapshot().data), workBefore);
  // Neither page is open, so no list offers them and the page's log adds nothing and drops no Trash entry.
  assert.deepEqual(toLogThroughToday(s.workspace.snapshot().data, "2026-12-13"), []);
  await saveToLog(s.cases, ["case-1", "case-2"], later, "finish-later");
  assert.deepEqual(s.acgme.snapshot().data, []);
  assert.equal(s.trash.snapshot().data.length, 2);
  // Restore against the edited and filed page: no refusal, the filed entry as it was. S-356: the page shows that entry,
  // and its history keeps the class it had, once (over the records, from the edit on); nothing else on a page changes.
  const entries = [...s.trash.snapshot().data];
  for (const entry of entries) await restoreLogged(s.cases, entry, later);
  assert.deepEqual(entries.map((t) => s.acgme.snapshot().data.find((r) => r.caseId === t.case.caseId)), entries.map((t) => t.case));
  const back = one(s.workspace, "case-2");
  assert.equal((back.draft as ProcedureCase).asa, 2);
  const kept = "matched to your case log; this page had ASA 3";
  assert.equal(back.history.filter((h) => h.added === kept).length, 1);
  const rest = (pages: GasCase[]) =>
    JSON.stringify(
      pages.map((c) =>
        c.id === "case-2" ? { ...c, draft: { ...c.draft, asa: 0 }, history: c.history.filter((h) => h.added !== kept) } : c,
      ),
    );
  assert.equal(rest(s.workspace.snapshot().data), rest(JSON.parse(workBefore)));
  assert.equal(s.acgme.snapshot().data.length, 2);
  assert.equal(JSON.stringify(filing.snapshot().data), record, "the filing record is untouched");
});

test("S-208 fix: a log row corrected on the Log tab (Fix my year) restores with its page, which was never edited", async () => {
  const s = await stores([gas("case-1")]);
  const loggedAt = one(s.workspace, "case-1").loggedAt;
  // The log row alone is corrected (as Fix my year did before S-227); the page keeps year 1.
  await s.acgme.update((rows) => fixYears(rows, { start: "2025-07-01", years: 3 }));
  assert.equal(s.acgme.snapshot().data[0].yearInProgram, 2);
  await deleteLogged(s.cases, s.acgme.snapshot().data[0], later);
  // The entry keeps a fingerprint of the page (a string, never the page's wording); the store still reads it.
  const mark = s.trash.snapshot().data[0].pageMark;
  assert.equal(typeof mark, "string");
  assert.ok(isTrash(s.trash.snapshot().data));
  assert.ok(!isTrash([{ ...s.trash.snapshot().data[0], pageMark: 5 }]));
  await restoreLogged(s.cases, s.trash.snapshot().data[0], later);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.yearInProgram), [2], "the corrected row comes back");
  assert.deepEqual(s.trash.snapshot().data, []);
  assert.equal(one(s.workspace, "case-1").loggedAt, loggedAt);
});

test("S-208 fix: a note naming an attending whose only log row was deleted still restores", async () => {
  // Case A's note names Dr. Quill, the attending on case B only; with B out of the log, cleaning A again would differ.
  const a = gas("case-a", { note: "Supervised by Dr. Quill." } as Partial<ProcedureCase>);
  const b = gas("case-b", { caseId: "G-8M4R2", attending: "Dr. Quill" });
  const s = await stores([b, a]); // B is logged first, so cleaning A keeps the name of an attending already logged
  assert.match((s.acgme.snapshot().data.find((r) => r.caseId === "G-7K3Q9") as ProcedureCase).note ?? "", /Quill/);
  const rowOf = (id: string) => s.acgme.snapshot().data.find((r) => r.caseId === id)!;
  await deleteLogged(s.cases, rowOf("G-8M4R2"), later);
  await deleteLogged(s.cases, rowOf("G-7K3Q9"), later);
  const entry = s.trash.snapshot().data.find((t) => t.case.caseId === "G-7K3Q9")!;
  await restoreLogged(s.cases, entry, later);
  assert.deepEqual(s.acgme.snapshot().data.map((r) => r.caseId), ["G-7K3Q9"]);
  assert.match((rowOf("G-7K3Q9") as ProcedureCase).note ?? "", /Quill/);
  assert.ok(one(s.workspace, "case-a").loggedAt);
});
