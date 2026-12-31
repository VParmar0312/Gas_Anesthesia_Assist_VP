/**
 * S-097 (U6.6) and S-467: one backup file of everything a resident would lose, made and restored by the app's own
 * screens over its own stores (tests/helpers/screen.ts), and the line about its age. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { PlannedCase } from "../content/acgme/board";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson, credentialingHtml } from "../content/acgme/exportCases";
import { startingTotals } from "../content/acgme/startingTotals";
import { starterTemplates } from "../content/acgme/quickLog";
import { readyToFile } from "../content/acgme/batch";
import { isBroughtAgain, isHeld } from "../content/acgme/filingStatus";
import { caseFromInboxItem, toInboxItems } from "../content/acgme/siriInbox";
import { backupNudge, lastBackupLine, PHONE_BACKUP } from "../content/backupNudge";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import type { CaseRecord } from "../content/cases";
import { startFromText, type GasCase } from "../content/caseWorkspace";
import { MARKER, recordKey } from "../content/storedCase";
import { readBackupFile, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { logFromBoard, moveToPlan } from "../services/boardTransfer";
import { deleteLogged } from "../services/logTrash";
import { saveToLog } from "../services/workspaceLog";
import { olderLog } from "./helpers/olderLog";
import { refusePicked } from "../utils/pickRules";
import { bin, byWord, DAY, filed, heldBy, launch, later, NOW, OLD_KEYS, oldPhone, page, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, press, screen, textIn } from "./helpers/screen";

const ABOUT = "app/(tabs)/today/about.tsx";
const EXPORT = "features/ExportCases.tsx";
const PDF = "Summary as PDF (print, share or save to Files)";
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

/** One launch of the app over a disk, with its files, and what the share sheet and the file picker give. */
async function open(t: TestContext, disk = new Disk()) {
  const { data, raw } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const files: Record<string, string> = {};
  const printed: string[] = [];
  const sheet = { shared: true, picked: "" };
  const modules = {
    "services/export": {
      exportText: async (name: string, text: string) => {
        if (sheet.shared) files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text;
        return sheet.shared;
      },
    },
    "services/pickText": { pickTextFile: async () => ({ name: "gas-backup.json", text: sheet.picked }) },
    "expo-print": { printAsync: async ({ html }: { html: string }) => void printed.push(html) },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "features/QuickLog": { localDate: () => "2026-12-22" },
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
  };
  const about = screen(ABOUT, data, modules);
  const said = (s = about, type = "Notice") => s.draw().filter((n) => n.type === type).map((n) => textIn(n).replace(/\s+/g, " ").trim());
  return {
    disk, data, raw, files, printed, sheet, modules, about, said,
    prefs: () => data.preferencesStore.snapshot().data,
    lists: () => JSON.stringify([data.acgmeCaseStore, data.workspaceStore, data.trashStore].map((s) => s.snapshot().data)),
    backUp: async () => {
      await press(about.draw(), "Back up Gas");
      return files["gas-backup.json"];
    },
    choose: async (text: string) => {
      sheet.picked = text;
      await press(about.draw(), "Choose a backup file");
      return said().at(-1)!;
    },
    paste: async (text: string) => {
      about.draw().find((n) => n.props.label === "Backup JSON")!.props.onChange(text);
      await press(about.draw(), "Check and restore");
      return said().at(-1)!;
    },
  };
}
type App = Awaited<ReturnType<typeof open>>;
const at = (t: TestContext, time: Date) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: time });
};

const BACKUP_NOTE = "The file is not encrypted. It holds your case log, plans, notes and settings: keep it somewhere private.";
const TEXTS = ["45M lap chole GA ASA 2", "repeat C-section spinal", "72F TKA spinal ASA 3", "6yo tonsillectomy GA", "CABG ASA 4", "lumbar epidural for labor", "craniotomy tumor GA ASA 3E", "lap appy", "colonoscopy MAC", "AV fistula, supraclavicular block"];
const older = (id: string): CaseRecord => ({ id, month: "2025-03", ageMonths: 480, asa: 2, emergency: false, procedure: "Synthetic hernia repair", techniques: ["general"], credits: [], note: "" });

const planned = (caseId: string, date = "2026-12-22", more: Partial<PlannedCase> = {}): PlannedCase => ({ draft: { ...row(caseId, date), procedure: "Lap chole" } as AcgmeCase, ...more });
const spoken = (id: string, text = "45 year old lap chole general ASA 2") => toInboxItems([{ id, text, capturedAt: NOW.toISOString(), capturedOn: "2026-12-21" }], new Set())[0];

/** `n` cases as the app makes them, four in five logged and most of those with a receipt, and one of everything else. */
async function fill({ data }: App, n: number) {
  const labels = new Set<string>();
  const made = Array.from({ length: n }, (_, i): GasCase => {
    const date = `2026-${String(1 + (i % 11)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`;
    const from = { yearInProgram: 2 as const, site: "Main OR", attending: i % 3 ? "Attending A" : "" };
    const make = () => startFromText(TEXTS[i % 10], date, from, [], `c${i}`, NOW, checklistFor, (s) => s, (l) => checklistsForLabel(l).map((k) => k.setupId))!.case;
    let c = make();
    // Labels are random: among 1,000 two are the same about once in 70 runs, and the app gives a new case a free one.
    while (labels.has(c.draft.caseId)) c = make();
    labels.add(c.draft.caseId);
    return c;
  });
  await data.workspaceStore.update(() => made);
  await saveToLog(data.caseRecords, made.filter((_, i) => i % 5 < 4).map((c) => c.id), NOW, "finish-later");
  const log = data.acgmeCaseStore.snapshot().data;
  await data.filingStore.update(() =>
    Object.fromEntries(log.flatMap((c, i) => (c.reconcile?.length || i % 4 === 3 ? [] : [[c.caseId, [filed(`M-${i}`), submitted, byWord][i % 4]]]))),
  );
  const updatedAt = NOW.toISOString();
  await data.myChecklistStore.update(() => [{ id: "my-1", title: "Mine", phases: [{ phase: "Room", items: [{ text: "Suction on", done: false }] }], updatedAt }]);
  await data.attendingPrefsStore.update(() => [{ name: "Attending A", items: ["Art line before induction"], updatedAt }]);
  await data.phraseStore.update(() => [{ id: "ph-1", key: "ponv", text: "Two antiemetics", updatedAt }]);
  await data.drugSetStore.update(() => [{ id: "s1", name: "My RSI", section: "induction", chips: ["Propofol"], updatedAt }]);
  await data.planTemplateStore.update(() => [{ id: "t1", name: "Lap chole", chips: { induction: ["Propofol"] }, notes: { intro: "Lap chole" }, updatedAt }]);
  await data.entryNoteStore.update(() => [{ entryId: "drug-1", text: "Second shelf", updatedAt }]);
  await data.caseStore.update(() => [older("old-1"), older("old-2")]);
  await data.templateStore.update(() => [{ ...starterTemplates[0], id: "mine-1" }]);
  await data.rotationStore.update(() => [{ id: "r1", name: "Block 1", service: "Cardiac", start: "2026-07-01", end: "2026-07-28" }]);
  await data.targetStore.update(() => ({ cesarean: 60, spinal: 60 }));
  await data.boardStore.update(() => [planned("G-BRD01"), planned("G-BRD02", "2027-01-04", { unconfirmed: ["asa"] })]);
  await data.siriInboxStore.update(() => [spoken("s1")]);
  await data.preferencesStore.update((p) => ({
    ...p, residencyStart: "2025-07-01", residencyYears: "3", homeSite: "Main OR", institution: "Synthetic General", favorites: ["drug-1"],
    role: "resident", use: "logger", trainingAsked: true, theme: "dark",
  }));
  return log;
}

test("S-097 close test: 1,000 cases backed up and restored twice give the same file; a second restore adds 0; no network call", async (t) => {
  t.mock.method(globalThis, "fetch", () => {
    throw Error("a network call");
  });
  at(t, NOW);
  const first = await open(t);
  const log = await fill(first, 1000);
  assert.deepEqual([log.length, first.data.workspaceStore.snapshot().data.length], [800, 1000]);
  assert.ok(Object.keys(first.data.filingStore.snapshot().data).length > 300, "with receipts");
  let file = await first.backUp();
  const hash = sha(file);
  for (const round of [1, 2]) {
    at(t, later(round));
    const phone = await open(t);
    const message = await phone.choose(file);
    assert.match(message, /^Case log: added 800, already here 0\. Cases: added 1000, already here 0\. Checklists: added 1, already here 0\. Attending preferences: added 1\. Drug sets: added 1, already here 0\. Plan templates: added 1, already here 0\. Phrases: added 1, already here 0\. Notes: added 1, already here 0\. Older log: added 2\. Case templates: added 1\. Rotations: added 1\. Tonight's board: added 2\. Cases from Siri: added 1\. Case targets: added 2\. \d+ to check on your ACGME list before filing\.$/);
    // What was saved, as the next launch reads it.
    const again = await open(t, phone.disk);
    const before = again.lists();
    assert.equal(await again.choose(file), "Case log: added 0, already here 800. Cases: added 0, already here 1000. Checklists: added 0, already here 1. Drug sets: added 0, already here 1. Plan templates: added 0, already here 1. Phrases: added 0, already here 1. Notes: added 0, already here 1.");
    assert.equal(again.lists(), before, "a second restore changes nothing");
    at(t, NOW);
    file = await again.backUp();
    assert.equal(sha(file), hash, `restore ${round}`);
  }
});

test("S-097: a phone that has some of the cases keeps each as it is, and gets the others", async (t) => {
  at(t, NOW);
  const first = await open(t);
  await fill(first, 60);
  const file = await first.backUp();
  const phone = await open(t);
  const all = [first.data.acgmeCaseStore.snapshot().data, first.data.workspaceStore.snapshot().data] as const;
  const some = new Set(all[1].filter((_, i) => i % 3 === 0).map((c) => c.draft.caseId));
  const mine = {
    log: all[0].filter((c) => some.has(c.caseId)).map((c) => ({ ...c, site: "Changed here", note: "typed here" }) as AcgmeCase),
    pages: all[1].filter((c) => some.has(c.draft.caseId)).map((c) => ({ ...c, draft: { ...c.draft, site: "Changed here", note: "typed here" } })),
  };
  assert.ok(mine.log.length > 10);
  await phone.data.caseRecords.change((lists) => ({ next: { ...lists, ...mine }, result: undefined }));
  await phone.data.preferencesStore.update((p) => ({ ...p, homeSite: "My site", role: "attending" }));
  await phone.data.targetStore.update(() => ({ cesarean: 50 }));
  assert.match(await phone.choose(file), new RegExp(`^Case log: added ${all[0].length - mine.log.length}, already here ${mine.log.length}\\. Cases: added ${60 - mine.pages.length}, already here ${mine.pages.length}\\.`));
  const now = await open(t, phone.disk);
  assert.deepEqual(now.data.acgmeCaseStore.snapshot().data.filter((c) => some.has(c.caseId)), JSON.parse(JSON.stringify(mine.log)));
  assert.deepEqual(now.data.workspaceStore.snapshot().data.filter((c) => some.has(c.draft.caseId)), JSON.parse(JSON.stringify(mine.pages)));
  assert.equal(now.data.workspaceStore.snapshot().data.length, 60);
  const p = now.prefs();
  assert.deepEqual([p.homeSite, p.role, p.institution, p.residencyStart, now.data.targetStore.snapshot().data], ["My site", "attending", "Synthetic General", "2025-07-01", { cesarean: 50, spinal: 60 }]);
  assert.equal(p.lastBackupAt, undefined, "its own cases are in no backup");
});

test("S-097: the older backups still restore, with receipts and without; three filed cases never come back ready", async (t) => {
  at(t, NOW);
  const rows = [row("G-AAAA1"), row("G-AAAA2"), row("G-AAAA3"), row("G-AAAA4")];
  const pages = rows.map((c, i) => page(`p${i}`, c.caseId));
  const states = { "G-AAAA1": filed(), "G-AAAA2": submitted, "G-AAAA3": filed("M-3") };
  const log = acgmeCasesJson(rows, NOW);
  const plans = workspaceJson(pages, [], [], NOW);
  for (const [files, want] of [
    [[log, plans], ["held", "held", "held", "held"]],
    [[withReceipts(log, states), withReceipts(plans, states)], ["filed", "submitted", "filed", "held"]],
  ] as const) {
    const a = await open(t);
    assert.match(await a.paste(files[0]), /^Case log: added 4, already here 0\./);
    assert.equal(await a.paste(files[1]), "Cases: added 4, already here 0.");
    const filing = a.data.filingStore.snapshot().data;
    assert.deepEqual(rows.map((c) => filing[c.caseId]?.status), want);
    assert.equal(a.prefs().lastBackupAt, undefined, "no full backup");
  }
  const a = await open(t);
  await a.data.caseRecords.change((l) => ({ next: { ...l, log: rows, pages, filing: states }, result: undefined }));
  const file = await a.backUp();
  const b = await open(t);
  assert.match(await b.choose(file), / 1 to check on your ACGME list before filing\.$/);
  const filing = b.data.filingStore.snapshot().data;
  assert.deepEqual(rows.map((c) => filing[c.caseId]?.status), ["filed", "submitted", "filed", "held"]);
});

test("S-097: cases that wait on the board or from Siri are in the backup, and come back once, held until ACGME is checked", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await a.data.caseRecords.change((l) => ({ next: { ...l, log: [row("G-RWAA2")], pages: [page("p1", "G-PAGE2", false)], trash: [bin("G-TRSH2")] }, result: undefined }));
  // Earlier and later days too; one logged from the board, and three whose label is in the log, on a page or in Trash.
  const waits = [planned("G-BRDA2"), planned("G-BRDB2", "2026-12-01"), planned("G-BRDC2", "2027-01-04", { unconfirmed: ["asa"] })];
  await a.data.boardStore.update(() => [...waits, planned("G-DNEE2", "2026-12-20", { loggedAt: NOW.toISOString() }), ...["G-RWAA2", "G-PAGE2", "G-TRSH2"].map((id) => planned(id))]);
  await a.data.siriInboxStore.update(() => [spoken("s1"), spoken("s2", "repeat C-section spinal ASA 2 28 year old")]);
  const file = await a.backUp();
  assert.deepEqual([JSON.parse(file).board, JSON.parse(file).siri], JSON.parse(JSON.stringify([waits, a.data.siriInboxStore.snapshot().data])));

  const b = await open(t);
  assert.match(await b.choose(file), / Tonight's board: added 3\. Cases from Siri: added 2\./);
  const c = await open(t, b.disk);
  const { boardStore, siriInboxStore, caseRecords, acgmeCaseStore, filingStore } = c.data;
  assert.deepEqual(boardStore.snapshot().data, JSON.parse(JSON.stringify(waits)));
  assert.equal(await c.backUp(), file, "the same file again");
  const ready = () => readyToFile(acgmeCaseStore.snapshot().data, filingStore.snapshot().data, new Map(), "2026-12-22").map((x) => x.caseId);
  const state = (id: string) => filingStore.snapshot().data[id]?.status;
  // The old phone may have sent them after the backup: logged here, none is ready; one for a later day was not sent.
  await logFromBoard(boardStore, caseRecords, ["G-BRDB2"], NOW, "2026-12-22");
  await moveToPlan(boardStore, caseRecords, "G-BRDA2", NOW);
  assert.deepEqual(["G-BRDA2", "G-BRDB2", "G-BRDC2"].map(state), ["held", "held", undefined]);
  const [first] = siriInboxStore.snapshot().data;
  const made = caseFromInboxItem(first, { yearInProgram: 2, site: "Main OR", attending: "Attending A", today: "2026-12-22" }, {}, new Set());
  assert.ok("case" in made);
  await acgmeCaseStore.update((v) => [...v, made.case, row("G-NEWW2")]);
  await siriInboxStore.update((v) => v.slice(1));
  assert.equal(state(made.case.caseId), "held");
  assert.deepEqual(ready(), ["G-NEWW2"], "a case made here is ready; the restored ones are not");
  // Logged, moved to Plan and logged from Siri since: the same file brings none of them back.
  const again = await open(t, c.disk);
  assert.doesNotMatch(await again.choose(file), /board|Siri/);
  assert.deepEqual([again.data.boardStore.snapshot().data.filter((p) => !p.loggedAt).length, again.data.siriInboxStore.snapshot().data.length], [1, 1]);
});

test("S-097: Siri cases in the same words on one day, one of them logged, all come back once", async (t) => {
  at(t, NOW);
  const from = { yearInProgram: 2 as const, site: "Main OR", attending: "Attending A", today: "2026-12-22" };
  const log = async ({ data }: App) => {
    const [first] = data.siriInboxStore.snapshot().data;
    const made = caseFromInboxItem(first, from, {}, new Set(data.acgmeCaseStore.snapshot().data.map((c) => c.caseId)));
    assert.ok("case" in made);
    await data.acgmeCaseStore.update((v) => [...v, made.case]);
    await data.siriInboxStore.update((v) => v.slice(1));
  };
  const text = "72 year old cataract MAC ASA 3";
  const a = await open(t);
  await a.data.siriInboxStore.update(() => ["s1", "s2", "s3"].map((id) => spoken(id, text)));
  await log(a);
  const file = await a.backUp();
  const b = await open(t);
  assert.match(await b.choose(file), /^Case log: added 1, already here 0\..* Cases from Siri: added 2\./);
  // One of the two is logged from Siri here: the same file brings back neither it nor the one that still waits.
  await log(b);
  const c = await open(t, b.disk);
  assert.doesNotMatch(await c.choose(file), /Siri/);
  assert.deepEqual([c.data.acgmeCaseStore.snapshot().data.length, c.data.siriInboxStore.snapshot().data.length], [2, 1]);
  // On the phone the file is from, one logged since is not doubled either.
  await log(a);
  assert.doesNotMatch(await a.choose(file), /Siri/);
  assert.equal(a.data.siriInboxStore.snapshot().data.length, 1);
});

test("S-097: a Siri case deleted before the backup does not stand in for one in the same words that still waits", async (t) => {
  at(t, NOW);
  const a = await open(t);
  const text = "72 year old cataract MAC ASA 3";
  await a.data.siriInboxStore.update(() => [spoken("s2", text)]);
  const gone = { ...row("G-GNEA2", "2026-12-21"), note: a.data.siriInboxStore.snapshot().data[0].clean } as AcgmeCase;
  await a.data.trashStore.update(() => [{ case: gone, deletedAt: later(-1).toISOString() }]);
  const file = await a.backUp();
  await a.data.siriInboxStore.update(() => []);
  assert.match(await a.choose(file), /Cases from Siri: added 1\./);
});

test("S-097: a file with a damaged part, or from a newer Gas, writes nothing; what this Gas does not know is ignored", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await fill(a, 5);
  const file = JSON.parse(await a.backUp());
  const b = await open(t);
  const empty = JSON.stringify(Object.entries(b.disk.manifest));
  for (const [change, reason] of [
    [{ version: 2 }, /made by a newer Gas/],
    [{ log: { ...file.log, cases: [{ caseId: 1 }] } }, /case log in this backup is damaged/],
    [{ plans: { ...file.plans, cases: [{ id: "x" }] } }, /cases in this backup are damaged/],
    [{ olderCases: [{ id: 1 }] }, /older case log in this backup is damaged/],
    [{ templates: [{}] }, /case templates in this backup are damaged/],
    [{ rotations: [{}] }, /rotations in this backup are damaged/],
    [{ targets: { nothing: 1 } }, /case targets in this backup are damaged/],
    [{ startingTotals: [1] }, /ACGME totals in this backup are damaged/],
    [{ startingTotals: { asOf: "2026-12-21", cutoff: NOW.toISOString(), counts: { spinal: 1.5 } } }, /ACGME totals in this backup are damaged/],
    [{ board: [{ draft: {} }] }, /cases on the board in this backup are damaged/],
    [{ siri: [{ id: "s1" }] }, /cases from Siri in this backup are damaged/],
    [{ settings: null }, /settings in this backup are damaged/],
    [{ settings: { ...file.settings, residencyStart: "last July" } }, /settings in this backup are damaged/],
  ] as const) {
    await assert.rejects(b.choose(JSON.stringify({ ...file, ...change })), reason);
    assert.equal(JSON.stringify(Object.entries(b.disk.manifest)), empty, `${reason}`);
    assert.equal(b.data.acgmeCaseStore.snapshot().data.length, 0);
  }
  await b.choose(JSON.stringify({ ...file, laterThing: [1], settings: { ...file.settings, theme: "dark", lastExportAt: "x" } }));
  assert.deepEqual([b.data.acgmeCaseStore.snapshot().data.length, b.prefs().theme, b.prefs().lastExportAt], [4, "system", undefined]);
});

test("S-354: the totals ACGME shows go in the file: an empty phone takes them, a phone keeps its own, an older file changes none", async (t) => {
  at(t, NOW);
  const totals = (asOf: string, counts: Record<string, number>) => startingTotals(asOf, counts, NOW, null);
  const a = await open(t);
  const older = await a.backUp();
  assert.equal("startingTotals" in JSON.parse(older), false, "none typed: the file is as before");
  await a.data.startingTotalsStore.update(() => totals("2026-12-21", { spinal: 31, epidural: 0 }));
  const file = await a.backUp();
  const mine = a.data.startingTotalsStore.snapshot().data;

  const empty = await open(t);
  assert.match(await empty.choose(file), /ACGME totals: added 2\./);
  assert.deepEqual((await open(t, empty.disk)).data.startingTotalsStore.snapshot().data, mine);
  assert.doesNotMatch(await empty.choose(file), /ACGME totals/, "a second restore adds none");
  assert.doesNotMatch(await empty.choose(older), /ACGME totals/);
  assert.deepEqual(empty.data.startingTotalsStore.snapshot().data, mine);

  // One day goes with all the numbers, so none are mixed in.
  const other = await open(t);
  const own = totals("2026-12-20", { cesarean: 9 });
  await other.data.startingTotalsStore.update(() => own);
  assert.doesNotMatch(await other.choose(file), /ACGME totals/);
  assert.deepEqual(other.data.startingTotalsStore.snapshot().data, own);
});

test("S-097: the settings in the file are those a resident would type again, and they show in the open fields", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await fill(a, 5);
  await a.data.preferencesStore.update((p) => ({ ...p, use: "learner", mode: "learn" }));
  const file = await a.backUp();
  assert.deepEqual(Object.keys(JSON.parse(file).settings), ["residencyStart", "residencyYears", "homeSite", "institution", "emergencyContact", "concentrations", "favorites", "role", "use", "trainingAsked"]);
  at(t, later(40));
  const b = await open(t);
  await b.choose(file);
  const p = b.prefs();
  assert.deepEqual([p.use, p.mode, p.trainingAsked, p.homeSite, p.favorites, p.theme], ["learner", "learn", true, "Main OR", ["drug-1"], "system"]);
  assert.equal(p.lastBackupAt, NOW.toISOString(), "a new phone: the file is its last backup");
  const field = (label: string) => b.about.draw().find((n) => n.props.label === label)!.props.value;
  assert.deepEqual([field("Main site"), field("Institution / location label")], ["Main OR", "Synthetic General"]);
});

/** Three cases, of which one, or the whole store, cannot be read. */
async function unread(t: TestContext, what: "one" | "whole") {
  const a = await launch(new Disk());
  await a.log.update(() => [row("G-AAAA1"), row("G-AAAA2"), row("G-AAAA3")]);
  a.disk.manifest["gas:cases:v1"] = '{"version":1,"data":[]}';
  if (what === "whole") a.disk.manifest[MARKER] = "{not json";
  else a.disk.files.set(recordKey(2), "{not json");
  const app = await open(t, a.disk);
  await app.data.preferencesStore.update((p) => ({ ...p, residencyStart: "2023-07-01", residencyYears: "3" })).catch(() => {});
  return app;
}
const BACKUPS = [[ABOUT, "Back up Gas"], [EXPORT, "Export full backup (JSON)"], ["features/LogNotices.tsx", "Export full backup (JSON)"], [ABOUT, "Export case backup (JSON)"]] as const;

test("S-467: with one case that cannot be read, every export says so", async (t) => {
  const app = await unread(t, "one");
  const LEFT = "1 case could not be read and is not in this";
  const last = async (file: string, title: string, modules = app.modules) => {
    const s = screen(file, app.data, modules);
    const thrown = await Promise.resolve(press(s.draw(), title)).then(() => "", (e: Error) => e.message);
    return thrown || app.said(s).at(-1)!;
  };
  assert.equal(await last(EXPORT, "Export CSV"), `CSV exported. ${LEFT} file.`);
  assert.equal(await last(EXPORT, PDF), `Summary exported. It has no private fields. ${LEFT} file.`);
  assert.ok(app.printed[0].includes(`<p>${LEFT} summary.</p>`), "on the page itself");
  assert.match(await last(EXPORT, "Export full backup (JSON)"), new RegExp(`${LEFT} backup\\.$`));
  // On Preferences & data each is said right under the button tapped, in amber, and a second export shows it again.
  let key;
  for (const [title, text] of [
    ["Back up Gas", `Backup exported. ${LEFT} backup.`],
    ["Export plans and checklists (JSON)", `Plans and checklists (JSON) exported. ${LEFT} backup.`],
    ["Export case backup (JSON)", `Case backup (JSON) exported. ${LEFT} file.`],
    ["Export case history (CSV)", `Case history (CSV) exported. ${LEFT} file.`],
    ["Export case history (CSV)", `Case history (CSV) exported. ${LEFT} file.`],
  ]) {
    await press(app.about.draw(), title);
    const now = app.about.draw();
    const [button, shown, notice] = now.slice(now.findIndex((n) => n.props.title === title));
    assert.deepEqual([button.props.title, shown.type, shown.props.say, notice.props.caution, textIn(notice)], [title, "Revealed", text, true, text]);
    assert.equal(now.filter((n) => n.type === "Revealed").length, 1, "the one before is gone");
    assert.notEqual(shown.key, key);
    key = shown.key;
  }
  const files = { ...app.files };
  app.sheet.shared = false;
  const about = screen(ABOUT, app.data, app.modules);
  for (const title of ["Back up Gas", "Export plans and checklists (JSON)", "Export case backup (JSON)", "Export case history (CSV)"]) await press(about.draw(), title);
  assert.deepEqual([about.draw().filter((n) => n.type === "Revealed").length, app.files], [0, files], "the sheet was closed: nothing was exported");
  app.sheet.shared = true;
  const grad = { ...app.modules, "services/useServiceDay": { useLocalDay: () => "2026-06-20" } };
  // The card before graduation goes with the export: what it said is drawn in its place.
  for (const [title, text] of [
    ["Export printable summary", `Summary exported. ${LEFT} file.`],
    ["Export full backup (JSON)", `Backup exported. ${BACKUP_NOTE} ${LEFT} backup.`],
  ]) {
    await app.data.preferencesStore.update((p) => ({ ...p, lastExportAt: undefined }));
    const card = screen("features/LogNotices.tsx", app.data, grad);
    await press(card.draw(), title);
    const now = card.draw();
    assert.ok(!now.some((n) => n.type === "AsyncButton"), "the card is gone");
    const at = now.findIndex((n) => n.type === "Revealed");
    assert.deepEqual([now[at].props.say, now[at + 1].props.caution, textIn(now[at + 1])], [text, true, text]);
  }
  assert.ok(app.files["gas-case-summary.html"].includes(`${LEFT} summary.`));
  assert.ok(!credentialingHtml([], [], NOW).includes("could not be read"));
});

test("S-467: with no case readable, nothing that is called a backup makes a file, and no date is set", async (t) => {
  const app = await unread(t, "whole");
  app.disk.manifest["gas:preferences:v1"] = JSON.stringify({ version: 1, data: { ...app.prefs(), residencyStart: "2023-07-01", residencyYears: "3" } });
  const again = await open(t, app.disk);
  const modules = { ...again.modules, "services/useServiceDay": { useLocalDay: () => "2026-06-20" } };
  for (const [file, title] of BACKUPS)
    await assert.rejects(async () => press(screen(file, again.data, modules).draw(), title), /^Error: Gas could not read your cases, so it shows none/, `${file}: ${title}`);
  assert.deepEqual([again.files, again.prefs().lastBackupAt, again.prefs().lastExportAt], [{}, undefined, undefined]);
});

test("S-467: the same on a phone whose damaged case log or pages keep it on the old stores", async (t) => {
  for (const [part, buttons, reason] of [
    ["log", [...BACKUPS, [ABOUT, "Export case history (CSV)"]], /^Error: Gas could not read your case log on this phone/],
    ["pages", BACKUPS.slice(3), /^Error: Gas could not read your cases on this phone/],
  ] as const) {
    const d = await oldPhone({ log: [row("G-AAAA1")], pages: [page("p1", "G-AAAA1")] });
    d.manifest[OLD_KEYS[part]] = "{not json";
    delete d.manifest["gas:preferences:v1"];
    d.manifest["gas:cases:v1"] = '{"version":1,"data":[]}';
    const app = await open(t, d);
    assert.ok(app.data.caseRecords.onOld);
    await app.data.preferencesStore.update((p) => ({ ...p, residencyStart: "2023-07-01", residencyYears: "3" }));
    const modules = { ...app.modules, "services/useServiceDay": { useLocalDay: () => "2026-06-20" } };
    for (const [file, title] of buttons)
      await assert.rejects(async () => press(screen(file, app.data, modules).draw(), title), reason, `${part}: ${file}: ${title}`);
    assert.deepEqual([app.files, app.prefs().lastBackupAt, app.prefs().lastExportAt], [{}, undefined, undefined]);
  }
});

test("S-097: a store that cannot be read is left out of the backup by name, and a full restore onto it writes nothing", async (t) => {
  const a = await open(t);
  await fill(a, 5);
  const file = await a.backUp();
  const d = new Disk();
  for (const key of ["gas:rotations:v1", "gas:board:v1", "gas:siri-inbox:v1"]) d.manifest[key] = "{not json";
  const b = await open(t, d);
  await b.data.acgmeCaseStore.update(() => [row("G-AAAA1")]);
  await b.backUp();
  assert.ok(b.said().includes("Backup exported. Gas could not read your planned cases (board), rotations and Siri inbox, so this backup leaves that out."));
  assert.deepEqual(JSON.parse(b.files["gas-backup.json"]).rotations, []);
  await assert.rejects(b.choose(file), /^Error: Gas could not read your planned cases \(board\), rotations and Siri inbox on this phone/);
  assert.equal(b.data.acgmeCaseStore.snapshot().data.length, 1);
});

test("S-097: a full restore writes nothing while any list of the cases cannot be read", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await fill(a, 10);
  const file = await a.backUp();
  const all = (b: App) => JSON.stringify([b.data.allStores.map(({ store }) => store.snapshot().data), Object.entries(b.disk.manifest), [...b.disk.files]]);
  for (const [part, name] of [["pages", "cases"], ["log", "case log"], ["trash", "deleted cases"], ["filing", "ACGME filing status"]] as const) {
    const d = await oldPhone({ log: [row("G-AAAA1")], filing: { "G-AAAA1": filed() } });
    d.manifest[OLD_KEYS[part]] = "{not json";
    delete d.manifest["gas:preferences:v1"];
    const b = await open(t, d);
    const before = all(b);
    await assert.rejects(b.choose(file), new RegExp(`^Error: Gas could not read your ${name} on this phone`), part);
    assert.equal(all(b), before, part);
  }
  // One case that cannot be read is no reason to refuse.
  const one = await unread(t, "one");
  assert.match(await one.choose(file), /^Case log: added 8, already here 0\./);
});

test("S-097: a restore the phone stops part way says what was added, and the same file adds the rest", async (t) => {
  at(t, NOW);
  const a = await open(t);
  const log = await fill(a, 10);
  // A case with no receipt arrives held.
  const toCheck = log.filter((c) => isHeld(a.data.filingStore.snapshot().data[c.caseId] ?? heldBy)).length;
  assert.ok(toCheck > 0);
  const file = await a.backUp();
  const b = await open(t);
  const { update } = b.data.templateStore;
  b.data.templateStore.update = async () => {
    throw Error("This phone did not save the change.");
  };
  await assert.rejects(b.choose(file), new RegExp(`^Error: Case log: added 8, already here 0\\. Cases: added 10, .* Older log: added 2\\. ${toCheck} to check on your ACGME list before filing\\. This phone did not save the change\\.$`));
  b.data.templateStore.update = update;
  assert.match(await b.choose(file), /^Case log: added 0, already here 8\. .* Case templates: added 1\. Rotations: added 1\./);
});

test("S-097: Back up Gas is the one filled button of the Data fold, with the Restore fold open too", async (t) => {
  const a = await open(t);
  const fold = nodes(a.about.draw().find((n) => n.props.title === "Data: export, backup, import, recovery")!.props.children);
  const buttons = fold.filter((n) => /Button$/.test(String(n.type)));
  assert.ok(buttons.length >= 8);
  assert.deepEqual(buttons.filter((n) => !n.props.subtle).map((n) => n.props.title), ["Back up Gas"]);
});

test("S-097: only a full backup that was shared counts as one; the CSV and the summary do not", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await fill(a, 5);
  const log = screen(EXPORT, a.data, a.modules);
  const dates = () => [a.prefs().lastBackupAt, a.prefs().lastExportAt];
  a.sheet.shared = false;
  await a.backUp();
  for (const title of ["Export CSV", "Export full backup (JSON)"]) await press(log.draw(), title);
  assert.deepEqual([dates(), a.said(log)], [[undefined, undefined], []], "the sheet was closed");
  assert.ok(a.said(a.about, "Txt").includes("No full backup made on this phone yet"));
  a.sheet.shared = true;
  await press(log.draw(), "Export CSV");
  assert.deepEqual(dates(), [undefined, NOW.toISOString()]);
  await a.backUp();
  assert.deepEqual(dates(), [NOW.toISOString(), NOW.toISOString()]);
  assert.ok(a.said(a.about, "Txt").includes("Last backup: Tue 22 Dec, today"));
  assert.ok(a.said(a.about, "Txt").includes("The file is not encrypted. It holds your case log, plans, notes and settings: keep it somewhere private."));
});

test("S-097: on the phone the share sheet gets a file, and the copy is gone when it closes, whatever happened", async (t) => {
  const { data } = await open(t);
  const disk = new Map<string, string>([["cache/export/old.json", "left when Gas was closed"]]);
  const under = (folder: string) => [...disk.keys()].filter((k) => k.startsWith(`${folder}/`));
  const shares: unknown[] = [];
  let answer: () => { action: string } = () => ({ action: "sharedAction" });
  class Directory {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join("/");
    }
    get exists() {
      return under(this.uri).length > 0;
    }
    create() {}
    delete() {
      for (const k of under(this.uri)) disk.delete(k);
    }
  }
  class File {
    uri: string;
    constructor(folder: Directory, name: string) {
      this.uri = `${folder.uri}/${name}`;
    }
    async write(text: string) {
      disk.set(this.uri, text);
    }
  }
  const { exportText } = screen("services/export.ts", data, {
    "react-native": {
      Platform: { OS: "ios" },
      Share: { dismissedAction: "dismissedAction", share: async (c: { url?: string }) => (shares.push([c, c.url && disk.get(c.url), disk.size]), answer()) },
    },
    "expo-file-system": { Directory, File, Paths: { cache: "cache" } },
  }).module;
  assert.equal(await exportText("gas-backup.json", "{}"), true);
  assert.deepEqual(shares.pop(), [{ url: "cache/export/gas-backup.json" }, "{}", 1], "the older copy went first");
  assert.equal(disk.size, 0);
  answer = () => ({ action: "dismissedAction" });
  assert.equal(await exportText("gas-backup.json", "{}"), false);
  assert.equal(disk.size, 0);
  answer = () => {
    throw Error("no sheet");
  };
  await assert.rejects(exportText("gas-backup.json", "{}"), /no sheet/);
  assert.equal(disk.size, 0);
  answer = () => ({ action: "sharedAction" });
  await exportText("block-note.txt", "A note", "text/plain");
  assert.deepEqual(shares.pop(), [{ title: "block-note.txt", message: "A note" }, undefined, 0], "a note stays text to paste");
});

test("S-097: a backup can be picked up to 50 MB; the other lists keep their 2 MB", () => {
  assert.equal(refusePicked("backup", "gas-backup-2026-12-22.json", 49_000_000), null);
  assert.match(refusePicked("backup", "gas-backup.json", 51_000_000)!, /the limit is 50 MB/);
  assert.match(refusePicked("backup", "photo.jpg", 10)!, /not a Gas backup\. Choose the \.json file/);
  assert.match(refusePicked("caseList", "cases.csv", 2_100_000)!, /the limit is 2 MB/);
  assert.throws(() => readBackupFile("[1"), /not JSON/);
});

test("S-097: the line on the Log tab: only with cases newer than a backup a month old, and not for a month after Not now", () => {
  const today = "2026-12-22";
  const ago = (days: number) => later(-days).toISOString();
  const logged = (id: string, days: number) => ({ ...page(id, id), loggedAt: ago(days) });
  const rows = [row("G-AAAA1", "2026-10-01"), row("G-AAAA2", "2026-12-20"), { ...row("G-AAAA3", "2026-01-01"), sample: true } as AcgmeCase];
  const pages = [logged("G-AAAA1", 82), logged("G-AAAA2", 2)];
  const line = (more: object, log = rows, on = pages) => backupNudge(log, on, more, today);
  assert.equal(line({}), "2 cases and no full backup made on this phone yet.");
  assert.equal(line({}, [rows[1]]), null, "the first case is not a month old");
  assert.equal(line({ lastBackupAt: ago(30) }), "1 case since your last backup.");
  assert.equal(line({ lastBackupAt: ago(29) }), null);
  assert.equal(line({ lastBackupAt: ago(40) }, [rows[0]]), null, "nothing newer");
  // Logged late: an old case typed in after the backup is newer than it. With no page only its date is known.
  assert.equal(line({ lastBackupAt: ago(40) }, [row("G-AAAA2", "2026-08-01")]), "1 case since your last backup.");
  assert.equal(line({ lastBackupAt: ago(40) }, rows, []), "1 case since your last backup.");
  assert.equal(line({ backupNudgeHiddenAt: ago(29) }), null);
  assert.equal(line({ backupNudgeHiddenAt: ago(30) }), "2 cases and no full backup made on this phone yet.");
  assert.deepEqual(
    [undefined, ago(0), ago(1), ago(11), new Date(NOW.getTime() - 400 * DAY).toISOString()].map((x) => lastBackupLine(x, today)),
    ["No full backup made on this phone yet", "Last backup: Tue 22 Dec, today", "Last backup: Mon 21 Dec, yesterday", "Last backup: Fri 11 Dec, 11 days ago", "Last backup: Mon 17 Nov 2025, 400 days ago"],
  );
});

test("S-097: the line backs up or goes away; it is not drawn while the case log or the preferences cannot be read", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await a.data.acgmeCaseStore.update(() => [row("G-AAAA1", "2026-10-01")]);
  const nudge = () => screen("features/log/BackupNudge.tsx", a.data, a.modules);
  const texts = (s: ReturnType<typeof nudge>) => s.draw("BackupNudge").filter((n) => n.type === "Txt").map(textIn);
  // C2.R (S-863 item 14), table procedure: was the two lines alone; they are now one paragraph under the heading "Backup".
  assert.deepEqual(texts(nudge()), ["Backup", `1 case and no full backup made on this phone yet. ${PHONE_BACKUP}`]);
  await press(nudge().draw("BackupNudge"), "Not now");
  assert.deepEqual(texts(nudge()), []);
  at(t, later(31));
  const s = screen("features/log/BackupNudge.tsx", a.data, { ...a.modules, "services/useServiceDay": { useLocalDay: () => "2027-01-22" } });
  assert.deepEqual(texts(s), ["Backup", `1 case and no full backup made on this phone yet. ${PHONE_BACKUP}`]);
  await press(s.draw("BackupNudge"), "Back up Gas");
  assert.ok(a.files["gas-backup.json"].includes("G-AAAA1"));
  assert.deepEqual(texts(s), [`Backup exported. ${BACKUP_NOTE}`]);
  assert.ok(!s.draw("BackupNudge").some((n) => n.type === "Notice"));
  assert.equal(a.prefs().lastBackupAt, later(31).toISOString());
  // One case that cannot be read: said in amber under it.
  const one = await unread(t, "one");
  const left = screen("features/log/BackupNudge.tsx", one.data, { ...one.modules, "services/useServiceDay": { useLocalDay: () => "2027-01-22" } });
  await press(left.draw("BackupNudge"), "Back up Gas");
  assert.deepEqual(left.draw("BackupNudge").filter((n) => n.type === "Notice").map((n) => [n.props.caution, textIn(n)]), [[true, "1 case could not be read and is not in this backup."]]);
  const d = new Disk();
  d.manifest["gas:preferences:v1"] = "{not json";
  const blind = await open(t, d);
  await blind.data.acgmeCaseStore.update(() => [row("G-AAAA1", "2026-10-01")]);
  for (const b of [await unread(t, "whole"), blind])
    assert.deepEqual(screen("features/log/BackupNudge.tsx", b.data, b.modules).draw("BackupNudge"), []);
});

test("S-488: a board and a Siri case held by a restore, then removed, hold no older case; the second backup is the same", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await a.data.caseStore.update(() => [older("old-1"), older("old-2")]);
  await a.data.boardStore.update(() => [planned("G-BRDA2")]);
  await a.data.siriInboxStore.update(() => [spoken("s1")]);
  const file = await a.backUp();
  const b = await open(t);
  await b.choose(file);
  assert.deepEqual(Object.values(b.data.filingStore.snapshot().data).map((s) => s.status === "held" && s.from), ["waiting", "waiting"]);
  await b.data.boardStore.update(() => []);
  await b.data.siriInboxStore.update(() => []);
  assert.equal(JSON.parse(await b.backUp()).gone && Object.keys(JSON.parse(await b.backUp()).gone).length, 0);
  const offered = olderLog(b.data);
  assert.equal(offered.offer(), "Bring 2 older cases in");
  await offered.bring();
  const { data: log } = b.data.acgmeCaseStore.snapshot();
  assert.deepEqual(log.map((c) => b.data.filingStore.snapshot().data[c.caseId]), [undefined, undefined]);
});

test("S-488 (D-13): an older case brought in, then a later backup that only has the receipt of its deleted copy: it is held", async (t) => {
  const b = await open(t);
  const here = row("G-HERE2", "2026-03-14", { legacyId: "old-1" } as Partial<AcgmeCase>);
  const binned = row("G-TRSH2", "2026-03-15", { legacyId: "old-2" } as Partial<AcgmeCase>);
  await b.data.acgmeCaseStore.update(() => [here, row("G-KEPT2")]);
  await b.data.trashStore.update(() => [{ case: binned, deletedAt: NOW.toISOString() }]);
  const a = await open(t);
  await a.data.filingStore.update(() => ({ "G-SENT2": filed("M-1") }));
  const file = await a.backUp();
  await b.choose(file);
  const states = b.data.filingStore.snapshot().data;
  assert.ok(isBroughtAgain(states[here.caseId]));
  assert.ok(isBroughtAgain(states[binned.caseId]), "in Trash too: it can be restored");
  assert.equal(states["G-KEPT2"], undefined, "not an older case");
  // Answered, and the same file again: nothing new, so the answer stays.
  await b.data.filingStore.update((v) => ({ ...v, [here.caseId]: { status: "ready" } }));
  await b.choose(file);
  assert.equal(b.data.filingStore.snapshot().data[here.caseId].status, "ready");
});

test("S-488 (D-13): an older case sent and then deleted is held when a new phone brings it in from the backup", async (t) => {
  for (const state of [submitted, filed("M-1"), byWord])
    for (const purged of [true, false]) {
      const what = `${state.status}, ${purged ? "purged" : "in Trash"}`;
      const { data, backUp } = await open(t);
      await data.caseStore.update(() => [older("old-1")]);
      const sent = row("G-SENT2", "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>);
      await data.acgmeCaseStore.update(() => [sent, row("G-KEPT2")]);
      await data.filingStore.update(() => ({ [sent.caseId]: state }));
      await deleteLogged(data.caseRecords, sent, NOW, data.maybeSent);
      if (purged) await data.trashStore.update(() => []);
      const text = await backUp();
      const b = await open(t);
      await b.choose(text);
      await b.choose(text);
      assert.deepEqual(b.data.filingStore.snapshot().data[sent.caseId], state, what);
      const offered = olderLog(b.data);
      assert.equal(offered.offer(), "Bring 1 older case in");
      await offered.bring();
      const back = b.data.acgmeCaseStore.snapshot().data.find((c) => c.legacyId === "old-1")!;
      assert.ok(isBroughtAgain(b.data.filingStore.snapshot().data[back.caseId]), what);
      // Backed up again, the hold still says why.
      const c = await open(t);
      await c.choose(await b.backUp());
      assert.ok(isBroughtAgain(c.data.filingStore.snapshot().data[back.caseId]), `${what}, second backup`);
    }
});

test("S-360 (T23): the file has no remembered spellings, and Gas says so when there are any", async (t) => {
  const a = await open(t);
  await a.data.acgmeCaseStore.update(() => [row("G-22222")]);
  await a.backUp();
  assert.ok(!a.said().join(" ").includes("ACGME spellings"), "nothing is said while there are none");
  await a.data.acgmeSpellingStore.update(() => [{ field: "attending", gas: "Mike Jones", acgme: "Jones, Michael" }]);
  assert.doesNotMatch(await a.backUp(), /Mike Jones|Jones, Michael/);
  assert.match(a.said().join(" "), /Backup exported\. The ACGME spellings Gas remembers are not in this backup\./);
});

test("S-533: remembered spellings that cannot be read are named as left out too", async (t) => {
  const disk = new Disk();
  const a = await open(t, disk);
  await a.data.acgmeCaseStore.update(() => [row("G-22222")]);
  await a.data.acgmeSpellingStore.update(() => [{ field: "attending", gas: "Mike Jones", acgme: "Jones, Michael" }]);
  await a.raw.setItem(a.data.acgmeSpellingStore.key, "{damaged");
  const b = await open(t, disk);
  assert.ok(b.data.acgmeSpellingStore.snapshot().error);
  await b.backUp();
  assert.match(b.said().join(" "), /Backup exported\. The ACGME spellings Gas remembers are not in this backup\./);
});

test("S-548, S-962: Gas says the phone's own backup has its cases, and that is what this build tells the storage library", async (t) => {
  const a = await open(t);
  assert.ok(a.said(a.about, "Txt").some((x) => x.startsWith(PHONE_BACKUP) && /Before you change phones/.test(x)));
  assert.ok(a.said(a.about, "Txt").some((x) => /not encrypted storage/.test(x) && x.includes(PHONE_BACKUP) && !/Device backups/.test(x)));
  // S-962 (D-152), table procedure: was "leave your cases out" with no key in app.json. The library's own default leaves them
  // out, so the words are true only while app.json holds the key as false, and nothing else sets it.
  const ios = readFileSync("node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm", "utf8");
  assert.match(ios, /if \(isExcludedFromBackup == nil\) \{[^}]*isExcludedFromBackup = @YES;/);
  assert.equal(JSON.parse(readFileSync("app.json", "utf8")).expo.ios.infoPlist.RCTAsyncStorageExcludeFromBackup, false);
  assert.doesNotMatch(readFileSync("app.config.ts", "utf8"), /RCTAsyncStorageExcludeFromBackup/);
});
