/**
 * S-743, S-744, S-925: random orders of what a resident can do around a case that cannot be read at one launch and can later. No
 * typed word is lost, no answer goes without a word, and none that nobody gave is shown. Before those rows 400 of 3,000
 * orders failed. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { isSent } from "../content/acgme/filingStatus";
import { givenCases, openRequiredAsks, type GasCase } from "../content/caseWorkspace";
import { changeLogAnswer } from "../content/logQuestions";
import { recordKey } from "../content/storedCase";
import { readBackup, workspaceJson } from "../content/workspaceBackup";
import { receiveFilings } from "../services/filingRestore";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields, finishLogged, saveToLog } from "../services/workspaceLog";
import { launch, later, NOW, oldPhone, type Launch } from "./helpers/cases";
import { planned, cesarean } from "./helpers/backups";

const A = "G-AAAA2";
const RUNS = 2000;
const stores = (p: Launch) => ({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash });
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]) || a.records.hides(id);
const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const restore = async (a: Launch, text: string, at: Date) => {
  const b = readBackup(text);
  await receiveFilings(stores(a), b, at);
  if (b.kind === "acgme") await addRows(a.cases, b.cases, sentOn(a));
  else await addPages(a.cases, b.cases, sentOn(a));
};
test(`S-743, S-744, S-925: ${RUNS} random orders with a record damaged and mended: no typed word or answer is lost, none is made up`, async (t) => {
  const bad: Record<string, string[]> = {};
  let damages = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const r = rng(seed * 104729);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const file = r() < 0.5 ? planned(A) : cesarean(A, ["asa", "ageBand"]);
    const mine = planned(A);
    let a = await launch(await oldPhone({ pages: [mine], log: [], trash: [], filing: {} }));
    let day = 1, n = 0;
    let damaged: string | undefined;
    const typed: string[] = [];
    const answers: number[] = [];
    const path: string[] = [];
    const edit = (f: (c: GasCase) => GasCase, fields: string[]) => {
      if (!a.lists().pages.length) throw Error("no page");
      return editCaseFields(a.cases, a.lists().pages[0].id, f, fields, sentOn(a));
    };
    const acts: Record<string, () => Promise<unknown>> = {
      type: async () => {
        const word = `word${++n}`;
        await edit((c) => ({ ...c, notes: [c.notes, word].filter(Boolean).join("\n"), updatedAt: later(day).toISOString() }), []);
        typed.push(word);
      },
      answer: async () => {
        const v = pick([1, 3, 4, 5]);
        await edit((c) => changeLogAnswer(c, "asa", [String(v)], later(day)), ["asa"]);
        answers.push(v);
      },
      log: () => saveToLog(a.cases, [mine.id], later(day), "finish-later", undefined, sentOn(a)),
      delete: async () => {
        if (!a.lists().log[0]) throw Error("none");
        await deleteLogged(a.cases, a.lists().log[0], later(day), sentOn(a));
      },
      fromTrash: async () => {
        if (!a.lists().trash[0]) throw Error("none");
        await restoreLogged(a.cases, a.lists().trash[0], later(day), sentOn(a));
      },
      logFile: () => restore(a, acgmeCasesJson([planned(A).draft], NOW), later(day)),
      plansFile: () => restore(a, workspaceJson([file], [], [], NOW), later(day)),
      damage: async () => {
        const text = a.disk.text(recordKey(1));
        if (damaged || !text) throw Error("none");
        damaged = text;
        damages++;
        a.disk.files.set(recordKey(1), text.replace('"version":1', '"version":9'));
        a = await launch(a.disk, later(day));
        await finishLogged(a.cases, later(day));
      },
      mend: async () => {
        if (!damaged) throw Error("none");
        a.disk.files.set(recordKey(1), damaged);
        damaged = undefined;
        a = await launch(a.disk, later(day));
        await finishLogged(a.cases, later(day));
      },
    };
    for (let i = 0; i < 8; i++) {
      const name = pick(Object.keys(acts));
      day++;
      await acts[name]().then(() => path.push(name === "answer" ? `answer ${answers.at(-1)}` : name), () => {});
    }
    day++;
    if (damaged) {
      await acts.mend();
      path.push("mend");
    }
    a = await launch(a.disk, later(++day));
    await finishLogged(a.cases, later(day));
    const l = a.lists();
    const say = (what: string) => (bad[what] ??= []).push(path.join(" > "));
    if (l.pages.length !== 1) say(`${l.pages.length} pages`);
    const p = l.pages[0];
    if (!p) continue;
    const lost = typed.filter((w) => !p.notes?.split("\n").includes(w));
    if (lost.length) say("typed words lost");
    const [c] = givenCases(l.log, l.pages) as { asa?: number; ageBand?: string }[];
    const asked = openRequiredAsks(p);
    const shown = asked.includes("ASA class") ? undefined : (p.draft as { asa?: number }).asa;
    if (!answers.length && shown !== undefined) say("page shows an ASA class nobody gave");
    if (!answers.length && c?.asa !== undefined) say("log shows an ASA class nobody gave");
    if (!asked.includes("Patient age band")) say("page shows an age band nobody gave");
    if (c?.ageBand) say("log shows an age band nobody gave");
    if (answers.length && shown !== undefined && !answers.includes(shown)) say("the resident's ASA class replaced by the placeholder");
    if (answers.length && !(answers as unknown[]).includes((p.draft as { asa?: number }).asa) && !p.history.some((h) => /ASA [1345]/.test(h.added))) say("an answer gone with no word in the history");
    if (c && c.asa !== undefined && shown !== undefined && c.asa !== shown) say("page and log differ");
  }
  t.diagnostic(`${damages} damaged launches`);
  assert.ok(damages > RUNS / 2);
  assert.deepEqual(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, v.sort((x, y) => x.length - y.length)[0]]])), {});
});
