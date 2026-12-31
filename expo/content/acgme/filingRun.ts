/**
 * S-058, D-72 (D-13, D-26, D-39): what the filing screen does after each case. Two buttons drive it.
 *
 * - **Submit** files the case on screen. Once Gas reads it back on the resident's ACGME list (`filed` only after
 *   read-back), Gas opens the next ready case, which fills and shows its match card; the resident reviews it and taps
 *   Submit again. No "Next ready case" tap.
 * - **Submit all (n)** files the n ready cases one after another: open, fill, Submit as soon as every field reads back
 *   (D-39), read the list, next. It stops at the first case that needs the resident or does not read back, leaving that
 *   case open with its message, and says how many were filed. "Stop after this case" cancels between cases.
 *
 * Pure logic. The screen sends signals (the card is ready, the case needs the resident, the list read found it or not,
 * the resident cancelled) and carries out the one effect returned. Nothing here can mark a case filed: `filed` is only
 * a signal the screen sends after the saved filing status says so (filingStatus.ts).
 */
import { advance, Batch, current, finished, startBatch } from "./batch";
import { newNonce } from "./messageGuard";

export type FilingRun =
  | { mode: "one" }
  | {
      mode: "all";
      batch: Batch;
      cancelled: boolean;
      stopped?: string;
      /** Random, kept in memory only: route parameters carry it, and only the live run's token is accepted. */
      token: string;
    };

export const oneByOne: FilingRun = { mode: "one" };

export type RunSignal =
  /** The match card is filled and every field reads back as Gas filled it. */
  | { type: "cardReady"; caseId: string }
  /** The case needs the resident: fields to set, a form that does not match the map, a refused page, a failed tap. */
  | { type: "needsResident"; caseId: string; reason: string }
  /** The saved status says filed (the list read found it). `ready` is every case ready to file now, in order. */
  | { type: "filed"; caseId: string; ready: string[] }
  /** The list read after Submit did not find the case, or could not read the list. */
  | { type: "notFiled"; caseId: string; reason: string }
  | { type: "cancel" };

export type RunEffect =
  | { type: "none" }
  /** Press Submit on this case (Submit all only). */
  | { type: "submit"; caseId: string }
  /** Open this case next and carry `run` to it. */
  | { type: "open"; caseId: string; run: FilingRun }
  /** Stay on this case and tell the resident this. */
  | { type: "report"; message: string };

const none: RunEffect = { type: "none" };

/** The cases "Submit all" files, in order: the case on screen first, then the other ready cases. */
export function submitAllQueue(currentId: string, ready: string[]): string[] {
  return [currentId, ...ready.filter((id) => id !== currentId)].filter(
    (id, i, all) => all.indexOf(id) === i,
  );
}

/** The n in "Submit all (n)". The button is offered only when n is 2 or more (for one case it is Submit). */
export const submitAllCount = (currentId: string, ready: string[]) =>
  submitAllQueue(currentId, ready).length;

/** Only the resident's tap on "Submit all (n)" calls this (the screen's submitAll). */
export function startAll(
  currentId: string,
  ready: string[],
  token: string = newNonce(),
): FilingRun {
  return {
    mode: "all",
    batch: startBatch(submitAllQueue(currentId, ready)),
    cancelled: false,
    token,
  };
}

/** Whether Submit all is still filing (not stopped, not cancelled, not finished). */
export const filingAll = (run: FilingRun) =>
  run.mode === "all" && !run.cancelled && !run.stopped && !finished(run.batch);

const filedOf = (b: Batch) => `${b.filed.length} of ${b.queue.length} filed`;

/** "Filing 2 of 4…" while Submit all runs; otherwise empty. */
export function runProgress(run: FilingRun): string {
  if (run.mode !== "all" || run.stopped || finished(run.batch)) return "";
  const text = `Filing ${run.batch.at + 1} of ${run.batch.queue.length}…`;
  return run.cancelled ? `${text} Stopping after this case.` : text;
}

export function stepRun(
  run: FilingRun,
  signal: RunSignal,
): { run: FilingRun; effect: RunEffect } {
  if (signal.type === "cancel")
    return run.mode === "all" && !run.stopped && !finished(run.batch)
      ? { run: { ...run, cancelled: true }, effect: none }
      : { run, effect: none };

  // Submit, or a Submit all that already stopped: the resident taps each Submit.
  if (run.mode === "one" || run.stopped || finished(run.batch)) {
    if (signal.type !== "filed") return { run, effect: none };
    const next = signal.ready.find((id) => id !== signal.caseId);
    // With none left the Filed card already says "No other cases are ready to file."
    return next
      ? { run: oneByOne, effect: { type: "open", caseId: next, run: oneByOne } }
      : { run, effect: none };
  }

  // Submit all. Any signal about another case is stale and ignored.
  if (current(run.batch) !== signal.caseId) return { run, effect: none };
  if (signal.type === "cardReady")
    return run.cancelled
      ? { run, effect: none }
      : { run, effect: { type: "submit", caseId: signal.caseId } };
  if (signal.type === "needsResident" || signal.type === "notFiled") {
    const message = `Submit all stopped at ${signal.caseId}: ${signal.reason} ${filedOf(run.batch)}.`;
    return {
      run: { ...run, stopped: message },
      effect: { type: "report", message },
    };
  }
  // Filed: count it, then the next case in the queue.
  const batch = advance(run.batch, signal.caseId, "filed");
  if (finished(batch)) {
    const done: FilingRun = { ...run, batch };
    return {
      run: done,
      effect: {
        type: "report",
        message: `Submit all finished: ${filedOf(batch)}.`,
      },
    };
  }
  if (run.cancelled) {
    const message = `Submit all stopped by you: ${filedOf(batch)}.`;
    return {
      run: { ...run, batch, stopped: message },
      effect: { type: "report", message },
    };
  }
  const next = current(batch)!;
  if (!signal.ready.includes(next)) {
    const message = `Submit all stopped: ${next} is no longer ready to file. ${filedOf(batch)}.`;
    return {
      run: { ...run, batch, stopped: message },
      effect: { type: "report", message },
    };
  }
  const carried: FilingRun = { ...run, batch };
  return {
    run: carried,
    effect: { type: "open", caseId: next, run: carried },
  };
}

/**
 * U3.4 (S-058): what the Submit all report lists under its one line: the cases filed (read back on the list), and,
 * when the run stopped, the case it stopped at and why, in the report's own words. Null while it is still filing, or
 * for Submit one by one. Nothing here marks a case filed: `filed` is the batch's list, which only the filed signal
 * (the saved status after read-back) adds to.
 */
export type RunSummary = { filed: string[]; stoppedAt?: string; why?: string };

export function runSummary(run: FilingRun): RunSummary | null {
  if (run.mode !== "all") return null;
  const filed = [...run.batch.filed];
  if (!run.stopped) return finished(run.batch) ? { filed } : null;
  const at = current(run.batch);
  const why = run.stopped
    .replace(/^Submit all stopped(?: at G-[A-Z0-9]+| by you)?:\s*/, "")
    .replace(/\s*\d+ of \d+ filed\.$/, "")
    .trim();
  return {
    filed,
    ...(at ? { stoppedAt: at } : {}),
    why: why || "You stopped it.",
  };
}

/**
 * "Stay on this case" while the next case is about to open: Submit all ends here, with the count. With `why`, the run
 * ends for that reason instead (the resident left the filing screen before the next case opened).
 */
export function stopNow(
  run: FilingRun,
  why?: string,
): { run: FilingRun; effect: RunEffect } {
  if (run.mode !== "all" || run.stopped) return { run, effect: none };
  const message = why
    ? `Submit all stopped: ${why} ${filedOf(run.batch)}.`
    : `Submit all stopped by you: ${filedOf(run.batch)}.`;
  return {
    run: { ...run, cancelled: true, stopped: message },
    effect: { type: "report", message },
  };
}

/**
 * Why Submit all stops on the case on screen when no other signal would come (S-058 review): the run lands on a case
 * whose preparation or log entry must be confirmed first, or that is already submitted or filed, or the screen cannot
 * press Submit. Without this the progress line would stay on "Filing 2 of 4…".
 */
export const STALL_REASONS = {
  reconcile: "it needs checking in Log (To finish) first.",
  preparation: "its preparation has unanswered details to confirm first.",
  alreadyFiled: "it was already submitted or filed.",
  held: "look for it on your ACGME list first.",
  leftBefore: "Gas filled its form earlier and the form was left. If it is not on your ACGME list, tap Submit in Gas.",
  replaced: "ACGME's spelling took the place of a word on it. Check it below, then tap Submit in Gas.",
  byPage: "ACGME's page has a value on it that Gas did not put there. Check it below, then tap Submit in Gas.",
  notInFront:
    "Gas did not press Submit because the screen was locked or another screen was open.",
  noCard: "Gas did not press Submit because the match card was not ready.",
  noPage: "Gas did not press Submit because ACGME's page was not open.",
} as const;

/** The needsResident signal that ends Submit all on this case, or null when Submit all is not filing this case. */
export function stallSignal(
  run: FilingRun,
  caseId: string,
  reason: keyof typeof STALL_REASONS,
): RunSignal | null {
  if (run.mode !== "all" || !filingAll(run) || current(run.batch) !== caseId)
    return null;
  return { type: "needsResident", caseId, reason: STALL_REASONS[reason] };
}

/** Why the screen cannot press Submit for Submit all now, or null when it can. */
export function submitHold(s: {
  card: boolean;
  page: boolean;
  inFront: boolean;
}): keyof typeof STALL_REASONS | null {
  if (!s.inFront) return "notInFront";
  if (!s.card) return "noCard";
  if (!s.page) return "noPage";
  return null;
}

/**
 * D-13, D-72 (S-058 review): the Submit all run that is filing now, in memory only. The screen writes it on every
 * change of its run (holdRun) and drops it when the run stops, is cancelled, finishes or the screen goes away without
 * handing the run to the next case (releaseRun). Route parameters alone never make an active run: parseRun accepts
 * them only when they name this run's token, queue and position. A link from outside Gas, or a screen re-created after
 * the run ended, gets one-by-one.
 */
let live: { token: string; queue: string[]; at: number } | null = null;

export function holdRun(run: FilingRun): void {
  if (run.mode !== "all") return;
  if (interrupted && interrupted.token !== run.token) interrupted = null;
  if (filingAll(run))
    live = { token: run.token, queue: [...run.batch.queue], at: run.batch.at };
  else if (live?.token === run.token) live = null;
}

/** Drop the live run (only this run's, when a token is given). */
export function releaseRun(token?: string): void {
  if (token === undefined || live?.token === token) live = null;
}

/** S-823: the File to ACGME screens that are open, in memory only. A screen calls it as an effect. */
let screens = 0;
export const filingScreen = () => {
  screens++;
  return () => void screens--;
};
export const filingScreenOpen = () => screens > 0;

const CASE_ID = /^G-[2-9A-HJ-NP-Z]{5}$/;

/** Route parameters that carry a running Submit all to the next case's screen. */
export function runParams(run: FilingRun): Record<string, string> {
  if (run.mode !== "all" || run.stopped || run.cancelled) return {};
  return {
    all: run.batch.queue.join(","),
    at: String(run.batch.at),
    run: run.token,
  };
}

/**
 * The run for the case on screen, from its route parameters. Anything malformed, a queue whose current case is not
 * this one, or parameters that do not name the live run (holdRun) give the one-by-one run: a stale, hand-typed or
 * outside link can never start submitting.
 */
export function parseRun(
  caseId: string,
  params: {
    all?: string | string[];
    at?: string | string[];
    run?: string | string[];
  },
): FilingRun {
  const all = typeof params.all === "string" ? params.all : "";
  const at = typeof params.at === "string" ? Number(params.at) : NaN;
  const token = typeof params.run === "string" ? params.run : "";
  if (!all || !Number.isInteger(at) || at < 0) return oneByOne;
  if (
    !live ||
    !token ||
    token !== live.token ||
    live.at !== at ||
    live.queue.join(",") !== all
  )
    return oneByOne;
  const queue = all.split(",");
  if (
    queue.length < 2 ||
    !queue.every((id) => CASE_ID.test(id)) ||
    new Set(queue).size !== queue.length ||
    at >= queue.length ||
    queue[at] !== caseId
  )
    return oneByOne;
  return {
    mode: "all",
    batch: { ...startBatch(queue), at, filed: queue.slice(0, at) },
    cancelled: false,
    token,
  };
}

/**
 * S-067b (review run 140, F5): the filing screen went away while Submit all was still filing and did not hand the run
 * to the next case (a store error or reload re-creates the screen, or the resident left). The run ends as before
 * (releaseRun), and the case it was on remembers why, in memory only, so the re-created screen says so instead of
 * silently showing one-by-one. Nothing here presses Submit or marks a case filed.
 */
let interrupted: {
  token: string;
  caseId: string;
  message: string;
  at: number;
} | null = null;
export const INTERRUPTED_MS = 10 * 60 * 1000;

export function interruptRun(run: FilingRun, now: number = Date.now()): void {
  if (run.mode !== "all") return;
  releaseRun(run.token);
  const caseId = current(run.batch);
  if (!filingAll(run) || !caseId) return;
  interrupted = {
    token: run.token,
    caseId,
    message: `Submit all stopped: the filing screen closed or reloaded. ${filedOf(run.batch)}. Check this case's status first; tap Submit only if it does not already say Submitted or Filed.`,
    at: now,
  };
}

/** The interrupted-run line for this case, for ten minutes after it stopped; empty otherwise. */
export function interruptedFor(
  caseId: string,
  now: number = Date.now(),
): string {
  if (!interrupted || now - interrupted.at > INTERRUPTED_MS) return "";
  return interrupted.caseId === caseId ? interrupted.message : "";
}

/** The resident acted on the case (Submit or Submit all): the line has done its job. */
export function clearInterrupted(): void {
  interrupted = null;
}
