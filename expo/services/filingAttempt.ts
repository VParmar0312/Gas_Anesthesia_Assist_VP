/** D-31f. A tap is durable before the web view can act on it. A restart
 * always resumes at list confirmation, even if the page reply was lost. */
import { listDate } from "../content/acgme/caseDate";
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
    } else if (previous) next[id] = previous;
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
