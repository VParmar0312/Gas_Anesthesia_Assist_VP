/**
 * Random orders of what a resident can do around a record that cannot be read at one launch and can later: is typed text or an
 * answer lost without a word, or an answer nobody gave shown? Not a test: it prints the shortest order of each kind.
 * Run from expo/: npx tsx <this file> [runs]. Synthetic data only.
 */
import { acgmeCasesJson } from "../../../../expo/content/acgme/exportCases";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { isSent } from "../../../../expo/content/acgme/filingStatus";
import { givenCases, openRequiredAsks, type GasCase } from "../../../../expo/content/caseWorkspace";
import { changeLogAnswer } from "../../../../expo/content/logQuestions";
import { recordKey } from "../../../../expo/content/storedCase";
import { readBackup, workspaceJson } from "../../../../expo/content/workspaceBackup";
import { receiveFilings } from "../../../../expo/services/filingRestore";
import { deleteLogged, restoreLogged } from "../../../../expo/services/logTrash";
import { addPages, addRows, editCaseFields, finishLogged, saveToLog } from "../../../../expo/services/workspaceLog";
import { launch, later, NOW, oldPhone, type Launch } from "../../../../expo/tests/helpers/cases";
import { planned, cesarean } from "./app";

const A = "G-AAAA2";
const runs = Number(process.argv[2] ?? 3000);
const stores = (p: Launch) => ({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash });
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]) || a.records.hides(id);
const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const restore = async (a: Launch, text: string, at: Date) => {
  const b = readBackup(text);
  await receiveFilings(stores(a), b, at);
  if (b.kind === "acgme") await addRows(a.cases, b.cases, sentOn(a));
  else await addPages(a.cases, b.cases, sentOn(a));
};
async function main() {
  const bad: Record<string, string[]> = {};
  let damages = 0;
  for (let seed = 1; seed <= runs; seed++) {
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
    const say = (what: string) => (bad[what] ??= []).push(path.join(" > ") + (process.env.WHY ? `\n        ${JSON.stringify([l.log.map((x) => [(x as { asa?: number }).asa, x.reconcile]), l.trash.map((x) => (x.case as { asa?: number }).asa), l.pages.map((x) => [(x.draft as { asa?: number }).asa, x.asks?.map((q) => q.field), x.history.map((h) => h.added)])])}` : ""));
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
  console.log(`${runs} orders, ${damages} damaged launches`);
  for (const [k, v] of Object.entries(bad)) console.log(`${v.length}  ${k}\n     ${v.sort((x, y) => x.split(">").length - y.split(">").length).slice(0, 3).join("\n     ")}`);
}
void main();
type _ = AcgmeCase;
