/**
 * ADR-007 §10 and §18 (S-348): one call that changes a case in every list it is in, and one queue for all of them. On
 * the case records (services/caseRecords.ts) each case is written once, whole; `casesOver` is the same call over the
 * four old stores, for a phone whose cases could not be moved yet.
 */
import { isFilingStates } from "../content/acgme/filingStatus";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { isTrash } from "../content/acgme/trash";
import { isGasCases, type GasCase } from "../content/caseWorkspace";
import { keepOneSet } from "../content/oneSet";
import { emptyLists, type CaseLists, type Part } from "../content/storedCase";
import { IN_MANIFEST, NOT_SAVED, type Store } from "./store";

/**
 * Old stores only: `unreadable` names the lists that could not be read. A change to one of them is refused. `whole`: every
 * case was read, so a case that is in no list is not on this phone. `both`: the case records only (listsOf), as are the
 * next two. `aside` (S-925): the pages of second records, in no list. `unproven` (S-743): the label of a case that could
 * not be read, and nothing that reads says it was sent.
 */
export type CasesNow = CaseLists & {
  unreadable: ReadonlySet<Part>;
  whole: boolean;
  both?: readonly string[];
  aside?: readonly GasCase[];
  unproven?: (label: string) => boolean;
};
/**
 * `trashLast`: only Restore sets it, for the order of the old stores. `quiet`: no screen says that it was refused.
 * `joined`: what the pages `aside` had is in `next`, so the second records give them up.
 */
export type Change<R> = { next: CaseLists; result: R; trashLast?: true; quiet?: true; joined?: boolean };
export interface Cases {
  load(): Promise<void>;
  /** Runs `fn` once, on the lists as they are after every change asked for before. If it throws, nothing changes. */
  change<R>(fn: (now: CasesNow) => Change<R>): Promise<R>;
}
/** The phone refused a write. The old stores save all of a change or none, and do not count. */
export class NotSaved extends Error {
  constructor(
    readonly saved = 0,
    readonly of = 0,
  ) {
    super(saved ? `${saved} of ${of} cases saved.` : NOT_SAVED);
  }
}

export const VALID: { [P in Part]: (v: unknown) => v is CaseLists[P] } = {
  pages: isGasCases,
  log: isAcgmeCases,
  trash: isTrash,
  filing: isFilingStates,
};
/** The lists that `next` replaces, each checked. */
export function changedParts(base: CaseLists, next: CaseLists): Part[] {
  const parts = (Object.keys(VALID) as Part[]).filter((p) => next[p] !== base[p]);
  if (!parts.every((p) => VALID[p](next[p]))) throw new Error("Invalid data; nothing was saved.");
  return parts;
}
/** Throws when a list that a change must know could not be read. */
export function mustKnow(now: CasesNow, ...parts: Part[]) {
  if (parts.some((p) => now.unreadable.has(p))) throw new Error("Storage is unavailable. Recover it before saving.");
}

/**
 * S-356: the change with a logged case's page and log row kept the same. While the filing record cannot be read, what may
 * not change is not known (D-13), so they stay as the change left them, and a later launch brings them together.
 */
export const inStep = (base: CasesNow, next: CaseLists, now: Date, hidden?: (label: string) => boolean): CaseLists =>
  base.unreadable.has("filing") ? next : keepOneSet(base, next, now, hidden);

type List = CaseLists[Part];
const sameList = (a: List, b: List) => {
  const [x, y] = [Object.entries(a), Object.entries(b)];
  return x.length === y.length && x.every(([k, v]) => (b as Record<string, unknown>)[k] === v);
};
/** A receipt before the case it holds back; then a case is in two lists for a moment, never in none (one logged again is on its page). */
const ORDER: Part[] = ["filing", "trash", "log", "pages"];
const TRASH_LAST: Part[] = ["filing", "log", "pages", "trash"];

type Step = [Part, List];

/**
 * Every other write to these stores must go through the same object, as CaseRecords does, or it could be written over.
 * `saveManifest`: any write that makes iOS save its manifest.
 */
export function casesOver(stores: { [P in Part]?: Store<CaseLists[P]> }, saveManifest: () => Promise<void> = async () => {}): Cases {
  const parts = ORDER.filter((p) => stores[p]);
  const store = (p: Part) => stores[p] as unknown as Store<List>;
  const load = async () => void (await Promise.all(parts.map((p) => store(p).load())));
  const now = (): CasesNow => {
    const unreadable = new Set(parts.filter((p) => !store(p).valid));
    return {
      ...emptyLists(),
      ...Object.fromEntries(parts.map((p) => [p, store(p).snapshot().data])),
      unreadable,
      whole: !unreadable.size && parts.length === ORDER.length,
    };
  };
  /**
   * Lists whose text on the phone may not be the one on screen after a refusal: iOS saves a refused manifest entry with
   * the next manifest, and finds a new file only once a manifest names it (ADR-007 §1). The next change first writes them
   * as they are on screen, each where it is (a file is never removed), then the manifest.
   */
  const unsure = new Set<Part>();
  const settle = async () => {
    if (!unsure.size) return;
    for (const p of unsure) await store(p).rewrite();
    await saveManifest();
    unsure.clear();
  };
  const inFile = (text: string | null) => text !== null && text.length > IN_MANIFEST;
  const write = async (p: Part, list: List) => {
    const held = await store(p).raw();
    try {
      await store(p).update(() => list);
    } catch (e) {
      // A refused write to a file leaves the old one; one that did not get as far as this list changed nothing.
      if (!inFile(held) && (await store(p).raw()) !== held) unsure.add(p);
      throw e;
    }
  };
  /** After a refusal: the refused list as it was, then those written, the last one first. */
  const putBack = async (refused: Part, written: Step[]) => {
    // Refused again, a list that was on its way to a file may still hold the change there. Going on could then leave a
    // page marked logged with no row in the log.
    await store(refused).rewrite().catch((e) => {
      if (unsure.has(refused)) throw e;
    });
    for (const [p, was] of written) await write(p, was);
  };
  const save = async (base: CaseLists, next: CaseLists, order: Part[], quiet?: true) => {
    const steps = order.filter((p) => !sameList(base[p], next[p])).map((p): Step => [p, next[p]]);
    // A row that changes on its way to Trash changes in the log first: closed between, the two copies are the same, so
    // Delete or Restore can finish. A row that stays in the log keeps its own values.
    const stays = new Set(next.log.map((r) => r.caseId));
    const moved = new Map(next.trash.filter((t) => !base.trash.includes(t)).map((t) => [t.case.caseId, t.case]));
    const log = base.log.map((r) => {
      const to = stays.has(r.caseId) ? undefined : moved.get(r.caseId);
      return to && JSON.stringify(to) !== JSON.stringify(r) ? to : r;
    });
    if (!sameList(base.log, log)) steps.unshift(["log", log]);
    if (!steps.length) return;
    /** Each with the list it was before. */
    const written: Step[] = [];
    try {
      await settle();
      for (const [p, to] of steps) {
        const was = store(p).snapshot().data;
        try {
          await write(p, to);
        } catch (e) {
          await putBack(p, written).catch(() => {});
          throw e;
        }
        written.unshift([p, was]);
      }
    } catch {
      const e = new NotSaved();
      // Said on Today and the Log tab: putting a list back cleared it.
      for (const [p] of steps) store(p).refuse(quiet ? null : e.message);
      throw e;
    }
  };
  let queue: Promise<unknown> = Promise.resolve();
  return {
    load,
    change: (fn) => {
      const run = queue.then(async () => {
        await load();
        const base = now();
        const { next: asked, result, trashLast, quiet } = fn(base);
        const next = inStep(base, asked, new Date());
        mustKnow(base, ...changedParts(base, next));
        await save(base, next, trashLast ? TRASH_LAST : ORDER, quiet);
        return result;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
}
