/**
 * S-522 (D-72): what a case says of its words that ACGME's took the place of (`respelled`, content/acgme/spelling.ts).
 * writeSpellings puts it on the case in the same write as the words, so one is never saved without the other.
 */
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isSent } from "../content/acgme/filingStatus";
import type { Replaced } from "../content/acgme/spelling";
import type { CaseLists } from "../content/storedCase";
import type { Cases } from "./caseChange";

type To = (all: Replaced[], caseId: string, lists: CaseLists) => Replaced[];
/** Changes it on every copy of each case. A list in which nothing changes is the same list, so it is not written. */
function changed<L extends CaseLists>(lists: L, to: To): L {
  const said = <T extends AcgmeCase>(c: T): T => {
    const { respelled: was, ...rest } = c;
    if (!was) return c;
    const now = to(was, c.caseId, lists);
    if (now.length === was.length && now.every((r, i) => r === was[i])) return c;
    return (now.length ? { ...rest, respelled: now } : rest) as T;
  };
  const each = <T>(list: T[], one: (x: T) => T) => (list.some((x) => one(x) !== x) ? list.map(one) : list);
  const within = <K extends "case" | "draft", T extends Record<K, AcgmeCase>>(key: K) => (x: T): T => {
    const c = said(x[key]);
    return c === x[key] ? x : { ...x, [key]: c };
  };
  return { ...lists, log: each(lists.log, said), pages: each(lists.pages, within("draft")), trash: each(lists.trash, within("case")) };
}
const change = (cases: Cases, to: To, quiet?: true): Promise<void> =>
  cases.change((lists) => ({ next: changed(lists, to), result: undefined, ...(quiet ? { quiet } : {}) }));

/**
 * The resident has had this case's words on the filing screen. One sent from there has no more use for them. If the phone
 * refuses it nothing is said, for the resident changed nothing: Submit all stops at the case once more.
 */
export const sawRespelled = (cases: Cases, id: string): Promise<void> =>
  change(
    cases,
    (all, caseId, { filing }) => (caseId !== id ? all : isSent(filing[id]) ? [] : all.map((r) => (r.seen ? r : { ...r, seen: true }))),
    true,
  );

/** S-561: one sent just before Gas was closed, so that no screen saw it sent. For the next launch. */
export const withoutSentWords = (lists: CaseLists): CaseLists => changed(lists, (all, caseId, { filing }) => (isSent(filing[caseId]) ? [] : all));

/** "Forget remembered spellings": Gas's own words go. A case not seen yet still says so, or Submit all would send it. */
export const forgetRespelled = (cases: Cases): Promise<void> =>
  change(cases, (all) => all.filter((r) => !r.seen).map((r) => (r.gas.length ? { ...r, gas: [] } : r)));

/** Whether a case still says a word of Gas's that ACGME's took the place of; two words for two are kept only there. */
export const hasGasWords = (all: AcgmeCase[]): boolean => all.some((c) => c.respelled?.some((r) => r.gas.length));
