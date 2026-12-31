/**
 * S-523: an airway, line or monitor word of a case is changed or taken off in Gas: on the match card, on the log sheet
 * (LogFlow) and on the Log tab's sheet. The browser half is tests/e2e/filing-spelling.e2e.ts. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GAS_WORDS, parseCaseText } from "../content/acgme/parseCaseText";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { WORD_FIELDS, wordChoices, wordFieldOf, wordFields, wordQuestion, withWords } from "../content/acgme/caseWords";
import type { MatchRow } from "../content/acgme/matchCard";
import type { FilingState } from "../content/acgme/filingStatus";
import { recordNumber } from "../content/storedCase";
import * as caseLine from "../features/log/caseLine";
import * as logListsModel from "../features/log/logListsModel";
import * as receiptModel from "../features/log/receiptModel";
import * as wrapUpValues from "../features/log/wrapUpValues";
import { confirmLogged, NOT_CHANGED, writeWords } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, later, NOW, oldPhone, page, row, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, DRAWN, press, screen, textIn } from "./helpers/screen";

const [ID, OTHER] = ["G-AAAAA", "G-BBBBB"];
const LINES = { vascularAccess: ["Arterial line", "PA catheter"] };
const lined = (id = ID, more: Partial<AcgmeCase> = LINES) => row(id, "2026-12-01", more);
const never = () => false;
const PHONES = {
  records: (d: Disk) => launch(d),
  "old stores": (d: Disk) => launch(d, NOW, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key))),
};
const words = (a: Launch) => [a.lists().log[0], a.lists().pages[0]?.draft].map((c) => (c as unknown as Record<string, unknown> | undefined)?.vascularAccess);
const lists = () => ({ pages: [{ ...page("p1", ID), draft: lined() }, page("p2", OTHER)], log: [lined(), lined(OTHER)] });

test("S-523: the choices are Gas's own words, which reading a plan gives, and the case's; the form field knows its case field", () => {
  assert.deepEqual(Object.keys(GAS_WORDS), wordFields);
  assert.deepEqual(parseCaseText("lap chole, a-line, TEE").fields.vascularAccess, ["Arterial line"]);
  assert.ok(GAS_WORDS.vascularAccess.includes("Arterial line") && GAS_WORDS.monitoring.includes("TEE"));
  assert.deepEqual(wordChoices("monitoring", ["BIS", "TEE"]), [...GAS_WORDS.monitoring, "BIS"]);
  assert.deepEqual(["airwayTechnique", "vascularAccess", "monitoring", "site", "anesthesiaType", "blockSite", "x"].map(wordFieldOf), ["airwayTechniques", "vascularAccess", "monitoring", undefined, undefined, undefined, undefined]);
  const c = lined();
  assert.equal(withWords(c, "vascularAccess", ["PA catheter", "Arterial line"]), c, "the same words, the same case");
  const q = wordQuestion("vascularAccess", ["Arterial line"]);
  assert.deepEqual([q.question, q.picked, q.multi, q.mayBeEmpty], ["Lines?", ["Arterial line"], true, true]);
});

for (const on of Object.keys(PHONES) as (keyof typeof PHONES)[]) {
  test(`S-523, ${on}: the log row and the page change in one write, and no other case; stopped at any step they still agree`, async () => {
    const a = await PHONES[on](await oldPhone(lists()));
    const other = a.lists().log[1];
    assert.equal(await writeWords(a.cases, ID, "vascularAccess", ["PA catheter"], never, later(1)), true);
    assert.deepEqual([words(a), a.lists().log[1] === other, a.lists().pages[0].updatedAt], [[["PA catheter"], ["PA catheter"]], true, later(1).toISOString()]);
    assert.equal(await writeWords(a.cases, ID, "vascularAccess", [], never, later(1)), true);
    assert.deepEqual(words(a), [[], []]);
    const sets = a.raw.sets.length;
    assert.equal(await writeWords(a.cases, ID, "vascularAccess", [], never, later(2)), true);
    assert.equal(a.raw.sets.length, sets, "nothing new, no write");
    for (let at = 0; on === "records" && at < 40; at++) {
      const b = await PHONES[on](await oldPhone(lists()));
      b.raw.killAt = b.raw.steps + at;
      await writeWords(b.cases, ID, "vascularAccess", [], never, later(1)).catch(() => {});
      const [log, draft] = words(await PHONES[on](b.disk));
      assert.deepEqual(log, draft, `step ${at}`);
    }
  });

  test(`S-523 (D-13), ${on}: a case sent, held, on ACGME by the resident's word, filed or gone keeps its words, from every place`, async () => {
    const refused = async (a: Launch, sent: (id: string) => boolean, what: string) => {
      const before = a.lists();
      assert.equal(await writeWords(a.cases, ID, "vascularAccess", [], sent, later(1)), false, what);
      assert.deepEqual(a.lists(), before, what);
    };
    for (const state of [submitted, heldBy, byWord, filed()] as FilingState[]) {
      const a = await PHONES[on](await oldPhone({ ...lists(), filing: { [ID]: state } }));
      await refused(a, never, state.status);
      const [opened] = a.lists().log;
      await assert.rejects(confirmLogged(a.cases, opened, withWords(opened, "vascularAccess", [])), { message: NOT_CHANGED });
      assert.deepEqual(words(a), [LINES.vascularAccess, LINES.vascularAccess], state.status);
    }
    const a = await PHONES[on](await oldPhone(lists()));
    await refused(a, () => true, "sent, as another screen knows");
    await a.pages.update((l) => l.map((c) => (c.id === "p1" ? { ...c, filedAt: NOW.toISOString() } : c)));
    await refused(a, never, "a page filed before");
    assert.equal(await writeWords(a.cases, "G-ZZZZZ", "monitoring", ["TEE"], never, later(1)), false, "no such case");
    // The Log tab's sheet, on a case that may change.
    const b = await PHONES[on](await oldPhone(lists()));
    const [opened] = b.lists().log;
    await confirmLogged(b.cases, opened, withWords(opened, "vascularAccess", []));
    assert.deepEqual(words(b), [[], []]);
  });
}

test("S-523: the match card: Change in Gas opens the question, Done with nothing chosen takes the word off, and a refusal is said", async () => {
  const s = screen("features/filing/MatchCardView.tsx", {} as never);
  const line: MatchRow = { id: "vascularAccess", label: "Specialized vascular access", intended: ["Arterial line"], onPage: null, status: "set", why: "Not offered on the form: Arterial line", next: "Tick" };
  const site: MatchRow = { ...line, id: "site", label: "Site", intended: "Main OR" };
  const card = { rows: [line, site], ready: false, reviewed: [], mapVersion: 1, matched: 0, toSet: 2, toCheck: 0, summary: "0 match" };
  const asked: unknown[] = [];
  let fail = false;
  const draw = (more: object = {}) =>
    s.draw("default", { card, caseId: ID, onReadAgain() {}, onSubmit: () => assert.fail("nothing is submitted"), onWords: async (...a: unknown[]) => { asked.push(a); if (fail) throw Error(NOT_CHANGED); }, ...more });
  const tree = draw();
  assert.deepEqual(tree.filter((n) => n.props.title === "Change in Gas").map((n) => n.props.label), ["Change in Gas: Specialized vascular access"], "a site is changed where the case is edited");
  assert.equal(button(draw({ taking: true }), "Change in Gas").disabled, true);
  assert.ok(!draw({ card: { ...card, rows: [{ ...line, next: undefined }] } }).some((n) => n.props.title === "Change in Gas"), "a word the form has needs no change");
  await press(draw(), "Change in Gas");
  const question = () => draw().find((n) => n.type === "QuestionCard");
  assert.deepEqual(question()!.props.q.picked, ["Arterial line"]);
  await press(draw(), "Keep it as it is");
  assert.deepEqual([question(), asked], [undefined, []]);
  await press(draw(), "Change in Gas");
  fail = true;
  question()!.props.onAnswer([]);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual([question(), asked], [undefined, [["vascularAccess", "vascularAccess", []]]]);
  assert.ok(draw().some((n) => n.type === "Notice" && textIn(n) === NOT_CHANGED));
});

test("S-523: the log sheet: Lines opens its question and changes log and page; on a case that may be on ACGME it is no button", async (t) => {
  for (const state of [undefined, heldBy, submitted] as (FilingState | undefined)[]) {
    const { data } = appStores(t, await oldPhone({ ...lists(), filing: state ? { [ID]: state } : {} }));
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const flow = screen("features/LogFlow.tsx", data, { "expo-router": { useRouter: () => ({ push() {} }) }, "features/log/wrapUpValues": wrapUpValues, "services/useServiceDay": { useLocalDay: () => "2026-12-22" } });
    const c = () => data.workspaceStore.snapshot().data[0];
    const draw = () => flow.draw("LogFlow", { c: c(), acgme: true, onClose() {} });
    const card = () => draw().find((n) => n.type === "LogConfirmCard")!.props;
    const lines = () => card().rows.find((r: { label: string }) => r.label === WORD_FIELDS.vascularAccess);
    assert.deepEqual([lines().value, lines().field], ["Arterial line, PA catheter", state ? undefined : "vascularAccess"]);
    if (state) continue;
    card().onEdit("vascularAccess");
    const q = draw().find((n) => n.type === "QuestionCard")!;
    assert.deepEqual([q.props.q.question, q.props.q.picked], ["Lines?", LINES.vascularAccess]);
    q.props.onAnswer(["PA catheter"]);
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual([(data.acgmeCaseStore.snapshot().data[0] as unknown as typeof LINES).vascularAccess, (c().draft as unknown as typeof LINES).vascularAccess, lines().value], [["PA catheter"], ["PA catheter"], "PA catheter"]);
    // Marked as sent by another screen while the question was open.
    card().onEdit("vascularAccess");
    const late = draw().find((n) => n.type === "QuestionCard")!;
    await data.filingStore.update(() => ({ [ID]: submitted }));
    late.props.onAnswer([]);
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual((data.acgmeCaseStore.snapshot().data[0] as unknown as typeof LINES).vascularAccess, ["PA catheter"]);
    assert.ok(draw().some((n) => n.type === "Notice" && textIn(n) === NOT_CHANGED));
  }
});

test("S-523: the airway, line and monitor rows are display only unless the case may change", () => {
  const p = { ...page("p1", ID), draft: lined() };
  const at = (open: boolean) => wrapUpValues.logSheetRows(p, undefined, open).find((r) => r.label === "Lines")!;
  assert.deepEqual([at(false).field, at(true).field], [undefined, "vascularAccess"]);
});

test("S-523: the Log tab's sheet: Change details ticks the words and Save writes log and page; none are shown on a case that may be on ACGME", async (t) => {
  for (const state of [undefined, heldBy, byWord] as (FilingState | undefined)[]) {
    const { data } = appStores(t, await oldPhone({ ...lists(), filing: state ? { [ID]: state } : {} }));
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const tab = screen("features/log/QuickLog.tsx", data, {
      "expo-router": { useRouter: () => ({ setParams() {} }), useNavigation: () => ({ setParams() {} }), useLocalSearchParams: () => ({ edit: ID }), useFocusEffect: (f: () => unknown) => void f() },
      "features/log/quickLogState": DRAWN,
      "features/log/QuickLogSheet": DRAWN,
      "features/log/logListsModel": logListsModel,
      "features/log/receiptModel": receiptModel,
      "features/log/caseLine": caseLine,
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
    });
    const draw = () => tab.draw("QuickLogProvider", { children: null });
    draw();
    const ticks = () => draw().filter((n) => n.type === "Check" && / (Lines|Airway|Monitoring)$/.test(n.props.spoken ?? ""));
    const at = (w: string) => ticks().find((n) => n.props.label === w)!.props;
    assert.ok(draw().some((n) => n.type === "Accordion" && n.props.title === "Change details"));
    if (state) {
      assert.equal(ticks().length, 0, state.status);
      continue;
    }
    assert.equal(ticks().length, wordFields.flatMap((f) => GAS_WORDS[f]).length);
    assert.deepEqual([at("Arterial line").checked, at("TEE").checked, at("Arterial line").spoken], [true, false, "Arterial line, Lines"]);
    at("Arterial line").onPress();
    at("TEE").onPress();
    assert.deepEqual([at("Arterial line").checked, at("TEE").checked], [false, true]);
    await press(draw(), "Save case");
    await new Promise((r) => setTimeout(r, 50));
    const { data: [saved] } = data.acgmeCaseStore.snapshot();
    const { draft } = data.workspaceStore.snapshot().data[0];
    for (const c of [saved, draft] as unknown as { vascularAccess: string[]; monitoring: string[] }[]) assert.deepEqual([c.vascularAccess, c.monitoring], [["PA catheter"], ["TEE"]]);
  }
});
