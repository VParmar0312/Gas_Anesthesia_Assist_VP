/**
 * ADR-007 (S-347): what the screens do with the case records: Recovery's questions and actions, the notices, the line on
 * the crisis pages, the backups, the raw export, Case done and the launch. Each screen's own code runs over the app's
 * own stores (tests/helpers/screen.ts). Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { MARKER, previousKey, recordKey } from "../content/storedCase";
import { filed, launch, NOW, oldPhone, page, row } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, nodes, press, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";

const G = (i: number) => `G-${String(i).padStart(5, "0")}`;
const turns = async (n = 12) => {
  for (let i = 0; i < n; i++) await new Promise<void>((r) => setImmediate(r));
};
/** `n` filed cases, each with a previous copy; those in `damaged` fail the check, those in `lost` have nothing to read. */
async function phone(n: number, damaged: number[] = [], lost: number[] = []): Promise<Disk> {
  const a = await launch(new Disk());
  await a.log.update(() => Array.from({ length: n }, (_, i) => row(G(i + 1))));
  await a.filing.update(() => Object.fromEntries(Array.from({ length: n }, (_, i) => [G(i + 1), filed()])));
  const d = a.disk;
  // Written by every phone's first launch.
  d.manifest["gas:cases:v1"] = '{"version":1,"data":[]}';
  for (const i of damaged) d.files.set(recordKey(i), JSON.stringify({ ...JSON.parse(d.files.get(recordKey(i))!), version: 9 }).padEnd(1200));
  for (const i of lost) for (const k of [recordKey(i), previousKey(i)]) d.bad.add(k);
  return d;
}
async function open(t: TestContext, d: Disk, raw?: IosStorage) {
  const app = appStores(t, d, raw);
  await Promise.all(app.data.allStores.map(({ store }) => store.load()));
  return app;
}
type Tree = ReturnType<typeof nodes>;
const titles = (tree: Tree) => tree.map((n) => n.props.title).filter(Boolean);
const said = (tree: Tree) => tree.filter((n) => n.type === "Notice").map((n) => textIn(n).replace(/\s+/g, " ").trim());

test("S-347: Recovery: the question, its red Confirm and the answer are under the case they are about, and Remove removes it", async (t) => {
  const d = await phone(4, [1, 3]);
  const { data } = await open(t, d);
  const s = screen("features/Recovery.tsx", data);
  const first = s.draw();
  assert.deepEqual(titles(first).slice(0, 6), [
    "Recover or reset a local store",
    `Restore ${G(1)}`,
    `Remove ${G(1)}`,
    `Restore ${G(3)}`,
    `Remove ${G(3)}`,
    "Remove all 2",
  ]);
  assert.deepEqual(said(first), []);
  press(first, `Remove ${G(1)}`);
  const asked = s.draw();
  const under = (tree: Tree, title: string) => titles(tree).slice(titles(tree).indexOf(title) + 1, titles(tree).indexOf(title) + 3);
  assert.deepEqual(under(asked, `Remove ${G(1)}`), ["Confirm recovery action", "Cancel"]);
  assert.deepEqual(said(asked), [`Remove ${G(1)} from Gas? It could not be read. What is left of it stays in the raw export for at least 30 days.`]);
  assert.equal(asked.find((n) => n.type === "Notice")!.props.caution, true);
  assert.equal(button(asked, "Confirm recovery action").danger, true);
  await press(asked, "Confirm recovery action");
  assert.deepEqual(data.caseRecords.problems().unread.map((u) => u.n), [3]);
  // "Removed." stands where the case was: above the next one.
  const done = s.draw();
  assert.deepEqual(said(done), ["Removed."]);
  const at = done.findIndex((n) => n.type === "Notice");
  assert.ok(at < done.findIndex((n) => n.props.title === `Restore ${G(3)}`));
  assert.ok(!titles(done).includes("Confirm recovery action"));
  assert.deepEqual((await launch(d)).named(), [3]);
});

test("S-347: Recovery: Restore brings the case back, and its Confirm is not red; a refused Remove keeps its question", async (t) => {
  const d = await phone(3, [1, 2]);
  let full = false;
  const { data } = await open(t, d, new IosStorage(d, Infinity, () => full));
  const s = screen("features/Recovery.tsx", data);
  press(s.draw(), `Restore ${G(1)}`);
  const asked = s.draw();
  assert.match(said(asked)[0], /^Restore G-00001 as it was before its last change\?/);
  assert.ok(!button(asked, "Confirm recovery action").danger);
  await press(asked, "Confirm recovery action");
  assert.deepEqual(said(s.draw()), [`Restore ${G(1)} completed.`]);
  assert.deepEqual([data.acgmeCaseStore.snapshot().data.map((c) => c.caseId), data.caseRecords.problems().unread.map((u) => u.n)], [[G(1), G(3)], [2]]);
  press(s.draw(), `Remove ${G(2)}`);
  full = true;
  await assert.rejects(async () => press(s.draw(), "Confirm recovery action"));
  assert.match(said(s.draw())[0], /^Remove G-00002 from Gas\?/);
  assert.deepEqual(data.caseRecords.problems().unread.map((u) => u.n), [2]);
  press(s.draw(), "Cancel");
  assert.deepEqual(said(s.draw()), []);
});

test("S-347 (D-13): Recovery: the Remove question names the day up to which new cases are held", async (t) => {
  const { data } = await open(t, await phone(3, [1], [2]));
  const s = screen("features/Recovery.tsx", data);
  press(s.draw(), "Remove the case that could not be read");
  assert.match(said(s.draw())[0], /This cannot be undone\. Gas will also ask you to check your ACGME list before you file a case you add from now on that is dated .+ 20\d\d or earlier\.$/);
  press(s.draw(), `Remove ${G(1)}`);
  assert.doesNotMatch(said(s.draw())[0], /ACGME/, "its label is known");
  press(s.draw(), "Remove all 2");
  const all = s.draw();
  assert.match(said(all)[0], /^Remove the 2 cases .*dated .+ 20\d\d or earlier\.$/);
  assert.ok(titles(all).indexOf("Confirm recovery action") === titles(all).indexOf("Remove all 2") + 1);
  await press(all, "Confirm recovery action");
  assert.deepEqual([said(s.draw()), data.caseRecords.problems().unread.length], [["Removed."], 0]);
});

const LISTS = ["case log", "cases", "deleted cases", "ACGME filing status"];

test("S-347 (§6.2): when no case can be read, the notice and Recovery say what is true, and no button is offered that can only fail", async (t) => {
  const d = await phone(3);
  d.manifest[MARKER] = "{not json";
  const { data } = await open(t, d);
  const s = screen("features/Recovery.tsx", data).draw();
  const text = "Gas could not read your cases, so it shows none and saves no new ones. They are kept as they were. Export the raw data in Preferences & data, then close Gas and open it again, or update it.";
  assert.deepEqual(said(screen("features/StoreHealth.tsx", data).draw("StoreHealth")), [text]);
  assert.deepEqual(said(s), [text], "in a notice, apart from the help text");
  for (const list of LISTS) assert.ok(!titles(s).includes(`Reset ${list}`) && !titles(s).includes(`Restore previous ${list}`), list);
  // Start a case says the same.
  assert.match(
    fileText("features/capture/CaptureSheet.tsx"),
    /caseProblems\.tooMany \|\| caseProblems\.closed \? storageText\(notRead, caseProblems\) : storeProblemText\(notRead\);/,
  );
  // Each one that is offered works.
  assert.ok(titles(s).includes("Reset preferences"));
  await data.preferencesStore.startFresh();
  await assert.rejects(data.acgmeCaseStore.startFresh(), { message: "Gas could not read your cases. Nothing was saved." });

  const many = await open(t, await phone(42, Array.from({ length: 41 }, (_, i) => i + 1)));
  const r = screen("features/Recovery.tsx", many.data);
  assert.deepEqual(titles(r.draw()).filter((x) => /^(Reset|Restore)/.test(x)), []);
  assert.match(said(screen("features/StoreHealth.tsx", many.data).draw("StoreHealth"))[0], /^Gas could not read 41 of your cases, .* remove the 41 cases under Recover or reset a local store\.$/);
  // The way out the notice names comes first, before the 40 cases, and its question is under it.
  assert.deepEqual(titles(r.draw()).slice(0, 3), ["Recover or reset a local store", "Remove all 41", `Remove ${G(1)}`]);
  assert.match(said(r.draw())[0], /^Gas could not read 41 of your cases/);
  press(r.draw(), "Remove all 41");
  assert.deepEqual(titles(r.draw()).slice(1, 4), ["Remove all 41", "Confirm recovery action", "Cancel"]);
  press(r.draw(), "Cancel");
  // A change refused meanwhile is not said to need more room on the phone.
  await assert.rejects(many.data.preferencesStore.update((p) => ({ ...p, haptics: "off" })));
  assert.equal(said(screen("features/StoreHealth.tsx", many.data).draw("StoreHealth")).length, 1);
  press(r.draw(), `Remove ${G(1)}`);
  await press(r.draw(), "Confirm recovery action");
  assert.ok(titles(r.draw()).includes("Reset case log"), "the store is open again");
  await assert.doesNotReject(many.data.preferencesStore.startFresh());
});

test("S-347: the notice on Today and Log names a case that could not be read; the lists on records have no previous copy to offer", async (t) => {
  const { data } = await open(t, await phone(2, [1]));
  const tree = screen("features/StoreHealth.tsx", data).draw("StoreHealth");
  assert.deepEqual(said(tree), [`1 case could not be read: ${G(1)}. Your other cases are fine.`]);
  assert.ok(titles(tree).includes("Open storage recovery"));
  const s = titles(screen("features/Recovery.tsx", data).draw());
  assert.deepEqual([s.includes("Restore previous case log"), s.includes("Reset case log"), s.includes("Restore previous preferences")], [false, true, true]);
});

test("S-347: Recovery says in a notice when the cases were not moved, or an older version changed them", async (t) => {
  const { data } = await open(t, await phone(1));
  const s = screen("features/Recovery.tsx", data, {
    "services/data": { ...data, useCaseProblems: () => ({ ...data.caseRecords.problems(), notMoved: "full", olderBuild: true }) },
  });
  assert.deepEqual(said(s.draw()), [
    "Gas could not move your cases to its new storage yet. They are safe where they are. Free some space, then open Gas again.",
    "An older version of Gas saved cases on this phone, and this version does not show them. Export the raw data to keep a copy.",
  ]);
});

const route = (params: object) => ({ "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({}), useIsFocused: () => true } });

test("S-347: a filing, case or plan screen opened for a case that could not be read says so, never that it is no longer saved", async (t) => {
  const GONE = "This case is no longer saved.";
  const d = await phone(3, [1]);
  for (const [lost, label, words] of [
    [false, G(1), `1 case could not be read: ${G(1)}. Your other cases are fine.`],
    [false, G(9), GONE],
    // Its label is not known: it can be any case.
    [true, G(9), "1 case could not be read. Your other cases are fine. Until you restore or remove it, Gas asks you to check your ACGME list before you file a case you log now."],
  ] as const) {
    if (lost) for (const k of [recordKey(1), previousKey(1)]) d.bad.add(k);
    const { data } = await open(t, d);
    const s = screen("features/StoreHealth.tsx", data);
    const drawn = (props: object) => s.draw("CaseNotHere", { loaded: true, ...props }).filter((n) => /^(Notice|Txt)$/.test(String(n.type))).map(textIn);
    assert.deepEqual(drawn({ label }), [words]);
    // A page's id is in no notice, so any unreadable case can be the one.
    assert.match(drawn({})[0], /^1 case could not be read/);
    for (const [file, params, props] of [
      ["app/file/[id].tsx", { id: label }, { loaded: true, label }],
      ["app/case/[id].tsx", { id: "p-4" }, { loaded: true }],
      ["app/case-plan.tsx", { id: "p-4" }, { loaded: true }],
    ] as const) {
      const tree = screen(file, data, route(params)).draw();
      assert.deepEqual(tree.filter((n) => n.type === "CaseNotHere").map((n) => n.props), [props], file);
    }
  }
  const sound = await open(t, await phone(1));
  assert.deepEqual(screen("features/StoreHealth.tsx", sound.data).draw("CaseNotHere", { loaded: true }).map(textIn), [GONE]);
});

test("S-347: a Library section and a calculator's Type a value open at once: while the records load, on a full phone and with too many unreadable cases", async (t) => {
  const slider = { minimumValue: 20, maximumValue: 200, step: 1, value: 70, onValueChange: () => {} };
  const section = (tree: Tree) => tree.find((n) => n.type === "Panel" && n.props.title === "Position")!.props;
  const entry = (tree: Tree) => tree.map(textIn).filter((x) => /^(Type a value|Use slider)$/.test(x))[0];
  for (const state of ["loading", "full", "many"]) {
    const d = await phone(42, state === "many" ? Array.from({ length: 41 }, (_, i) => i + 1) : []);
    const raw = new IosStorage(d, Infinity, () => state === "full");
    const { data } = state === "loading" ? appStores(t, d, raw) : await open(t, d, raw);
    const library = screen("app/library/[id].tsx", data, route({ id: "block-interscalene" }));
    const tool = screen("components/ui/AdaptiveSlider.tsx", data, { "components/ui": { useGlove: () => false, useTheme: () => ({}) } });
    const tap = () => {
      const p = section(library.draw());
      p.onToggle(!p.open);
      tool.draw("default", slider).find((n) => n.props.accessibilityHint)!.props.onPress();
    };
    assert.deepEqual([section(library.draw()).open, entry(tool.draw("default", slider))], [false, "Type a value"]);
    tap();
    // Nothing was waited for.
    assert.deepEqual([section(library.draw()).open, entry(tool.draw("default", slider))], [true, "Use slider"], state);
    await data.caseRecords.load();
    await turns(40);
    assert.deepEqual([section(library.draw()).open, entry(tool.draw("default", slider))], [true, "Use slider"], state);
    assert.equal(/Position/.test(d.text("gas:section-state:v1") ?? ""), state === "loading", "saved as soon as it can be");
    tap();
    tap();
    tap();
    await turns(40);
    assert.deepEqual([section(library.draw()).open, entry(tool.draw("default", slider))], [false, "Type a value"], state);
  }
});

const crisis = { "expo-router": { useLocalSearchParams: () => ({ id: "mh", protocolId: "mh" }), useRouter: () => ({}), useNavigation: () => ({}), Stack: { Screen: "Screen" } } };
/** The crisis page's footer has the line, and the line has words now. */
const lines = (data: Parameters<typeof screen>[1], tree: Tree) => {
  const footer = tree.filter((n) => n.type === "ScreenFooter").flatMap((n) => nodes(n.props.children));
  return footer.some((n) => n.type === "StepsNotSaved") ? screen("features/StepsNotSaved.tsx", data).draw("StepsNotSaved").map(textIn).at(-1) : "no line";
};
const NOT_SAVED = "Not saved. If Gas closes, these steps are gone.";

test("S-347: a crisis step the phone does not keep is said on the crisis page: refused after the load, or with too many unreadable cases", async (t) => {
  let full = true;
  const d = await phone(2);
  const { data } = appStores(t, d, new IosStorage(d, Infinity, () => full));
  // Ticked while the records load.
  await data.crisisStore.update(() => [{ protocol: "mh", startedAt: Date.now(), checked: [] }]);
  assert.equal(data.crisisStore.snapshot().data.length, 1, "shown at once");
  assert.equal(data.gasStorage.loaded, false);
  const s = screen("app/(tabs)/or/crisis/[protocolId].tsx", data, crisis);
  assert.equal(lines(data, s.draw()), undefined);
  await data.caseRecords.load();
  await turns();
  assert.equal(data.crisisStore.snapshot().writeError ?? null, null);
  assert.equal(lines(data, s.draw()), NOT_SAVED);
  full = false;
  await data.crisisStore.update((v) => v.map((x) => ({ ...x, checked: ["one"] })));
  assert.equal(lines(data, s.draw()), undefined);
  assert.match(d.text("gas:crisis:v1")!, /one/);

  const much = await phone(42, Array.from({ length: 41 }, (_, i) => i + 1));
  const many = await open(t, much);
  await many.data.crisisStore.update(() => [{ protocol: "mh", startedAt: Date.now(), checked: ["two"] }]);
  const page2 = screen("app/(tabs)/or/crisis/[protocolId].tsx", many.data, crisis);
  assert.equal(lines(many.data, page2.draw()), NOT_SAVED);
  const v1 = screen("features/V1CrisisEvent.tsx", many.data, { "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 0 }) } });
  assert.equal(v1.draw("V1StepsNotSaved", { startedAt: 1 })[0].type, "StepsNotSaved");
  assert.deepEqual(v1.draw("V1StepsNotSaved", {}), [], "no event");
  // The v1.0.0 page draws it under its scroll view, not among the steps.
  assert.match(fileText("app/appstore/crisis/[protocolId].tsx"), /<\/ScrollView>\s+<V1StepsNotSaved startedAt=\{startedAt\} \/>/);
  await many.data.caseRecords.remove([1]);
  await turns();
  assert.equal(lines(many.data, page2.draw()), undefined);
  assert.match(much.text("gas:crisis:v1")!, /two/);
});

// ---- The backups, the raw export, Case done, the launch ----

const exported = () => {
  const files: Record<string, string> = {};
  return { files, modules: { "services/export": { exportText: async (name: string, text: string) => void (files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text) } } };
};
const MISSING = "1 case could not be read and is not in this backup.";

test("S-347: each backup says when a case could not be read and is left out", async (t) => {
  const { data } = await open(t, await phone(3, [2]));
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: "2024-07-01", residencyYears: "3" }));
  const { files, modules } = exported();
  const log = screen("features/ExportCases.tsx", data, { ...modules, "features/QuickLog": { localDate: () => "2026-12-22" } });
  await press(log.draw(), "Export full backup (JSON)");
  assert.match(said(log.draw()).at(-1)!, new RegExp(`^Backup exported\\. .* ${MISSING}$`));
  assert.match(log.draw().find((n) => n.type === "Revealed")!.props.say, new RegExp(`${MISSING}$`), "scrolled into view");
  assert.ok(!files["gas-backup.json"].includes(G(2)) && files["gas-backup.json"].includes(G(3)));
  const about = screen("app/(tabs)/today/about.tsx", data, { ...modules, ...settings });
  await press(about.draw(), "Export plans and checklists (JSON)");
  // Under its button and scrolled into view, not at the end of the page.
  const at = about.draw();
  // S-097 (table procedure, program §4.4): it names the file, for four exports stand here.
  const named = `Plans and checklists (JSON) exported. ${MISSING}`;
  const line = at.findIndex((n) => n.type === "Revealed" && n.props.say === named);
  assert.equal(at[line - 1].props.title, "Export plans and checklists (JSON)");
  assert.deepEqual(said(at.slice(line, line + 2)), [named]);
  // S-097 (table procedure): the reminder before graduation goes once a copy is made, so it is said in its place.
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: "2023-07-01", residencyYears: "3", lastExportAt: undefined }));
  const notices = screen("features/LogNotices.tsx", data, { ...modules, "services/useServiceDay": { useLocalDay: () => "2026-06-20" } });
  await press(notices.draw(), "Export full backup (JSON)");
  assert.equal(notices.draw().some((n) => n.type === "AsyncButton"), false, "the card is gone");
  assert.match(said(notices.draw())[0], new RegExp(`^Backup exported\\. .* ${MISSING}$`));
});
test("S-347 (§7): no file of the cases is made while the case log cannot be read: the reason is given and no copy is counted", async (t) => {
  const start = async (d: Disk) => {
    const { data } = await open(t, d);
    const { files, modules } = exported();
    const log = screen("features/ExportCases.tsx", data, { ...modules, "features/QuickLog": { localDate: () => "2026-12-22" } });
    const notices = screen("features/LogNotices.tsx", data, { ...modules, "services/useServiceDay": { useLocalDay: () => "2026-06-20" } });
    return { data, files, log, notices };
  };
  const grad = JSON.stringify({ version: 1, data: { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "", residencyStart: "2023-07-01", residencyYears: "3" } });
  const marker = await phone(3);
  marker.manifest[MARKER] = '{"version":7,"state":"later"}';
  const many = await phone(42, Array.from({ length: 41 }, (_, i) => i + 1));
  const old = await oldPhone({ log: [row(G(1))] });
  old.manifest["gas:acgme-cases:v1"] = "{not json";
  old.manifest["gas:cases:v1"] = '{"version":1,"data":[]}';
  for (const [d, reason] of [
    [marker, /^Error: Gas could not read your cases, so it shows none/],
    [many, /^Error: Gas could not read 41 of your cases/],
    [old, /^Error: Gas could not read your case log on this phone/],
  ] as const) {
    d.manifest["gas:preferences:v1"] = grad;
    const { data, files, log, notices } = await start(d);
    for (const title of ["Export CSV", "Export full backup (JSON)", "Summary as PDF (print, share or save to Files)"])
      await assert.rejects(async () => press(log.draw(), title), reason, title);
    for (const title of ["Export full backup (JSON)", "Export printable summary"])
      await assert.rejects(async () => press(notices.draw(), title), reason, title);
    assert.deepEqual([files, data.preferencesStore.snapshot().data.lastExportAt], [{}, undefined]);
  }
});
const settings = {
  "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
  "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
  "features/useAccount": { useAccount: () => ({}) },
};

test("S-347 (§7): the raw export in Preferences & data holds every case, the unreadable one and the other stores", async (t) => {
  const d = await phone(3, [2]);
  const { data } = await open(t, d);
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: "2024-07-01" }));
  const { files, modules } = exported();
  await press(screen("app/(tabs)/today/about.tsx", data, { ...modules, ...settings }).draw(), "Export raw recovery data");
  const file = JSON.parse(files["gas-raw-recovery.json"]);
  for (const i of [1, 3]) assert.equal(JSON.parse(file[recordKey(i)]).log.value.caseId, G(i));
  assert.equal(file[recordKey(2)], d.text(recordKey(2)));
  assert.match(file["gas:preferences:v1"], /2024-07-01/);
});

test("S-347 (§6.2): a backup is not restored while no case can be read, and the reason is the true one", async (t) => {
  const d = await phone(2);
  d.manifest[MARKER] = "{not json";
  const { data } = await open(t, d);
  const about = screen("app/(tabs)/today/about.tsx", data, settings);
  const field = about.draw().find((n) => n.props.label === "Backup JSON")!;
  const { acgmeCasesJson } = await import("../content/acgme/exportCases");
  field.props.onChange(acgmeCasesJson([row(G(9))], NOW, [row(G(9))]));
  await assert.rejects(async () => press(about.draw(), "Check and restore"), /^Error: Gas could not read your cases, so it shows none/);
});

test("S-347 (D-13, §6.4): Case done on a case the save itself holds does not call it ready, nor open the filing screen", async (t) => {
  for (const hidden of [true, false]) {
    const { data } = await open(t, await phone(2, [], hidden ? [1] : []));
    await data.workspaceStore.update(() => [page("p1", "G-NEWW2", false)]);
    const went: string[] = [];
    let line: string | undefined;
    const flow = screen("features/LogFlow.tsx", data, {
      "expo-router": { useRouter: () => ({ push: (to: string) => went.push(to) }) },
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
    });
    const c = data.workspaceStore.snapshot().data[0];
    const tree = flow.draw("LogFlow", { c, acgme: true, onClose: (x?: string) => (line = x) });
    const save = tree.find((n) => n.type === "AsyncButton")!;
    await save.props.action();
    assert.equal(data.filingStore.snapshot().data["G-NEWW2"]?.status, hidden ? "held" : undefined);
    assert.equal(/ready to file/i.test(line!), !hidden, `${line}`);
    assert.match(line!, /^Logged/);
    assert.deepEqual(went, []);
  }
});

test("S-347 (§7.1): app/_layout.tsx finishes an erase that was cut short before any store is read, with the links and reminders", async (t) => {
  const raw = new IosStorage(await phone(2));
  await raw.multiSet([["gas:schedule:v1", '{"version":1,"data":{"feeds":[{"id":"f1"}]}}'], [MARKER, '{"version":1,"state":"erasing"}']]);
  const { data } = appStores(t, raw.disk);
  const gone: string[] = [];
  screen("app/_layout.tsx", data, {
    "expo-splash-screen": { preventAutoHideAsync: async () => {}, hide: () => {} },
    "expo-notifications": { cancelAllScheduledNotificationsAsync: async () => void gone.push("reminders") },
    "services/supabase": { keychain: () => ({}) },
    "services/supabaseCore": { chunkedStore: () => ({ removeItem: async (k: string) => void gone.push(k) }) },
    "services/splash": { holdSplash: () => () => {} },
  });
  await turns();
  assert.deepEqual(raw.disk.keys(), [], "with no store asked for anything");
  const { linkKey } = await import("../services/scheduleFeedCore");
  assert.deepEqual(gone, [linkKey("f1"), "reminders"]);
  await data.acgmeCaseStore.load();
  assert.deepEqual([data.gasStorage.lock, data.acgmeCaseStore.snapshot().data as AcgmeCase[]], ["open", []]);
});
