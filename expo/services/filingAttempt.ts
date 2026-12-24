/** D-31f. A tap is durable before the web view can act on it. A restart
 * always resumes at list confirmation, even if the page reply was lost. */
import { listDate } from "../content/acgme/caseDate";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { withWord } from "../content/acgme/onAcgme";
import { fingerprint, mayBeOffered, nextFiling, type FilingState } from "../content/acgme/filingStatus";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import type { GasCase } from "../content/caseWorkspace";
import { fieldMaps, intendedValues, withAnswers } from "../content/acgme/fieldmap";
import { type MatchCard, setThere } from "../content/acgme/matchCard";
import type { SubmitMessage } from "../content/acgme/submitGate";
import { mustKnow, type Cases } from "./caseChange";
import type { StoreView } from "./store";

type Receipts = StoreView<Record<string, FilingState>>;
export type Attempt = {
  id: string;
  receipt: Extract<FilingState, { status: "submitted" }>;
  previous?: FilingState;
};

/** The case page without a question that `row` answers and `was` did not. Its details follow the row (oneSet.ts). */
function withoutAsks(c: GasCase, was: AcgmeCase, row: AcgmeCase): GasCase {
  const { asks, ...rest } = c;
  const value = (x: AcgmeCase, k: keyof ProcedureCase) => (x as Partial<ProcedureCase>)[k];
  const open = (asks ?? []).filter((a) => value(row, a.field) === value(was, a.field));
  return open.length === (asks ?? []).length ? c : open.length ? { ...rest, asks: open } : rest;
}

/** S-491: Gas pressed nothing, but the resident was told to submit on the page, or the filled form was gone. */
const mayHaveSent = (reply: SubmitMessage | { type: "cancelledBeforeDispatch" }) =>
  (reply.type === "submitStopped" && reply.reason === "button") ||
  (reply.type === "refused" && reply.reason !== "password-field");

/** Only a definite no-click can reopen a case. Compare object identity
 * inside the writer queue so a late reply cannot undo a list read, a
 * restored backup or a later attempt with the same field values. */
export async function settleTap(
  store: Receipts,
  attempt: Attempt,
  reply: SubmitMessage | { type: "cancelledBeforeDispatch" },
) {
  const { id, receipt, previous } = attempt;
  if (reply.type === "submitClicked" && reply.mapVersion !== receipt.mapVersion)
    return;
  if (store.snapshot().data[id] !== receipt) return;
  await store.update((states) => {
    if (states[id] !== receipt) return states;
    const next = { ...states };
    if (reply.type === "submitClicked") {
      const acknowledged = { ...receipt };
      delete acknowledged.awaitingReply;
      next[id] = acknowledged;
    } else if (mayHaveSent(reply))
      next[id] = nextFiling(previous ?? { status: "ready" }, { type: "leftForm", at: receipt.submittedAt });
    else if (previous) next[id] = previous;
    else delete next[id];
    return next;
  });
}

export async function recordTap(
  store: Receipts,
  id: string,
  card: MatchCard,
  now: Date,
  /** `row`: the case as this write left it (`keep`). */
  stillCurrent: (row?: AcgmeCase) => boolean,
  dispatch: (attempt: Attempt) => void,
  /** S-496: the case on screen. What the resident set for it on ACGME's page goes on it in the receipt's own write. */
  keep?: { cases: Cases; row: AcgmeCase },
): Promise<"sent" | "stale" | "pending" | "unsaved" | "uncertain"> {
  const day = card.rows.find((r) => r.id === "caseDate")?.onPage;
  const caseDate = typeof day === "string" ? listDate(day) : null;
  if (
    !card.ready ||
    !caseDate ||
    card.rows.find((r) => r.id === "caseId")?.onPage !== id
  )
    return "stale";
  const row = keep && withAnswers(keep.row, setThere(card), fieldMaps[card.mapVersion]);
  const answered = !!row && row !== keep.row;
  const receipt: Attempt["receipt"] = {
    status: "submitted",
    awaitingReply: true,
    submittedAt: now.toISOString(),
    caseDate,
    mapVersion: card.mapVersion,
    fingerprint: fingerprint(answered ? intendedValues(row, fieldMaps[card.mapVersion]) : card.reviewed),
  };
  const attempt: Attempt = { id, receipt };
  try {
    const tapped = (states: Record<string, FilingState>) => {
      const previous = states[id];
      if (!mayBeOffered(previous)) return states;
      attempt.previous = previous;
      return { ...states, [id]: receipt };
    };
    if (!answered) await store.update(tapped);
    else
      await keep.cases.change((lists) => {
        mustKnow(lists, "filing", "log");
        const filing = tapped(lists.filing);
        // A case edited meanwhile stays as it is; `stillCurrent` then stops the press.
        if (filing === lists.filing || !lists.log.includes(keep.row)) return { next: { ...lists, filing }, result: undefined };
        const log = lists.log.map((r) => (r === keep.row ? row : r));
        const pages = lists.pages.map((c) => (c.draft.caseId === id ? withoutAsks(c, keep.row, row) : c));
        return { next: { ...lists, filing, log, pages }, result: undefined };
      });
  } catch {
    // Never dispatch if even the fallback or primary write was refused.
    return "unsaved";
  }
  if (store.snapshot().data[id] !== receipt) return "pending";
  try {
    if (!stillCurrent(row)) {
      // The resident left the page, locked the phone or changed the log
      // during the write. We have not handed anything to the web view.
      await settleTap(store, attempt, { type: "cancelledBeforeDispatch" });
      return "stale";
    }
    dispatch(attempt);
    return "sent";
  } catch {
    // A bridge exception does not tell us whether the page ran the action.
    return "uncertain";
  }
}

/** S-351: the resident says this case is on ACGME already. One submitted, or found there meanwhile, stays as it is. */
export const sayOnAcgme = (cases: Cases, id: string, now: Date): Promise<void> =>
  cases.change((lists) => {
    mustKnow(lists, "filing");
    const was = lists.filing[id] ?? { status: "ready" };
    const said = nextFiling(was, { type: "saidOnAcgme", at: now.toISOString() });
    return { next: said === was ? lists : { ...lists, filing: { ...lists.filing, [id]: said } }, result: undefined };
  });

/**
 * S-516: the same word for cases that a list repeats, in one write. Only those in Ready to file as stored now take it;
 * their labels come back.
 */
export const sayListedOnAcgme = (cases: Cases, ids: readonly string[], now: Date, today: string): Promise<string[]> =>
  cases.change((lists) => {
    mustKnow(lists, "filing", "pages", "log");
    const said = readyToFile(lists.log, lists.filing, requiredReviews(lists.pages), today).map((c) => c.caseId).filter((id) => ids.includes(id));
    return { next: said.length ? { ...lists, filing: withWord(lists.filing, said, now) } : lists, result: said };
  });
