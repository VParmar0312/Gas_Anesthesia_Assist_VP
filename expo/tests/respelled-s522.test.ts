/**
 * S-522 (D-72): a case keeps which of its words ACGME's took the place of, in the same write as the words, until the
 * resident has seen it or it is sent. S-529: what the screen says when Gas has read the page by itself. The browser half
 * is tests/e2e/filing-spelling.e2e.ts. Synthetic names only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesCsv, acgmeCasesJson } from "../content/acgme/exportCases";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { type Flow, onLook, onTabMessage } from "../content/acgme/filingFlow";
import { cardSaid, matchCard } from "../content/acgme/matchCard";
import { draftFromCase, isAcgmeCases, templateFromCase } from "../content/acgme/quickLog";
import { isReplaced, respell, type Offer, type Replaced } from "../content/acgme/spelling";
import { recordNumber } from "../content/storedCase";
import { readBackup, workspaceJson } from "../content/workspaceBackup";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { forgetRespelled, sawRespelled } from "../services/respelled";
import { addPages, addRows, confirmLogged, finishLogged, writeSpellings } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, later, NOW, oldPhone, page, row, submitted, type Launch } from "./helpers/cases";
import { type Disk, IosStorage } from "./helpers/iosStorage";

const [ID, OTHER] = ["G-AAAAA", "G-BBBBB"];
const SITE: Offer = { field: "site", value: "Main Operating Room", pair: { field: "site", gas: "Main OR", acgme: "Main Operating Room" } };
const LINE: Offer = { field: "vascularAccess", value: ["Access A"], pair: { field: "vascularAccess", gas: "Arterial line", acgme: "Access A" } };
const MARK: Replaced[] = [
  { field: "site", gas: ["Main OR"], acgme: ["Main Operating Room"] },
  { field: "vascularAccess", gas: ["Arterial line"], acgme: ["Access A"] },
];
const lined = (id = ID) => row(id, "2026-12-01", { vascularAccess: ["Arterial line"] });
const PHONES = {
  records: (d: Disk) => launch(d),
  "old stores": (d: Disk) => launch(d, NOW, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key))),
};
const never = () => false;
const put = (a: Launch, id = ID) => writeSpellings(a.cases, a.lists().log.find((c) => c.caseId === id)!, [SITE, LINE], never, later(1));
const marks = (a: Launch) => [a.lists().log[0]?.respelled, a.lists().pages[0]?.draft.respelled];

for (const on of Object.keys(PHONES) as (keyof typeof PHONES)[]) {
  const phone = async () => {
    const a = await PHONES[on](await oldPhone({ pages: [page("p1", ID)], log: [lined(), lined(OTHER)] }));
    assert.equal(await put(a), true);
    return a;
  };

  test(`S-522, ${on}: a word and what it took the place of are saved in one write, and are there after a restart`, async () => {
    const a = await phone();
    assert.deepEqual(marks(a), [MARK, MARK]);
    assert.deepEqual(marks(await PHONES[on](a.disk)), [MARK, MARK]);
    assert.equal(a.lists().log[1].respelled, undefined);
    // Stopped at any step of the write: never the word alone.
    for (let at = 0; at < 60; at++) {
      const disk = await oldPhone({ pages: [page("p1", ID)], log: [lined()] });
      const b = await PHONES[on](disk);
      b.raw.killAt = b.raw.steps + at;
      await put(b).catch(() => {});
      const { log } = (await PHONES[on](disk)).lists();
      assert.equal(log[0].site === "Main Operating Room", !!log[0].respelled, `step ${at}`);
    }
  });

  test(`S-522, ${on}: seen on this case only, gone once it is sent; Forget drops Gas's words and still names the case not seen`, async () => {
    const a = await phone();
    await put(a, OTHER);
    const before = a.lists().log[1];
    await sawRespelled(a.cases, ID);
    const seen = MARK.map((r) => ({ ...r, seen: true }));
    assert.deepEqual([marks(a), a.lists().log[1] === before], [[seen, seen], true]);
    const sets = a.raw.sets.length;
    await sawRespelled(a.cases, ID);
    assert.equal(a.raw.sets.length, sets, "nothing new, no write");
    await forgetRespelled(a.cases);
    assert.deepEqual([marks(a), a.lists().log[1].respelled], [[undefined, undefined], MARK.map((r) => ({ ...r, gas: [] }))]);
    await a.filing.update((s) => ({ ...s, [OTHER]: submitted }));
    await sawRespelled(a.cases, OTHER);
    assert.deepEqual([a.lists().log[1].respelled, a.lists().log[1].site, a.lists().filing[OTHER]], [undefined, "Main Operating Room", submitted]);
  });

  test(`S-561, ${on}: sent just before Gas closed, the case has no such word left after the next launch, which else writes nothing`, async () => {
    for (const state of [submitted, filed()]) {
      const a = await phone();
      await put(a, OTHER);
      await finishLogged(a.cases, later(1));
      let sets = a.raw.sets.length;
      await finishLogged(a.cases, later(1));
      assert.equal(a.raw.sets.length, sets, "nothing sent, no write");
      await a.filing.update((s) => ({ ...s, [ID]: state }));
      const b = await PHONES[on](a.disk);
      assert.deepEqual(marks(b), [MARK, MARK], "closed before any screen saw it sent");
      await finishLogged(b.cases, later(1));
      const [sent, other] = b.lists().log;
      assert.deepEqual([marks(b), sent.site, other.respelled, b.lists().filing[ID]], [[undefined, undefined], "Main Operating Room", MARK, state]);
      const c = await PHONES[on](b.disk);
      assert.deepEqual(marks(c), [undefined, undefined]);
      sets = c.raw.sets.length;
      await finishLogged(c.cases, later(1));
      assert.equal(c.raw.sets.length, sets, "cleared once, no write after");
    }
  });

  test(`S-561, ${on}: one held or on ACGME by the resident's word keeps it at a launch`, async () => {
    for (const state of [heldBy, byWord]) {
      const a = await phone();
      await a.filing.update((s) => ({ ...s, [ID]: state }));
      await finishLogged(a.cases, later(1));
      assert.deepEqual(marks(a), [MARK, MARK], state.status);
    }
  });

  test(`S-522, ${on}: a deleted case takes it to Trash and back; seen or forgotten is no edit of the page`, async () => {
    for (const act of [(a: Launch) => sawRespelled(a.cases, ID), (a: Launch) => forgetRespelled(a.cases)]) {
      const a = await phone();
      await deleteLogged(a.cases, a.lists().log[0], later(1), never);
      await act(a);
      const [bin] = a.lists().trash;
      const kept = bin.case.respelled;
      assert.ok(kept?.every((r) => r.seen || !r.gas.length));
      await restoreLogged(a.cases, bin, later(2), never);
      const back = a.lists().log.find((c) => c.caseId === ID)!;
      assert.deepEqual([back.respelled, back.site, !!a.lists().pages[0].loggedAt], [kept, "Main Operating Room", true]);
    }
  });
  test(`S-522, ${on}: a case being edited when its words are noted as seen or forgotten is saved; one whose details changed is still refused`, async () => {
    for (const act of [(a: Launch) => sawRespelled(a.cases, ID), (a: Launch) => forgetRespelled(a.cases)]) {
      const a = await phone();
      const [opened, other] = a.lists().log;
      const edited = { ...opened, attending: "Attending C", reconcile: ["Finish: Site"] } as AcgmeCase;
      await act(a);
      const noted = marks(a);
      assert.notDeepEqual(noted, [MARK, MARK]);
      await confirmLogged(a.cases, opened, edited);
      const now = () => [a.lists().log[0], a.lists().pages[0].draft].map((c) => [c.attending, c.site, c.reconcile]);
      const saved = ["Attending C", "Main Operating Room", undefined];
      assert.deepEqual([now(), marks(a), a.lists().log[1] === other], [[saved, saved], noted, true], "the edit, and the newer note");
      await assert.rejects(confirmLogged(a.cases, opened, edited), /changed or was removed/, "edited since");
      const [row1] = a.lists().log;
      await a.log.update((l) => l.filter((c) => c !== row1));
      await assert.rejects(confirmLogged(a.cases, row1, edited), /changed or was removed/, "deleted since");
    }
    // A word put on the case after the sheet opened is a change of its details.
    const a = await PHONES[on](await oldPhone({ pages: [], log: [lined()] }));
    const [opened] = a.lists().log;
    await put(a);
    await assert.rejects(confirmLogged(a.cases, opened, { ...opened, attending: "Attending C" }), /changed or was removed/);
    assert.deepEqual([a.lists().log[0].site, a.lists().log[0].respelled], ["Main Operating Room", MARK]);
  });
}

test("S-522: a backup of the log or of the cases brings it back; a copy, a template and the CSV never have it", async () => {
  const a = await launch(await oldPhone({ pages: [page("p1", ID)], log: [lined()] }));
  await put(a);
  const { log, pages } = a.lists();
  const b = await launch(await oldPhone({ pages: [], log: [] }));
  const [rows, plans] = [readBackup(acgmeCasesJson(log, NOW)), readBackup(workspaceJson(pages, [], [], NOW))];
  assert.ok(rows.kind === "acgme" && plans.kind === "workspace");
  await addRows(b.cases, rows.cases);
  await addPages(b.cases, plans.cases);
  assert.deepEqual(marks(b), [MARK, MARK]);
  assert.equal("respelled" in draftFromCase(log[0], "2026-12-22"), false);
  assert.equal("respelled" in templateFromCase(log[0]).body, false);
  assert.doesNotMatch(acgmeCasesCsv(log, true), /Main OR|Arterial line/);
});

test("S-522: the same word put on twice is said once; anything malformed is refused with its case", () => {
  assert.deepEqual([SITE, SITE, LINE].reduce<AcgmeCase>((c, o) => respell(c, o), lined()).respelled, MARK);
  assert.ok(isAcgmeCases([{ ...lined(), respelled: MARK }]) && isAcgmeCases([lined()]));
  for (const bad of [null, {}, [null], [{ field: "caseId", gas: [], acgme: [] }], [{ field: "site", gas: "Main OR", acgme: [] }], [{ ...MARK[0], seen: false }], [{ ...MARK[0], gas: [1] }]])
    assert.equal(isReplaced(bad) || isAcgmeCases([{ ...lined(), respelled: bad } as unknown as AcgmeCase]), false, JSON.stringify(bad));
});

test("S-522: one line for one ACGME word: an older note of it goes when the word is put on again, other words keep theirs", () => {
  const [site, line] = MARK;
  const again = (was: Replaced, gas: string) => respell({ ...lined(), site: gas, respelled: [was, line] }, { ...SITE, pair: { field: "site", gas, acgme: "Main Operating Room" } }).respelled;
  // Forgotten, then edited back to Gas's word and learned again; and written another way before it was learned again.
  assert.deepEqual(again({ ...site, gas: [] }, "Main OR"), [line, site]);
  assert.deepEqual(again({ ...site, seen: true }, "OR main"), [line, { ...site, gas: ["OR main"] }]);
});

test("S-522: a phone that cannot save what was seen says nothing, and the case still says its words were not seen", async () => {
  const a = await launch(await oldPhone({ pages: [page("p1", ID)], log: [lined()] }));
  await put(a);
  a.raw.refuse = () => true;
  await assert.rejects(sawRespelled(a.cases, ID));
  assert.deepEqual([marks(a), a.log.snapshot().writeError ?? null, a.pages.snapshot().writeError ?? null], [[MARK, MARK], null, null]);
  await assert.rejects(forgetRespelled(a.cases));
  assert.ok(a.log.snapshot().writeError, "Forget was asked for");
});

const intended = intendedValues(lined());
const reading = (more: object = {}) => ({
  type: "filled" as const,
  mapVersion: fieldMap.version,
  readBack: Object.fromEntries(intended.map((f) => [f.id, f.value])) as Record<string, string | string[] | null>,
  notFound: [],
  notOffered: {},
  ...more,
});
const ctx = { map: fieldMap, c: lined(), intended, learned: {}, now: NOW };

test("S-529: a reading of Gas's own changes the card and nothing else, and only on a filled form", () => {
  const flow: Flow = { step: "filled", entered: true, note: "Gas did not press Submit.", card: matchCard(intended, reading()) };
  const other = reading({ readBack: { ...reading().readBack, asa: "4" } });
  const next = onLook(ctx, flow, JSON.stringify(other));
  assert.deepEqual({ ...next, card: null }, { ...flow, card: null }, "the note with its reason stays");
  assert.equal(next.card!.ready, false);
  assert.equal(onLook(ctx, flow, JSON.stringify(reading())), flow, "nothing new");
  for (const data of ["{}", JSON.stringify({ type: "refused", reason: "path" }), JSON.stringify({ type: "submitClicked", mapVersion: fieldMap.version }), JSON.stringify({ ...other, mapVersion: 99 })])
    assert.equal(onLook(ctx, flow, data), flow, data);
  for (const step of ["open", "checking", "unhealthy", "submitted", "filed"] as const) {
    const at: Flow = { step };
    assert.equal(onLook(ctx, at, JSON.stringify(other)), at, step);
  }
  // "The resident picked" is a word of the page: in the flow it holds nothing, files nothing and fills nothing.
  for (const step of ["open", "checking", "filled", "submitted", "filed"] as const) {
    const at: Flow = { step, entered: true };
    assert.deepEqual(onTabMessage(ctx, at, JSON.stringify({ type: "form", what: "chose" })), { flow: at, effects: [] }, step);
  }
});

test("S-529: a screen reader hears the count, and the field whose word can be taken, by its label only", () => {
  const chosen = reading({ readBack: { ...reading().readBack, site: "Main Operating Room" }, notOffered: { site: ["Main OR"] }, answered: { site: ["Main Operating Room"] } });
  assert.match(cardSaid(matchCard(intended, chosen)), /^Gas read ACGME's page\. \d+ match · 1 to check\. You can use ACGME's spelling for Site\.$/);
  assert.match(cardSaid(matchCard(intended, reading())), /^Gas read ACGME's page\. All \d+ match\.$/);
});
