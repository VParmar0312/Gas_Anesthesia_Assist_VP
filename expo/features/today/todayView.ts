/**
 * S-006 (packet 006, ops/v3/fable/04-DESIGN-SYSTEM.md §6.1): what Today shows, as plain data. Today answers one
 * question, "what is next for me?": the next case as the hero, the rest folded behind one row, this week's logging as
 * bars, and the share of ACGME minimums on pace. Pure functions over the stores, so each rule has a test
 * (tests/today-view.test.ts); the screen only draws them. No clinical content is made here: a checklist line is shown
 * as the case already holds it.
 */
import type { CaseStage } from "../../components/flow/model";
import { checklistProgress, nextAction, plannedAnesthesia } from "../../content/caseSections";
import { caseDiff, caseMarks, dayWord, sameName } from "../../content/caseName";
import { knownFacts, type CaseAsk, type GasCase } from "../../content/caseWorkspace";
import { roomCase } from "../../content/caseNow";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { FilingState } from "../../content/acgme/filingStatus";
import { byStanding, type PaceRow } from "../../content/acgme/pace";
import { addDays } from "../../content/serviceDay";
import { toFinish, upcoming } from "../../content/todayCases";
import { filedInWeek, loggedInWeek, weekOf } from "../../content/week";
import { counted } from "../../utils/counted";
import { dayTitleIn } from "../../utils/dayTitle";
export { mondayOf } from "../../content/week";

export interface TodayCase {
  /** Stable key for the list. */
  key: string;
  title: string;
  /** S-242: on a folded row, which draws neither `when` nor the facts: what separates it from a case of the same name. */
  mark?: string;
  when: string;
  facts: string[];
  /** C2.R: the attending as the facts write it, so the hero card can draw it beside the day (CaseCard). */
  attending?: string;
  done: number;
  total: number;
  stage: CaseStage;
  owed: string[];
  /** The first unticked checklist line, markup removed. */
  next?: string;
  href: string;
  /** S-948: the id of the case in the room, whose page is the OR tab (features/case/useRoomPage.ts). */
  inRoom?: string;
}

export interface WeekDay {
  /** YYYY-MM-DD */
  date: string;
  /** One letter, Monday first: M T W T F S S. */
  letter: string;
  logged: number;
}

export interface TodayView {
  hero?: TodayCase;
  /** Everything else that is next, in the same order: later cases today and tomorrow, then cases to finish. */
  more: TodayCase[];
  week: { days: WeekDay[]; logged: number; filed: number };
}

/** Checklist lines keep their bold markers for doses on the case page; a one-line preview drops them. */
export const plainLine = (s: string) =>
  s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

/** Up to four short facts from the case's own ACGME draft: technique, ASA, age band, attending. A fact the case still
 * asks for (`asks`) is not shown (B04). */
export function caseFacts(d: AcgmeCase, asks?: readonly CaseAsk[]): string[] {
  const { asa, ageBand } = knownFacts(d, asks);
  if (d.kind === "pain") return [d.pain, ageBand].filter(Boolean).slice(0, 4);
  return [
    d.anesthesia.join(" + "),
    asa,
    ageBand,
    d.attending.trim(),
  ]
    .filter(Boolean)
    .slice(0, 4);
}

/** S-242: an open case's facts, what separates it from another open case of the same name first. */
export function openCaseFacts(c: GasCase, cases: GasCase[]): string[] {
  const diff = caseDiff(c, cases);
  return [diff, ...caseFacts(c.draft, c.asks).filter((f) => f !== diff.replace(/\u00a0/g, " "))].filter(Boolean).slice(0, 4);
}

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function todayView({
  work,
  log,
  filing = {},
  today,
  acgme,
}: {
  work: GasCase[];
  log: AcgmeCase[];
  filing?: Record<string, FilingState>;
  today: string;
  /** A student keeps a personal log (B-18a): nothing is "owed" to ACGME, so no case is offered to finish. */
  acgme: boolean;
}): TodayView {
  const byId = new Map(work.map((c) => [c.id, c]));
  const room = roomCase(work, today)?.id;
  const next: TodayCase[] = upcoming(work, today).map((u, i, all) => {
    const c = byId.get(u.id)!;
    const twin = i > 0 && all.some((x) => x !== u && sameName(byId.get(x.id)!, c));
    const action = nextAction(c.checklist, plannedAnesthesia(c));
    return {
      key: `case-${u.id}`,
      title: u.title,
      mark: twin ? caseMarks(c, work, today).join(" · ") : undefined,
      when: dayWord(u.date, today),
      facts: openCaseFacts(c, work),
      attending: c.draft.attending.trim(),
      done: u.done,
      total: u.total,
      stage: u.date <= today ? "room" : u.done ? "preparing" : "planned",
      owed: [],
      next: action ? plainLine(action.text) : undefined,
      href: `/case/${u.id}`,
      ...(u.id === room ? { inRoom: u.id } : {}),
    };
  });
  const finish: TodayCase[] = (acgme ? toFinish(work, log, filing) : []).map(
    (f) => {
      const c = f.kind === "case" ? byId.get(f.id) : undefined;
      const progress = c
        ? checklistProgress(c.checklist, plannedAnesthesia(c))
        : { done: 0, total: 0 };
      // toFinish titles read "date · procedure"; the card shows the date as "when" instead, as Today's title writes a
      // day (U3.8, S-084: never the raw YYYY-MM-DD).
      const [date, ...rest] = f.title.split(" · ");
      return {
        key: `${f.kind}-${f.id}`,
        title: rest.join(" · ") || f.title,
        when: date === today ? "Today" : dayTitleIn(date, today),
        facts: c ? caseFacts(c.draft, c.asks) : [],
        attending: c?.draft.attending.trim(),
        done: progress.done,
        total: progress.total,
        stage: "toFinish",
        owed: f.owed,
        href: f.kind === "case" ? `/case/${f.id}` : "/(tabs)/log",
      };
    },
  );
  const all = [...next, ...finish];
  const week = weekOf(today);
  const days: WeekDay[] = LETTERS.map((letter, i) => {
    const date = addDays(week.start, i);
    return { date, letter, logged: log.filter((c) => c.date === date).length };
  });
  return {
    hero: all[0],
    more: all.slice(1),
    week: {
      days,
      logged: loggedInWeek(log, week),
      filed: filedInWeek(filing, week),
    },
  };
}

/**
 * The pace ring: how many ACGME minimums are met or on pace (content/acgme/pace.ts), as a whole percent. S-354: of those
 * that can be judged; `unsure` counts the others.
 */
export function paceSummary(rows: readonly Pick<PaceRow, "status">[]): {
  onPace: number;
  total: number;
  percent: number;
  unsure?: number;
} {
  const at = byStanding(rows);
  const onPace = at.onPace.length + at.met.length;
  const total = rows.length - at.unsure.length;
  return {
    onPace,
    total,
    percent: total ? Math.round((onPace / total) * 100) : 0,
    ...(at.unsure.length ? { unsure: at.unsure.length } : {}),
  };
}

/** The words under the ring. They name how many minimums it covers when that is not all of them. */
export function paceWords({ total, unsure }: { total: number; unsure?: number }): string {
  if (!unsure) return "of minimums on pace";
  return total ? `of ${counted(total, "minimum")} on pace` : "No pace from ACGME's numbers";
}

/** The "N more" row under the hero: what the folded rows are, in words. */
export function moreLabel(more: readonly TodayCase[]): string {
  const finish = more.filter((m) => m.stage === "toFinish").length;
  const cases = more.length - finish;
  const parts = [];
  if (cases) parts.push(`${cases} more ${cases === 1 ? "case" : "cases"}`);
  if (finish) parts.push(`${finish} to finish`);
  return parts.join(" · ");
}

/** S-055: Today's favorites strip shows at most this many; the rest stay one tap away in Library. */
export const TODAY_FAVORITES_MAX = 6;

/**
 * S-055 (owner feedback run 137): the saved favorites Today shows at its foot, in the order they were saved, skipping
 * ids no longer in the catalog. `more` counts the rest, which Library's Favorites list holds.
 */
export function todayFavorites<T extends { id: string }>(
  favorites: readonly string[],
  catalog: readonly T[],
  max = TODAY_FAVORITES_MAX,
): { shown: T[]; more: number } {
  const known = favorites
    .map((id) => catalog.find((e) => e.id === id))
    .filter((e): e is T => !!e);
  return { shown: known.slice(0, max), more: Math.max(0, known.length - max) };
}
