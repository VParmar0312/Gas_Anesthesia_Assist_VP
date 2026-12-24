/** D-31f. A tap is durable before the web view can act on it. A restart
 * always resumes at list confirmation, even if the page reply was lost. */
import { listDate } from "../content/acgme/caseDate";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { withWord } from "../content/acgme/onAcgme";
import { fingerprint, mayBeOffered, nextFiling, type FilingState } from "../content/acgme/filingStatus";
import type { MatchCard } from "../content/acgme/matchCard";
import type { SubmitMessage } from "../content/acgme/submitGate";
import { mustKnow, type Cases } from "./caseChange";
import type { StoreView } from "./store";

type Receipts = StoreView<Record<string, FilingState>>;
export type Attempt = {
  id: string;
  receipt: Extract<FilingState, { status: "submitted" }>;
  previous?: FilingState;
};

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
  stillCurrent: () => boolean,
  dispatch: (attempt: Attempt) => void,
): Promise<"sent" | "stale" | "pending" | "unsaved" | "uncertain"> {
  const day = card.rows.find((r) => r.id === "caseDate")?.onPage;
  const caseDate = typeof day === "string" ? listDate(day) : null;
  if (
    !card.ready ||
    !caseDate ||
    card.rows.find((r) => r.id === "caseId")?.onPage !== id
  )
    return "stale";
  const receipt: Attempt["receipt"] = {
    status: "submitted",
    awaitingReply: true,
    submittedAt: now.toISOString(),
    caseDate,
    mapVersion: card.mapVersion,
    fingerprint: fingerprint(card.reviewed),
  };
  const attempt: Attempt = { id, receipt };
  try {
    await store.update((states) => {
      const previous = states[id];
      if (!mayBeOffered(previous)) return states;
      attempt.previous = previous;
      return { ...states, [id]: receipt };
    });
  } catch {
    // Never dispatch if even the fallback or primary write was refused.
    return "unsaved";
  }
  if (store.snapshot().data[id] !== receipt) return "pending";
  try {
    if (!stillCurrent()) {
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
