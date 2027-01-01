/**
 * S-823 (D-150): when Gas may take an update over the air: only when no case is In room, nothing is being filed and no
 * crisis event is running. Pure; services/updateHold.ts acts on it, About this build says it.
 */
import { CRISIS_EVENT_LIMIT_MS } from "../utils/crisisSteps";
import type { CrisisSession } from "../services/data";
import type { Snapshot } from "../services/store";
import { type FilingState, isBeingFiled } from "./acgme/filingStatus";
import { roomCase } from "./caseNow";
import type { GasCase } from "./caseWorkspace";
import { isSample } from "./sample";
import { localDate } from "./serviceDay";
import { inRoomLately, isOpen } from "./todayCases";

/** Why not now. "unread": Gas has not read its records yet; "damaged": it cannot. Either way it does not know. */
export type Busy = "room" | "filing" | "crisis" | "unread" | "damaged";
export type Moment = {
  pages: Snapshot<GasCase[]>;
  filing: Snapshot<Record<string, FilingState>>;
  crisis: Snapshot<CrisisSession[]>;
  /** A File to ACGME screen is open: a form can be filled with nothing of it saved yet. */
  filingOpen: boolean;
  /** The page in front. The v1.0.0 crisis cards keep their ticks on the page only, so an open crisis page counts. */
  path: string;
  /** The tab under it: a tool, a drug page or a calculator opened from the OR tab lies over the case. */
  tab: string;
};

/** The five tabs. "/library" alone: a page of the Library ("/library/id") opens over any tab. */
export const isTab = (path: string) => /^\/((today|plan|or|log)(\/|$)|library\/?$)/.test(path);

/** Either way from now: a clock that was ahead as the event began is set back, and nothing waits for that day. */
const runs = (e: CrisisSession, now: number) => Math.abs(now - (e.resumedAt ?? e.startedAt)) < CRISIS_EVENT_LIMIT_MS;

export function busyNow({ pages, filing, crisis, filingOpen, path, tab }: Moment, now: number): Busy | null {
  // A drug page or a tool opened from a crisis page lies over it.
  if ([path, tab].some((p) => /\/crisis(\/|$)/.test(p)) || crisis.data.some((e) => runs(e, now))) return "crisis";
  if (pages.data.some((c) => isOpen(c) && inRoomLately(c, now))) return "room";
  // The OR tab shows the day's case as In room, though only work on it marks it so (S-241).
  if (/^\/or(\/|$)/.test(tab)) {
    const shown = roomCase(pages.data, localDate(new Date(now)));
    if (shown && !isSample(shown.draft)) return "room";
  }
  if (filingOpen || Object.values(filing.data).some((s) => isBeingFiled(s, now))) return "filing";
  const read = [pages, filing, crisis];
  return read.some((s) => !s.loaded) ? "unread" : read.some((s) => s.error) ? "damaged" : null;
}

/** What waits: an update's id, the version before one that could not start, or the newer bundle of the installed build. */
export const PREVIOUS = "previous";
export const BUILT_IN = "built-in";
export type Waiting = string | null;

/**
 * What keeps it waiting. Damaged records may stay so until another version of Gas reads them, so they do not keep back the
 * bundle of a build that was installed, or the version that ran before an update that could not start. A new update they do.
 */
export const heldBy = (waiting: Waiting, busy: Busy | null): Busy | null =>
  busy === "damaged" && (waiting === BUILT_IN || waiting === PREVIOUS) ? null : busy;

const WHILE: Record<Busy, string> = {
  room: "a case is In room",
  filing: "a case is being filed",
  crisis: "a crisis event is running or its page is open",
  unread: "Gas is reading your cases",
  damaged: "Gas cannot read your cases",
};
/** The line on About this build. */
export function updateLine(waiting: Waiting, busy: Busy | null, passed = false): string {
  if (!waiting && passed) return "The newest update cannot be taken by this version of Gas. The one after it can.";
  if (!waiting)
    return busy ? `No update is waiting. Gas does not look for one while ${WHILE[busy]}.` : "No update is waiting.";
  const what =
    waiting === PREVIOUS
      ? "The last update did not start. The version before it"
      : waiting === BUILT_IN
        ? "The newer version inside this build"
        : `Update ${waiting.slice(0, 8)}`;
  const held = heldBy(waiting, busy);
  return held ? `${what} waits while ${WHILE[held]}.` : `${what} is ready. Close Gas and open it again to use it.`;
}
