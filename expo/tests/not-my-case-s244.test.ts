/**
 * S-244 (ops/ACGME-RULES.md §3): a case marked "Not my case" is in no wrap-up, batch or reminder, its preparation stays
 * in Plan, and Undo brings it back exactly. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AcgmeCase } from "../content/acgme/caseModel";
import raw from "../content/acgme/rules.v1.json";
import { caseDiff, caseName } from "../content/caseName";
import { currentCase, logCases, logGroups, markInRoom, toLogThroughToday } from "../content/caseNow";
import { confirmAsks, isGasCases, type GasCase } from "../content/caseWorkspace";
import { isNotMine } from "../content/logFlow";
import { addDays } from "../content/serviceDay";
import { shiftReminder } from "../content/shiftReminder";
import { recordNumber } from "../content/storedCase";
import { upcoming } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { readBackup, workspaceJson } from "../content/workspaceBackup";
import * as undoDelete from "../features/case/undoDelete";
import { caseSubtitle, statusWord } from "../features/case/caseStatus";
import * as logBatch from "../features/log/logBatch";
import * as wrapUpModel from "../features/log/wrapUpModel";
import * as wrapUpValues from "../features/log/wrapUpValues";
import * as wrapUpWrite from "../features/log/wrapUpWrite";
import { planSections } from "../features/plan/planModel";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, editPages, finishLogged, saveToLog, setNotMine } from "../services/workspaceLog";
import { NOT_SAVED } from "../services/store";
import { launch, NOW, oldPhone, page, row, same } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, DRAWN, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22";
const mk = (id: string, procedure: string, date = TODAY, more: Partial<AcgmeCase> = {}): GasCase => {
  const label = `G-2222${Number(id.slice(-1)) + 1}`;
  return { ...page(id, label, false, date), draft: row(label, date, { procedure, ...more }) };
};
const not = (c: GasCase): GasCase => ({ ...c, notMine: true });
const one = (pages: GasCase[], id: string) => pages.find((c) => c.id === id)!;
const ids = (list: { id: string }[]) => list.map((c) => c.id);

/** Every list of open cases, by the screen that shows it. */
const lists = (pages: GasCase[]) => {
  const groups = logGroups(pages, TODAY);
  const { current, others } = currentCase(pages, TODAY);
  return {
    wrapUp: ids(wrapUpModel.wrapUpOpen(pages, TODAY)),
    today: ids(groups.today),
    earlier: ids(groups.earlier),
    reminder: shiftReminder(pages, NOW, 17)?.count ?? 0,
    or: ids([...(current ? [current] : []), ...others]),
    next: ids(upcoming(pages, TODAY)),
    week: ids(weeklyReview([], pages, null, TODAY).upcoming),
  };
};

test("S-244: a marked case is in no list of cases to log or next; its preparation stays in Plan", () => {
  const early = addDays(TODAY, -3);
  const pages = [mk("p1", "Lap chole"), mk("p2", "TKA"), mk("p3", "Hernia repair", early), mk("p4", "Cesarean", early)];
  const marked = [pages[0], not(pages[1]), pages[2], not(pages[3])];
  assert.deepEqual(lists(marked), { wrapUp: ["p1", "p3"], today: ["p1"], earlier: ["p3"], reminder: 2, or: ["p1"], next: ["p1"], week: ["p1"] });
  assert.equal(shiftReminder([marked[1]], NOW, 17), null, "with nothing else to log there is no reminder");

  const cards = (list: GasCase[]) => planSections(list, TODAY).flatMap((s) => s.cards.map((c) => ({ ...c, day: s.day })));
  assert.deepEqual(ids(cards(marked)), ids(cards(pages)));
  const [was, is] = [cards(pages), cards(marked)].map((list) => list.find((c) => c.id === "p2")!);
  const { mark: _none, ...facts } = was; // S-242's mark, for a planned case only
  assert.deepEqual(is, { ...facts, stage: "planned", next: "Not my case", standing: true }, "the same facts, done and total");
  assert.equal(statusWord(marked[1], undefined, TODAY), "Not my case");
  assert.match(caseSubtitle(marked[1]), /^Tue 22 Dec · Not my case · Attending A$/);
});

const phones = {
  records: (d: Disk) => launch(d),
  "old stores": (d: Disk) => launch(d, NOW, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key))),
};
for (const [on, start] of Object.entries(phones)) {
  test(`S-244, ${on}: Undo leaves every page, row, receipt and Trash entry as it was; an edit in between stays`, async () => {
    const pages = [mk("p1", "Lap chole"), { ...mk("p2", "TKA"), notes: "Bring the block cart", loggedAt: undefined }];
    const a = await start(await oldPhone({ pages: JSON.parse(JSON.stringify(pages)), log: [], trash: [], filing: {} }));
    const was = same(a.lists());
    assert.equal(await setNotMine(a.records, "p2", true), true);
    assert.deepEqual(one(a.lists().pages, "p2"), { ...JSON.parse(was)[0][1], notMine: true }, "nothing else on the page changes");
    assert.equal(await setNotMine(a.records, "p2", true), false, "a second tap writes nothing");
    assert.equal(same((await start(a.disk)).lists()), same(a.lists()), "the mark is there after a restart");
    assert.equal(await setNotMine(a.records, "p2", false), true);
    assert.equal(same(a.lists()), was);

    await setNotMine(a.records, "p2", true);
    await editPages(a.records, (all) => all.map((c) => (c.id === "p2" ? { ...c, notes: "Edited" } : c)));
    await setNotMine(a.records, "p2", false);
    assert.equal(same(a.lists()), was.replace("Bring the block cart", "Edited"));
  });

  test(`S-244, ${on}: a refused mark leaves the case as it was`, async () => {
    const a = await start(await oldPhone({ pages: [mk("p1", "Lap chole")], log: [], trash: [], filing: {} }));
    const was = same(a.lists());
    a.raw.refuse = () => true;
    await assert.rejects(setNotMine(a.records, "p1", true), /did not save/);
    assert.equal(same(a.lists()), was);
  });
}

test("S-244, S-241: a marked case is not the current one; Undo brings it back as current unless another was opened in the room", (t) => {
  const now = new Date(`${TODAY}T09:00:00`);
  t.mock.timers.enable({ apis: ["Date"], now });
  const pages = markInRoom([mk("p1", "Lap chole"), mk("p2", "TKA"), mk("p3", "Hernia repair")], "p2", now);
  const current = (list: GasCase[]) => currentCase(list, TODAY).current?.id;
  const marked = pages.map((c) => (c.id === "p2" ? not(c) : c));
  const undone = (list: GasCase[]) => list.map((c) => (c.id === "p2" ? { ...c, notMine: undefined } : c));
  assert.deepEqual([current(pages), current(marked), current(undone(marked))], ["p2", "p1", "p2"]);
  assert.equal(current(undone(markInRoom(marked, "p3", now))), "p3");
  assert.equal(markInRoom(marked, "p2", now), marked, "a marked case is never put in the room");
});

test("S-244: a logged or filed case is never marked, and a list drawn before the mark does not log the case", async () => {
  const logged = page("p1", "G-22222", true, TODAY);
  const filed = { ...mk("p2", "TKA"), filedAt: NOW.toISOString() };
  const [open, checked] = [mk("p3", "Hernia repair"), mk("p4", "Cesarean")];
  const a = await launch(await oldPhone({ pages: [logged, filed, open, checked], log: [logged.draft], trash: [], filing: {} }));
  for (const id of ["p1", "p2", "gone"]) assert.equal(await setNotMine(a.records, id, true), false, id);
  const keep = wrapUpWrite.wrapUpKeep([open, checked]);
  await setNotMine(a.records, "p3", true);
  for (const k of [logBatch.batchKeep, keep]) {
    const r = await saveToLog(a.records, ["p3"], NOW, "finish-later", k);
    assert.deepEqual([r.logged, r.left], [0, ["p3"]]);
  }
  assert.ok(isNotMine(one(a.lists().pages, "p3")));
  assert.equal((await saveToLog(a.records, ["p4"], NOW, "finish-later", keep)).logged, 1);
});

test("S-244: logging it from its own page ends the mark, and so does its row in the log; Delete and Restore then work as before", async () => {
  const a = await launch(await oldPhone({ pages: [mk("p1", "Lap chole"), mk("p2", "TKA")], log: [], trash: [], filing: {} }));
  await setNotMine(a.records, "p1", true);
  await saveToLog(a.records, ["p1"], NOW, "finish-later");
  assert.ok(one(a.lists().pages, "p1").loggedAt && !("notMine" in one(a.lists().pages, "p1")));
  await deleteLogged(a.records, a.lists().log[0], NOW);
  assert.equal(statusWord(one(a.lists().pages, "p1")), "Removed from log");
  await restoreLogged(a.records, a.lists().trash[0], NOW, () => false);
  assert.ok(one(a.lists().pages, "p1").loggedAt);

  // Logged by an older build, which keeps the mark it does not know.
  const older = { ...not(mk("p2", "TKA")), loggedAt: NOW.toISOString() };
  assert.equal(isNotMine(older), false);
  assert.notEqual(statusWord(older), "Not my case");
  // Its row is in the log, so it was logged.
  await setNotMine(a.records, "p2", true);
  await a.records.change((x) => ({ next: { ...x, log: [...x.log, one(x.pages, "p2").draft] }, result: undefined }));
  await finishLogged(a.records, NOW);
  assert.ok(one(a.lists().pages, "p2").loggedAt && !("notMine" in one(a.lists().pages, "p2")));
  // In the log, though its page does not say so yet; and one deleted from the log.
  const b = await launch(await oldPhone({ pages: [mk("p3", "Hernia repair"), mk("p4", "Cesarean")], log: [], trash: [], filing: {} }));
  await b.records.change((x) => ({ next: { ...x, log: [one(x.pages, "p3").draft] }, result: undefined }));
  await saveToLog(b.records, ["p4"], NOW, "finish-later");
  await deleteLogged(b.records, b.lists().log.find((c) => c.procedure === "Cesarean")!, NOW);
  for (const id of ["p3", "p4"]) assert.equal(await setNotMine(b.records, id, true), false, id);
  assert.equal("notMine" in logCases([older], [], [], NOW).cases[0], true, "a case nobody logs now is left as it is");
});

/** That the file carries the mark is a guard: it held before S-244 too, for no build drops a field it does not know. */
test("S-244: a backup carries the mark to an empty phone, in the same file version", async () => {
  const marked = not(mk("p1", "Lap chole"));
  const text = workspaceJson([marked], [], [], NOW);
  assert.equal(JSON.parse(text).version, 1);
  const b = await launch(new Disk());
  await addPages(b.records, readBackup(text).cases as GasCase[]);
  assert.deepEqual(b.lists().pages, [marked]);
  assert.equal(isGasCases([{ ...marked, notMine: "yes" }]), false);
  assert.equal(toLogThroughToday(b.lists().pages, TODAY).length, 0);
});

const settle = async () => {
  for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r));
};
/** The app's stores with these cases, and the screens' own code over one set of marks. */
async function app(t: TestContext, pages: GasCase[]) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: NOW });
  const { raw: disk, data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => pages);
  const given = {
    "features/case/undoDelete": undoDelete,
    "features/log/IncludeValues": { withValues: (row: unknown) => row },
    "features/log/logBatch": logBatch,
    "features/log/WrapUpRow": DRAWN,
    // C3.6c: drawn over the Log tab, as on the web; the page of its own is run in sheet-routes-c36c.test.ts.
    "content/shell": { nativeSheetOn: () => false },
    "features/log/wrapUpModel": wrapUpModel,
    "features/log/wrapUpValues": wrapUpValues,
    "features/log/wrapUpWrite": wrapUpWrite,
    "expo-router": { useIsFocused: () => true, useRouter: () => ({ push: () => {} }), useLocalSearchParams: () => ({}), useNavigation: () => ({ setParams: () => {} }) },
  };
  const marks = screen("features/log/useNotMine.ts", data, given).module;
  const all = { ...given, "features/log/useNotMine": marks };
  const parts = () => screen("features/log/NotMine.tsx", data, all);
  return { data, disk, marks, all, parts, stored: () => data.workspaceStore.snapshot().data };
}

test("S-244: Undo is offered for the time a deleted case has, brings back the last one, and names no case", async (t) => {
  const { marks, parts, stored, disk } = await app(t, [mk("p1", "Lap chole"), mk("p2", "TKA")]);
  const was = JSON.stringify(stored());
  const undo = () => parts().draw("NotMineUndo").filter((n) => n.type === "Toast");
  assert.equal(undo().length, 0);
  const mark = async (id: string) => {
    press(parts().draw("NotMineButton", { id, name: "x" }), "Not my case");
    await settle();
  };
  await mark("p1");
  assert.equal(undo()[0].props.message, "1 case taken off. Its preparation stays in Plan.");
  t.mock.timers.tick(undoDelete.UNDO_DELETE_MS - 1);
  await mark("p2");
  assert.equal(undo()[0].props.message, "2 cases taken off. Undo brings back the last one.");
  t.mock.timers.tick(undoDelete.UNDO_DELETE_MS - 1);
  undo()[0].props.onUndo();
  await settle();
  assert.deepEqual(stored().map(isNotMine), [true, false]);
  undo()[0].props.onUndo();
  await settle();
  assert.equal(JSON.stringify(stored()), was);
  assert.equal(undo().length, 0);

  await mark("p1");
  t.mock.timers.tick(undoDelete.UNDO_DELETE_MS);
  assert.equal(undo().length, 0, "the time is over");
  await marks.bringBack();
  assert.deepEqual(stored().map(isNotMine), [true, false]);

  disk.refuse = () => true;
  await mark("p2");
  assert.deepEqual(stored().map(isNotMine), [true, false]);
  assert.match(undo()[0].props.message, /did not save/);
  assert.equal(undo()[0].props.onUndo, undefined);
});

test("S-244: at the largest text a mark, a refusal and a refused Undo are each one short line, spoken whole", async (t) => {
  const { data, all, marks, disk, stored } = await app(t, [mk("p1", "Lap chole"), mk("p2", "TKA")]);
  const at = (fontScale: number) =>
    screen("features/log/NotMine.tsx", data, {
      ...all,
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "react-native": { View: "View", useWindowDimensions: () => ({ fontScale }) },
    });
  const toasts = (fontScale = 3.571) => at(fontScale).draw("NotMineUndo").filter((n) => n.type === "Toast").map((n) => n.props);
  disk.refuse = () => true;
  await marks.takeOut("p1");
  const refused = toasts();
  assert.deepEqual(refused.map((p) => [p.message, p.spoken, p.onUndo]), [["Not saved. Try again.", NOT_SAVED, undefined]]);
  assert.deepEqual(toasts(1).map((p) => p.message), [NOT_SAVED], "whole at the normal sizes");
  disk.refuse = () => false;
  await marks.takeOut("p1");
  assert.deepEqual(toasts().map((p) => [p.message, p.spoken]), [["1 case taken off.", "1 case taken off. Its preparation stays in Plan."]]);
  disk.refuse = () => true;
  await marks.bringBack();
  const [kept, ...more] = toasts();
  assert.deepEqual([kept.message, kept.spoken, more.length], ["Not saved. Try again.", NOT_SAVED, 0]);
  assert.equal(toasts(1).length, 2);
  disk.refuse = () => false;
  kept.onUndo();
  await settle();
  assert.deepEqual(stored().map(isNotMine), [false, false]);
});

test("S-244: a Toast announces `spoken`, and VoiceOver reads it on the line; without it, the message", (t) => {
  const { data } = appStores(t, new Disk());
  const announced: string[] = [];
  const toast = (props: object) =>
    screen("components/ui/Toast.tsx", data, {
      "components/ui/useReducedMotion": { useReducedMotion: () => true },
      "react-native": {
        AccessibilityInfo: { announceForAccessibility: (x: string) => announced.push(x) },
        Animated: { Value: class { setValue() {} }, View: "Animated.View" },
        Platform: { OS: "ios" },
        Text: "Text",
        View: "View",
        useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }),
      },
    }, true).draw("Toast", props).find((n) => n.type === "Text")!;
  assert.equal(toast({ message: "Short.", spoken: "The whole line." }).props.accessibilityLabel, "The whole line.");
  assert.equal(toast({ message: "Case deleted." }).props.accessibilityLabel, undefined);
  assert.deepEqual(announced, ["The whole line.", "Case deleted."]);
});

test("S-244: Undo is in the screen's pinned footer on Today and on OR, once, and there is no footer without it", async (t) => {
  const { parts, marks } = await app(t, [mk("p1", "Lap chole"), mk("p2", "TKA")]);
  const footer = () => parts().draw("NotMineUndo", { pinned: true });
  // C3.2 (T-C3.2), table procedure (program §4.4): was [], then ["ScreenFooter", "Fragment", "Toast"]. The footer is given
  // nothing to say, or the one message; MessageFooter draws a ScreenFooter for a message alone (tests/touch-c32.test.ts).
  assert.deepEqual(footer().map((n) => [n.type, n.props.children]), [["MessageFooter", null]]);
  await marks.takeOut("p2");
  assert.deepEqual(footer().map((n) => n.type), ["MessageFooter", "Fragment", "Toast"]);

  const source = (file: string) => readFileSync(join(__dirname, "..", file), "utf8");
  const drawn = (...files: string[]) => files.map(source).join("\n").match(/<NotMineUndo[^>]*>/g);
  assert.deepEqual(drawn("app/(tabs)/today/index.tsx"), ["<NotMineUndo pinned />"]);
  // OR: with no case the tab's own; with one, in the footer its case page already has, or pinned while that is away.
  // C3.7 (S-888 item 23), table procedure: was `<NotMineUndo pinned />`, twice, which faded in. On the OR tab it is there at once.
  assert.deepEqual(drawn("app/(tabs)/or/index.tsx"), ["<NotMineUndo pinned atOnce />", "<NotMineUndo pinned atOnce />"]);
  assert.match(source("app/(tabs)/or/index.tsx"), /caseDeletes\.isPending\(id\) \? <NotMineUndo pinned atOnce \/> : null/);
  // Wrap up: the sheet's own footer scrolls away at the large sizes, so the sheet keeps the toast in view itself.
  const sheet = source("features/CaseEditorSheet.tsx");
  assert.match(source("features/log/WrapUp.tsx"), /const undo = <NotMineUndo \/>;[\s\S]*toast=\{undo\}/);
  // C3.6a (T-C3.6), table procedure: was `pinActions` for both, in the drawn sheet alone. The native sheet dropped the message.
  assert.match(sheet, /\{pinned \? toast : null\}\s*<FooterTextScale\.Provider/);
  assert.match(sheet, /const loose = !pinned && !confirm && toast \?/);
  assert.equal(sheet.match(/<\/ScrollView>\s*\{pinned && footer\}\s*\{loose\}/g)?.length, 2, "both sheets");
  const page = source("features/case/CasePage.tsx");
  // C2.4 (T-C2.4, D-74), table procedure: was `<NotMineUndo />`, twice. `or` keeps it off the Crisis row at the largest text.
  assert.deepEqual(drawn("features/case/CasePage.tsx", "features/case/CasePrep.tsx"), ["<NotMineUndo or />"]);
  assert.match(page.slice(page.indexOf("<ScreenFooter>"), page.indexOf("</ScreenFooter>")), /\{place === "or" && !shown\.message \? <NotMineUndo or \/> : null\}/);
});

test("S-244: the batch lists the cases its one tap logs, three at first, each with the action", async (t) => {
  const early = addDays(TODAY, -3);
  // One value is Gas's suggestion, so the batch leaves this case for a look (D-51) and does not list it.
  const attending = { field: "attending", before: "", after: "Attending A", suggested: true } as const;
  const suggested: GasCase = { ...mk("p6", "Tonsillectomy"), history: [{ at: NOW.toISOString(), input: "manual", added: "built", fields: [attending] }] };
  const asked = { ...mk("p5", "Craniotomy"), asks: confirmAsks(["asa"]) };
  const pages = [mk("p1", "Lap chole"), mk("p2", "TKA"), mk("p3", "TKA"), mk("p4", "Hernia repair", early), asked, suggested];
  const { data, all, parts, stored } = await app(t, pages);
  const today = screen("features/log/LogTodayButton.tsx", data, {
    ...all,
    "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false } },
  });
  const batch = () => today.draw("LogTodayButton");
  const listed = batch().filter((n) => n.type === "BatchTitles").map((n) => ids(n.props.rows));
  assert.deepEqual(listed, [["p1", "p2", "p3", "p5"], ["p4"]]);

  const titles = parts().draw("BatchTitles", { rows: stored().filter((c) => c.draft.date === TODAY), cases: stored(), today: TODAY });
  assert.deepEqual(
    titles.filter((n) => n.type === "NotMineButton" || n.props.title === "Not my case").map((n) => n.props.label),
    ["Lap chole", "TKA · 1st\u00a0of\u00a02", "TKA · 2nd\u00a0of\u00a02"].map((x) => `Not my case: ${x}`),
  );
  assert.ok(button(titles, "Show more cases (3 of 5 shown)"));
  const said = (n: { props: { children?: unknown } }) => n.props.children;
  assert.equal(titles.filter((n) => said(n) === "Attending A").length, 2, "the attending under each of the two TKAs only");
  // S-242: once one of two is not theirs, the other needs no place, and the marked one says what it is.
  const [tka, other] = [stored()[1], stored()[2]];
  assert.equal(caseName(other, [not(tka), other], TODAY), "TKA");
  assert.equal(caseDiff(not(tka), [not(tka), other]), "Not my case");

  // Marked while the button waits: neither logged nor "to check".
  const drawn = batch().find((n) => n.type === "AsyncButton")!;
  await setNotMine(data.caseRecords, "p2", true);
  await drawn.props.action();
  assert.deepEqual(ids(stored().filter((c) => c.loggedAt)), ["p1", "p3", "p5"]);
  assert.deepEqual(ids(stored().filter(isNotMine)), ["p2"]);
  assert.match(textIn(batch().find((n) => n.type === "Notice")), /^Logged 3 · 1 to check/, "p6 only");
});

test("S-244: every kind of row in Wrap up has the action once, and the rule on shared cases is there as rules.v1.json has it", async (t) => {
  const pages = [
    mk("p1", "Lap chole"),
    mk("p2", "TKA", TODAY, { attending: "" }),
    { ...mk("p3", "Hernia repair"), asks: confirmAsks(["asa"]) },
    { ...mk("p4", "Cesarean"), draft: { ...mk("p4", "Cesarean").draft, caseId: "case7" } } as GasCase,
  ];
  const { data, all, parts } = await app(t, pages);
  const wrap = screen("features/log/WrapUp.tsx", data, all);
  const names = (type: string) => wrap.draw("WrapUp").filter((n) => n.type === type);
  // C3.6c (T-C3.6), table procedure: was open from the first draw by the link's parameter, which an effect takes now.
  names("Row").find((n) => n.props.title === "Wrap up")!.props.onPress();
  assert.deepEqual(names("NotMineButton").map((n) => n.props.id), ["p1", "p2", "p3", "p4"]);
  assert.equal(names("SharedCaseRule").length, 1);
  assert.equal(names("NotMineUndo").length, 1);
  // One answered case, folded to its row, keeps the action.
  const asa = wrap.draw("WrapUp").find((n) => /^Hernia repair: .* 3$/.test(n.props.label ?? ""));
  asa!.props.onPress();
  assert.ok(wrap.draw("WrapUp").some((n) => /^Hernia repair · ASA 3/.test(n.props.title ?? "")));
  assert.equal(names("NotMineButton").length, 4);
  // A checked case that is marked is no longer something to discard.
  const sheet = () => names("CaseEditorSheet")[0].props;
  const check = () => names("Check").find((n) => /Lap chole/.test(n.props.label))!.props;
  assert.equal(check().checked, false);
  check().onPress();
  assert.equal(check().checked, true);
  names("NotMineButton")[0].props.onDone();
  assert.equal(check().checked, false, "after Undo it waits for its check again");
  assert.equal(sheet().busy, false);

  const rule = raw.countingRules.find((r) => r.id === "two-residents")!.text;
  assert.equal(textIn(parts().draw("SharedCaseRule")[0]), `${rule} Source: 2026 Program Requirements FAQ appendix, paraphrased.`);
});
