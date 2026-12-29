/**
 * S-394, S-395, S-481, S-490, S-501, S-638, S-639: the last ends of Trash and the backups, of the first open after
 * v1.0.0, of the words of Erase, and of the list import's columns. Real screens over real stores. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DELETE_ACCOUNT } from "../content/account";
import { readCaseList } from "../content/acgme/caseImport";
import { type AcgmeCase, asGiven } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import { isHeld } from "../content/acgme/filingStatus";
import { NOT_COPIED, OLDER_NOT_ADDED, OLDER_UNREAD } from "../content/storeHealth";
import * as logListsModel from "../features/log/logListsModel";
import { deleteLogged, restoreLogged } from "../services/logTrash";
// Made by the build before these fixes (43b6f6cb): each file, and what that build restored from it on a new phone.
import old from "./fixtures/backups-old-gas.json";
import { bin, later, NOW, page, row } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";

const A = "G-AAAA2";
const B = "G-BBBB2";
const DAY = "2026-12-22";
const IMPORT = { "features/QuickLog": { localDate: () => DAY }, "features/log/logListsModel": logListsModel, "features/log/DatesQuestion": DRAWN };
/** The instant the build before made its results (tests/fixtures/backups-old-gas.json, exportedAt), the same in every time zone. */
const RECORDED = new Date("2026-12-22T20:00:00.000Z");
const at = (t: TestContext, now: Date) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now });
};
/** One launch of the app over a disk, with its Data page. */
async function open(t: TestContext, disk = new Disk(), raw = new IosStorage(disk)) {
  const { data } = appStores(t, disk, raw);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const files: Record<string, string> = {};
  const about = screen("app/(tabs)/today/about.tsx", data, {
    "services/export": { exportText: async (name: string, text: string) => ((files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text), true) },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "services/useServiceDay": { useLocalDay: () => DAY },
  });
  return {
    data, raw, about, files,
    backUp: async () => {
      await press(about.draw(), "Back up Gas");
      return files["gas-backup.json"];
    },
    restore: async (text: string) => {
      about.draw().find((n) => n.props.label === "Backup JSON")!.props.onChange(text);
      await press(about.draw(), "Check and restore");
      return about.draw().filter((n) => n.type === "Notice").map(textIn).at(-1)!;
    },
    lists: () => ({
      log: data.acgmeCaseStore.snapshot().data,
      pages: data.workspaceStore.snapshot().data,
      trash: data.trashStore.snapshot().data,
      filing: data.filingStore.snapshot().data,
      templates: data.templateStore.snapshot().data,
      rotations: data.rotationStore.snapshot().data,
      targets: data.targetStore.snapshot().data,
    }),
  };
}
type App = Awaited<ReturnType<typeof open>>;
const listed = (a: App) => ({ log: a.lists().log.map((c) => c.caseId), pages: a.lists().pages.map((c) => c.id) });
const where = (a: App) => ({ log: a.lists().log.map((c) => c.caseId), trash: a.lists().trash.map((x) => x.case.caseId) });

test("a backup file made by the build before restores exactly as that build restored it, and a second time adds nothing", async (t) => {
  for (const [name, { file, said, restored }] of Object.entries(old)) {
    at(t, RECORDED);
    const a = await open(t);
    assert.equal(await a.restore(JSON.stringify(file)), said, name);
    assert.deepEqual(JSON.parse(JSON.stringify(a.lists())), restored, name);
    await a.restore(JSON.stringify(file));
    assert.deepEqual(JSON.parse(JSON.stringify(a.lists())), restored, `${name}, twice`);
  }
});

test("S-394: a restored backup leaves a deleted case in Trash, where it can still be restored, and its log entry is not there twice", async (t) => {
  at(t, NOW);
  const a = await open(t);
  await a.data.acgmeCaseStore.update(() => [row(A), row(B)]);
  const file = await a.backUp();
  await deleteLogged(a.data.caseRecords, a.lists().log[0], NOW);
  assert.match(await a.restore(file), /added 0, already here 1, in your Trash 1/);
  assert.deepEqual(where(a), { log: [B], trash: [A] });
  // The rest of the row: restored and edited, it can be deleted again.
  await restoreLogged(a.data.caseRecords, a.lists().trash[0], NOW);
  await a.data.acgmeCaseStore.update((v) => v.map((c) => ({ ...c, attending: "Attending C" })));
  await deleteLogged(a.data.caseRecords, a.lists().log.find((c) => c.caseId === A)!, NOW);
  assert.deepEqual(where(a), { log: [B], trash: [A] });
});

test("S-481: a Trash entry past its 30 days holds back neither a backup nor a list, before the Log tab is opened", async (t) => {
  for (const [days, back] of [[29, false], [31, true]] as const) {
    at(t, NOW);
    const a = await open(t);
    await a.data.acgmeCaseStore.update(() => [row(A)]);
    const file = await a.backUp();
    await a.data.acgmeCaseStore.update(() => []);
    await a.data.trashStore.update(() => [bin(A)]);
    at(t, later(days));
    const said = await a.restore(file);
    assert.match(said, back ? /added 1, already here 0\./ : /added 0, already here 0, in your Trash 1/, `${days} days`);
    assert.deepEqual(where(a), back ? { log: [A], trash: [] } : { log: [], trash: [A] }, `${days} days`);
    // D-13: the file cannot say whether it was sent to ACGME since, so a case that comes back is held, as on a new phone.
    assert.equal(isHeld(a.lists().filing[A]), back, `${days} days`);
  }
});

test("S-481: the page of a case whose Trash entry is past its 30 days comes back with a plans backup", async (t) => {
  for (const [days, back] of [[29, false], [31, true]] as const) {
    at(t, NOW);
    const a = await open(t);
    await a.data.workspaceStore.update(() => [page("p1", A, false)]);
    await press(a.about.draw(), "Export plans and checklists (JSON)");
    await a.data.workspaceStore.update(() => []);
    await a.data.trashStore.update(() => [bin(A)]);
    at(t, later(days));
    await a.restore(a.files["gas-plans-and-checklists.json"]);
    assert.equal(where(a).trash.length, back ? 0 : 1, `${days} days`);
    // Its page is an ordinary one again; one still in Trash says that its log entry was deleted.
    const [c] = a.lists().pages;
    assert.deepEqual([c.id, /deleted from the case log/.test(JSON.stringify(c.history)), isHeld(a.lists().filing[A])], ["p1", !back, back], `${days} days`);
  }
});

test("S-481: the CSV import adds a case whose Trash entry is past its 30 days", async (t) => {
  for (const [days, title] of [[29, undefined], [31, "Add 1: not on ACGME"]] as const) {
    at(t, later(days));
    const a = await open(t);
    const { data } = a;
    await data.trashStore.update(() => [bin(A)]);
    const s = screen("features/CaseImport.tsx", data, IMPORT);
    s.draw().find((n) => n.type === "Field")!.props.onChange(acgmeCasesCsv([row(A)]));
    await press(s.draw(), "Read the list");
    s.draw().find((n) => n.type === "OnAcgmeQuestion")?.props.onAnswer("No");
    const add = s.draw().find((n) => n.type === "AsyncButton" && /^Add \d/.test(n.props.title));
    assert.equal(add?.props.title, title, `${days} days`);
    if (add) await press(s.draw(), title!);
    assert.deepEqual(where(a), add ? { log: [A], trash: [] } : { log: [], trash: [A] }, `${days} days`);
  }
});

const V1 = "anesthesia_case_logs";
const v1Phone = async (text: string) => {
  const s = new IosStorage();
  await s.setItem(V1, text);
  return s.disk;
};
const v1Case = JSON.stringify([{ id: "v1-1", date: "2025-03-04", patientAge: 40, asaClass: 2, isEmergency: false, procedureType: "Synthetic hernia repair", notes: "" }]);
/** The older log of a backup made on a phone that had this one case in v1.0.0. */
const olderOf = async (t: TestContext, id: string) => (await open(t, await v1Phone(v1Case.replace("v1-1", id)))).data.caseStore.snapshot().data;
const recovery = (a: App) => screen("features/Recovery.tsx", a.data).draw().filter((n) => n.type === "Button").map((n) => n.props.title as string);
const RESET = "Reset v1 case log";
const health = (a: App) => screen("features/StoreHealth.tsx", a.data).draw("StoreHealth").filter((n) => n.type === "Notice").map(textIn).join(" ");

test("S-490: a full phone at the first open after v1.0.0 shows the older cases, says they are not saved, and offers no Reset", async (t) => {
  at(t, NOW);
  const disk = await v1Phone(v1Case);
  let full = true;
  const refusing = () => new IosStorage(disk, Infinity, () => full);
  const a = await open(t, disk, refusing());
  const older = () => a.data.caseStore.snapshot();
  assert.deepEqual([older().data.map((c) => c.id), older().error], [["v1-1"], null]);
  assert.equal(health(a), NOT_COPIED);
  assert.ok(!recovery(a).includes(RESET));
  await assert.rejects(a.data.caseStore.startFresh(), { message: NOT_COPIED });
  assert.ok(recovery(a).includes("Reset preferences"), "only that one is left out");

  // Still full at the next open: the same, and nothing is lost or doubled.
  const again = await open(t, disk, refusing());
  assert.deepEqual([again.data.caseStore.snapshot().data.length, health(again)], [1, NOT_COPIED]);

  // Space again: the next open copies them, and Reset is offered.
  full = false;
  const b = await open(t, disk, refusing());
  assert.deepEqual([b.data.caseStore.snapshot().data.length, health(b), recovery(b).includes(RESET)], [1, "", true]);
  assert.ok(await b.raw.getItem(b.data.caseStore.key));
  assert.equal(await b.raw.getItem(V1), v1Case, "v1.0.0's own data stays as it was");
});

test("S-490: a change saved after the refused copy saves the older cases with it", async (t) => {
  at(t, NOW);
  const disk = await v1Phone(v1Case);
  let full = true;
  const a = await open(t, disk, new IosStorage(disk, Infinity, () => full));
  const note = () => a.data.caseStore.update((v) => v.map((c) => ({ ...c, note: "synthetic" })));
  await assert.rejects(note(), /did not save the change/);
  assert.deepEqual([a.data.caseStore.snapshot().data[0].note, recovery(a).includes(RESET)], ["", false]);
  full = false;
  await note();
  assert.ok(recovery(a).includes(RESET));
  const b = await open(t, disk);
  assert.deepEqual(b.data.caseStore.snapshot().data.map((c) => [c.id, c.note]), [["v1-1", "synthetic"]]);
});

test("S-490: older cases that cannot be read are not hidden by a Reset either; with none to bring over a full phone says nothing", async (t) => {
  at(t, NOW);
  const damaged = await open(t, await v1Phone("[{]"));
  assert.ok(damaged.data.caseStore.snapshot().error);
  assert.ok(!recovery(damaged).includes(RESET));
  const empty = new Disk();
  const a = await open(t, empty, new IosStorage(empty, Infinity, () => true));
  assert.deepEqual([a.data.caseStore.snapshot().error, health(a), recovery(a).includes(RESET)], [null, "", true]);
});

test("S-490: a full backup is restored on a phone whose v1.0.0 cases cannot be read, and says that its older log is not", async (t) => {
  at(t, RECORDED);
  const file = { ...old.full.file, olderCases: await olderOf(t, "v1-2") };
  const said = old.full.said.replace(" Case templates", ` ${OLDER_NOT_ADDED(1)} Case templates`);
  for (const text of ["[{]", "{}", "null", JSON.stringify([...JSON.parse(v1Case), { id: 7 }])]) {
    at(t, RECORDED);
    const a = await open(t, await v1Phone(text));
    assert.ok(a.data.caseStore.snapshot().error, text);
    assert.equal(await a.restore(JSON.stringify(file)), said, text);
    assert.deepEqual(JSON.parse(JSON.stringify(a.lists())), old.full.restored, text);
    // The unread data is as it was, not hidden by a Reset nor by a change, and the words name no way out that is not there.
    assert.equal(await a.raw.getItem(V1), text);
    assert.equal(await a.raw.getItem(a.data.caseStore.key), null);
    assert.ok(!recovery(a).includes(RESET));
    for (const change of [a.data.caseStore.startFresh(), a.data.caseStore.update((v) => v)]) await assert.rejects(change, { message: OLDER_UNREAD });
    assert.equal(health(a), OLDER_UNREAD);
  }
});

test("S-490: after one failed read of the v1.0.0 cases they are shown at the next open, and the same backup then adds its older log", async (t) => {
  at(t, NOW);
  const file = JSON.stringify({ ...old.full.file, olderCases: await olderOf(t, "v1-2") });
  const disk = await v1Phone(v1Case);
  const raw = new IosStorage(disk);
  const getItem = raw.getItem.bind(raw);
  raw.getItem = async (key: string) => {
    if (key === V1) throw Error("synthetic read error");
    return getItem(key);
  };
  const a = await open(t, disk, raw);
  assert.ok((await a.restore(file)).includes(OLDER_NOT_ADDED(1)));
  const b = await open(t, disk);
  assert.deepEqual(b.data.caseStore.snapshot().data.map((c) => c.id), ["v1-1"]);
  const { log, pages } = listed(b);
  assert.match(await b.restore(file), /Older log: added 1\./);
  assert.deepEqual(listed(b), { log, pages }, "nothing else is added twice");
  assert.deepEqual(b.data.caseStore.snapshot().data.map((c) => c.id), ["v1-1", "v1-2"]);
});

test("S-395: the Data page says which backup holds the templates, rotations and targets, above the files that do not", async (t) => {
  at(t, NOW);
  const a = await open(t);
  const lines = a.about.draw().map((n) => (n.type === "Txt" ? textIn(n).replace(/\s+/g, " ").trim() : (n.props.title ?? "")));
  const said = lines.indexOf("Each file below holds only a part. Your case templates, rotations and case targets are only in Back up Gas.");
  assert.ok(said > lines.indexOf("Back up Gas"));
  for (const file of ["Export case backup (JSON)", "Export plans and checklists (JSON)"]) assert.ok(lines.indexOf(file) > said, file);
  // What the line says is so: the file of the build before brought all three to a new phone.
  const { templates, rotations, targets } = old.full.restored;
  assert.deepEqual([templates.length, rotations.length, targets], [1, 1, { cesarean: 60 }]);
  assert.deepEqual([old.plans.restored.templates, old.plans.restored.rotations], [[], []]);
});

test("S-501: Erase names what stays, before it is confirmed and when it is done", async (t) => {
  at(t, NOW);
  const { data } = await open(t);
  const s = screen("app/account.tsx", data, {
    "services/supabase": { supabase: () => ({}), keychain: () => null },
    "features/useAccount": { useAccount: () => ({ email: "resident@example.com", loaded: true }) },
  });
  const said = () => s.draw().filter((n) => n.type === "Txt").map(textIn);
  await press(s.draw(), DELETE_ACCOUNT.open);
  assert.ok(!said().includes(DELETE_ACCOUNT.eraseLeaves), "without Erase nothing is erased, so nothing is named");
  s.draw().find((n) => n.type === "Check")!.props.onPress();
  assert.ok(said().includes(DELETE_ACCOUNT.eraseLeaves));
  for (const text of [DELETE_ACCOUNT.eraseLeaves, DELETE_ACCOUNT.doneErased]) assert.match(text, /ACGME's page.*delete the Gas app from this phone/);
  for (const text of [DELETE_ACCOUNT.eraseChoice, DELETE_ACCOUNT.doneErased]) assert.doesNotMatch(text, /everything/);
});

const LAST = { yearInProgram: 2 as const, site: "Last site", attending: "Last attending", today: DAY };
const read = (head: string, ...lines: string[]) =>
  readCaseList([`Date,Procedure,${head}`, ...lines.map((l) => `2026-12-01,TKA,${l}`)].join("\n"), [], LAST).rows;
/** What each row gave, as its card shows it: "" is owed. */
const given = (rows: ReturnType<typeof read>) => rows.map((r) => asGiven({ ...r.draft, ...r.blank } as AcgmeCase) as Extract<AcgmeCase, { kind: "procedure" }>);
const ages = (head: string, ...lines: string[]) => given(read(head, ...lines)).map((c) => c.ageBand || "owed");
const INFANT = "3 months to <3 years";
const ADULT = "12 to <65 years";

test("S-638: a column of units is read wherever it stands and under the headers lists have", () => {
  for (const unit of ["Units", "Unit", "UOM", "Mo/Yr", "M/Y", "Months/Years", "Y/M", "Measure", "Period"]) {
    assert.deepEqual(ages(`Age,${unit}`, "8,months", "45,years"), [INFANT, ADULT], `Age,${unit}`);
    assert.deepEqual(ages(`Age,Sex,${unit}`, "8,M,months", "45,F,years"), [INFANT, ADULT], `Age,Sex,${unit}`);
    assert.deepEqual(ages(`${unit},Sex,Age`, "months,M,8", "years,F,45"), [INFANT, ADULT], `${unit},Sex,Age`);
  }
});

test("S-638: units of blood, of a stay or of another number leave an adult an adult, or the age owed", () => {
  assert.deepEqual(ages("Age,Sex,Units", "45,M,2"), [ADULT], "blood");
  for (const stay of ["LOS", "Length of stay", "Hospital stay", "Duration"]) assert.deepEqual(ages(`Age,${stay},Units`, "45,3,days", "50,2,weeks"), [ADULT, ADULT], stay);
  // The number may be the units' own: never an adult from "45 months", nor an infant in years.
  assert.deepEqual(ages("Age,Weight,Units", "8,9,months"), ["owed"]);
  assert.deepEqual(ages("Age,Sex,LOS units", "45,M,days"), [ADULT]);
  assert.deepEqual(ages("Age,Sex,Period", "45,M,Day", "50,F,Night"), [ADULT, ADULT], "a shift");
  assert.deepEqual(ages("Age,Sex,Unit", "45,M,4 West"), [ADULT], "a ward");
});

test("S-638: a shift, a ward or a word that can be one is not the ages' unit", () => {
  // Beside another word the column is no unit at all.
  for (const [head, one, two] of [["Period", "Days", "Nights"], ["Unit", "Days", "Nights"], ["Unit", "M", "PACU"], ["", "Days", "Nights"], ["Measure", "M", "F"]]) {
    assert.deepEqual(ages(`Age,Sex,${head}`, `45,M,${one}`, `50,F,${two}`), [ADULT, ADULT], `Age,Sex,${head} ${one}`);
    assert.deepEqual(ages(`${head},Sex,Age`, `${one},M,45`, `${two},F,50`), [ADULT, ADULT], `${head},Sex,Age ${one}`);
  }
  assert.deepEqual(ages("Age,Period", "45,Days", "50,Nights"), [ADULT, ADULT]);
  assert.deepEqual(ages("Age,Weight,", "45,70,M", "50,80,M"), [ADULT, ADULT], "a sex under no header");
  // Alone in its column it can be either, so the age is asked for.
  for (const [head, ...cells] of [["Period", "Days", "Days"], ["Period", "D", "D"], ["Measure", "M", "M"], ["Period", "Days", "Nights", "Week"]]) {
    const rows = cells.map((x) => `45,${x}`);
    assert.deepEqual(ages(`Age,${head}`, ...rows), rows.map(() => "owed"), `Age,${head} ${cells}`);
  }
  for (const [head, one, two] of [["Unit", "M", "W"], ["Period", "Days", "Days"]])
    assert.deepEqual(ages(`Age,Sex,${head}`, `45,M,${one}`, `50,F,${two}`), ["owed", "owed"], `Age,Sex,${head} ${one}`);
  // The written-out unit is found past such a column.
  assert.deepEqual(ages("Age,Period,Units", "8,Days,months", "45,Days,years"), [INFANT, ADULT]);
});

test("S-638: units that another number of the list can have leave the age owed or an adult's", () => {
  for (const [head, row] of [
    ["Gestational age", "30,39,weeks"], ["Gestational age (weeks)", "30,39,weeks"], ["GA", "30,39+2,weeks"], ["GA", "30,38 1/7,weeks"],
    ["Inpatient", "45,3-4,days"], ["Inpatient", "45,~3,days"], ["Admitted for", "45,3 or 4,days"], ["Patient days", "45,3,days"], ["Bed days", "45,3,days"], ["Surgery interval", "45,6,weeks"],
  ]) {
    assert.deepEqual(ages(`Age,${head},Units`, row), ["owed"], `${head}: ${row}`);
    const [age, n, unit] = row.split(",");
    assert.deepEqual(ages(`Age,${head},Sex,Units`, `${age},${n},F,${unit}`), ["owed"], `${head} apart: ${row}`);
    assert.deepEqual(ages(`${head},Units,Age`, `${n},${unit},${age}`), ["owed"], `${head} before: ${row}`);
  }
  assert.deepEqual(ages("Age,Baby age,Units", "30,3,days"), ["owed"]);
  for (const stay of ["Hospital stay", "LOS"])
    for (const n of ["3", "3-4", "about 3"]) {
      assert.deepEqual(ages(`Age,${stay},Units`, `45,${n},days`), [ADULT], `${stay} ${n}`);
      assert.deepEqual(ages(`Age,${stay},Sex,Units`, `45,${n},M,days`), ["owed"], `${stay} ${n} apart`);
    }
  // Between the stay and the age they can be of either, and minutes are the units of a time, not months.
  assert.deepEqual(ages("LOS,Units,Age", "3,months,8", "3,days,45"), ["owed", "owed"]);
  assert.deepEqual(ages("Age,Anesthesia time,Units", "8,90,months"), ["owed"]);
  // What cannot be months or days does not stand in the way: a clock, a day, a code, a patient's number.
  for (const [head, x] of [["Start time", "07:30"], ["Start time", "0730"], ["Date added", "2026-12-02"], ["CPT", "27447"], ["MRN", "12"], ["Room", "4"]]) {
    assert.deepEqual(ages(`Age,${head},Units`, `8,${x},months`, `45,${x},years`), [INFANT, ADULT], head);
    assert.deepEqual(ages(`${head},Units,Age`, `${x},months,8`), [INFANT], `${head} before`);
  }
});

test("S-639: a column of another place or an earlier operation leaves its field owed when it is the only one", () => {
  for (const head of ["PACU Location", "Discharge Location", "Transfer Hospital", "Transferring Facility", "Last Hospital", "Recovery Location"])
    assert.equal(given(read(`Age,${head}`, "45,Main OR"))[0].site, "", head);
  for (const head of ["Last Surgery", "Procedure History", "Surgery Hx"]) {
    const { rows } = readCaseList(`Date,Age,${head},Site\n2026-12-01,45,Lap chole,Main OR`, [], LAST);
    assert.equal(given(rows)[0].procedure ?? "", "", head);
  }
  // The case's own column beside one is still read.
  assert.equal(given(read("Age,PACU Location,Location", "45,PACU 2,Main OR"))[0].site, "Main OR");
  assert.equal(given(read("Age,Home Hospital", "45,Main OR"))[0].site, "Main OR");
});

test("S-639: a card whose age band is owed says so", async (t) => {
  at(t, NOW);
  const { data } = await open(t);
  const s = screen("features/CaseImport.tsx", data, IMPORT);
  s.draw().find((n) => n.type === "Field")!.props.onChange("Date,Age,Procedure,Anesthesia,ASA,Site,Attending\n2026-12-01,,TKA,General,2,Main OR,Attending B\n2026-12-02,45,TKA,General,2,Main OR,Attending B");
  await press(s.draw(), "Read the list");
  const [, owed, whole] = s.draw().filter((n) => n.type === "Card").map(textIn);
  assert.match(owed, /Tue 1 Dec · age band to set · ASA 2/);
  assert.doesNotMatch(whole, /to set/);
});
