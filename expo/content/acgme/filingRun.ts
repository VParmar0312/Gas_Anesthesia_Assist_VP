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

export type FilingRun =
  | { mode: "one" }
  | { mode: "all"; batch: Batch; cancelled: boolean; stopped?: string };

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

export function startAll(currentId: string, ready: string[]): FilingRun {
  return {
    mode: "all",
    batch: startBatch(submitAllQueue(currentId, ready)),
    cancelled: false,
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

/** "Stay on this case" while the next case is about to open: Submit all ends here, with the count. */
export function stopNow(run: FilingRun): { run: FilingRun; effect: RunEffect } {
  if (run.mode !== "all" || run.stopped) return { run, effect: none };
  const message = `Submit all stopped by you: ${filedOf(run.batch)}.`;
  return {
    run: { ...run, cancelled: true, stopped: message },
    effect: { type: "report", message },
  };
}

const CASE_ID = /^G-[2-9A-HJ-NP-Z]{5}$/;

/** Route parameters that carry a running Submit all to the next case's screen. */
export function runParams(run: FilingRun): Record<string, string> {
  if (run.mode !== "all" || run.stopped || run.cancelled) return {};
  return { all: run.batch.queue.join(","), at: String(run.batch.at) };
}

/**
 * The run for the case on screen, from its route parameters. Anything malformed, or a queue whose current case is not
 * this one, gives the one-by-one run: a stale or hand-typed link can never start submitting.
 */
export function parseRun(
  caseId: string,
  params: { all?: string | string[]; at?: string | string[] },
): FilingRun {
  const all = typeof params.all === "string" ? params.all : "";
  const at = typeof params.at === "string" ? Number(params.at) : NaN;
  if (!all || !Number.isInteger(at) || at < 0) return oneByOne;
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
  };
}
