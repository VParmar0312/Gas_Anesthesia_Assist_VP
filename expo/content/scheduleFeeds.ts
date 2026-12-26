/**
 * K-34 (packet 027, D-62, D-63): connected calendar feeds, the part that is pure. What is kept on the phone: for each
 * feed a label, the host and when it was last read; and the de-identified shifts (content/schedule.ts). The link itself
 * is a bearer secret and is never part of this state: it lives in the Keychain only (services/scheduleFeedCore.ts).
 */
import { services, type Service } from "./rotations";
import {
  shiftKinds,
  dayLine,
  shiftsOn,
  type FeedResult,
  type Shift,
} from "./schedule";
import { dateTitleIn, dayTitleIn, monthTitle } from "../utils/dayTitle";

export type FeedMeta = {
  /** Also the `source` of its shifts, so disconnecting removes exactly them. */
  id: string;
  /** "QGenda", "Amion", "Google Calendar", "Outlook" or the host. */
  label: string;
  host: string;
  connectedAt: string;
  /** ISO time of the last read that worked. */
  updatedAt: string;
  /** ISO time of the last read that failed after `updatedAt`; cleared by the next read that works. */
  failedAt?: string;
};
export type ScheduleState = { feeds: FeedMeta[]; shifts: Shift[] };
export const emptySchedule: ScheduleState = { feeds: [], shifts: [] };

/** D-63: read again when Gas opens or comes back, and while it is open, once the last read is 6 hours old. */
export const REFRESH_MS = 6 * 60 * 60 * 1000;
export const MAX_FEED_BYTES = 5_000_000;
/** The longest label isFeedMeta keeps. */
export const MAX_FEED_LABEL = 80;

const str = (v: unknown, max = 200) => typeof v === "string" && v.length <= max;
const iso = (v: unknown) =>
  typeof v === "string" && !Number.isNaN(Date.parse(v));

function isShift(v: unknown): v is Shift {
  const s = v as Shift;
  return (
    !!s &&
    typeof s === "object" &&
    str(s.id, 600) &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(s.date)) &&
    str(s.end, 16) &&
    typeof s.allDay === "boolean" &&
    (s.start === undefined || /^\d{2}:\d{2}$/.test(String(s.start))) &&
    (shiftKinds as readonly string[]).includes(s.kind) &&
    (services as readonly string[]).includes(s.service) &&
    str(s.title, 60) &&
    (s.site === undefined || str(s.site, 40)) &&
    (s.attending === undefined || (str(s.attending, 120) && s.attending.trim() !== "")) &&
    str(s.source, 80)
  );
}

function isFeedMeta(v: unknown): v is FeedMeta {
  const f = v as FeedMeta;
  return (
    !!f &&
    typeof f === "object" &&
    str(f.id, 80) &&
    str(f.label, MAX_FEED_LABEL) &&
    str(f.host, 200) &&
    // K-48: only a bare host name is ever stored (no query, userinfo, path or port)
    /^[a-z0-9.-]+$/i.test(f.host as string) &&
    iso(f.connectedAt) &&
    iso(f.updatedAt) &&
    (f.failedAt === undefined || iso(f.failedAt)) &&
    // The link never belongs here; a value that carries one is refused rather than kept.
    !("link" in f) &&
    !("url" in f)
  );
}

export function isScheduleState(v: unknown): v is ScheduleState {
  const s = v as ScheduleState;
  return (
    !!s &&
    typeof s === "object" &&
    Array.isArray(s.feeds) &&
    s.feeds.every(isFeedMeta) &&
    Array.isArray(s.shifts) &&
    s.shifts.every(isShift)
  );
}

/** A name for the feed from its host; the rest of the link is never shown. */
export function feedLabel(host: string): string {
  const h = host.toLowerCase();
  if (/(^|\.)qgenda\.com$/.test(h)) return "QGenda";
  if (/(^|\.)amion\.com$/.test(h)) return "Amion";
  if (/(^|\.)google\.com$/.test(h)) return "Google Calendar";
  if (
    /(^|\.)(outlook\.com|office365\.com|outlook\.office\.com|live\.com)$/.test(
      h,
    )
  )
    return "Outlook";
  // Review: a host may be 200 characters but a label only 80, so a long host is shortened rather than refused.
  return host.length > MAX_FEED_LABEL
    ? `${host.slice(0, MAX_FEED_LABEL - 1)}\u2026`
    : host;
}

/** C1.3 (S-135): "Jul 2026" from a day, through the one formatter (utils/dayTitle.ts monthTitle). */
const month = (date: string) => monthTitle(date.slice(0, 7));
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** "Found 212 assignments, Jul 2026 to Jun 2027: 13 rotations, 48 call shifts, 30 days off" (packet 027 §4). */
export function previewLine(r: FeedResult): string {
  const s = r.shifts;
  if (!s.length) return "Found no assignments in this calendar.";
  const count = (k: Shift["kind"][]) =>
    s.filter((x) => k.includes(x.kind)).length;
  const last = s.reduce((m, x) => (x.date > m ? x.date : m), s[0].date);
  const parts = [
    plural(count(["rotation"]), "rotation", "rotations"),
    plural(count(["callIn", "callHome"]), "call shift", "call shifts"),
    plural(count(["off"]), "day off", "days off"),
  ];
  const skipped = r.skipped.looksLikePatient
    ? `. ${plural(r.skipped.looksLikePatient, "event", "events")} that looked like patient details left out`
    : "";
  return `Found ${plural(s.length, "assignment", "assignments")}, ${month(s[0].date)} to ${month(last)}: ${parts.join(", ")}${skipped}.`;
}

/** The next days of a preview, one line each, only days with something on them. */
export function nextDays(
  shifts: readonly Shift[],
  today: string,
  days = 7,
): { date: string; line: string }[] {
  const out: { date: string; line: string }[] = [];
  const t0 = Date.parse(`${today}T00:00:00Z`);
  for (let i = 0; i < days; i++) {
    const date = new Date(t0 + i * 86_400_000).toISOString().slice(0, 10);
    const line = dayLine(shifts, date);
    if (line) out.push({ date, line });
  }
  return out;
}

/**
 * S-203 (rule 8): the preview's next days as the Connect card draws them, each day in words as rotations.tsx writes
 * it ("Sun 10 Jan: CA-2 OB Anesthesia Rotation", the year only outside today's). `date` stays the stored YYYY-MM-DD
 * day, used as the key; nextDays and its lines are unchanged.
 */
export function previewDays(
  shifts: readonly Shift[],
  today: string,
  days = 7,
): { date: string; text: string }[] {
  return nextDays(shifts, today, days).map((d) => ({
    date: d.date,
    text: `${dayTitleIn(d.date, today)}: ${d.line}`,
  }));
}

/**
 * K-35: Plan's line for tomorrow, "Tomorrow: Obstetric at Main" (packet 027 §4), from the day's most telling shift
 * (the order of dayLine). Off and post-call say so; a day with nothing on it has no line.
 */
export function tomorrowLine(
  shifts: readonly Shift[],
  tomorrow: string,
): string | undefined {
  const order: Shift["kind"][] = [
    "off",
    "postCall",
    "callIn",
    "or",
    "callHome",
    "clinic",
    "didactics",
    "rotation",
    "other",
  ];
  const s = [...shiftsOn(shifts, tomorrow)].sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
  )[0];
  if (!s) return undefined;
  if (s.kind === "off") return "Tomorrow: off";
  if (s.kind === "postCall") return "Tomorrow: post-call";
  const service = s.service === "Other" ? "" : s.service;
  const what =
    s.kind === "callIn" || s.kind === "callHome"
      ? [service, s.kind === "callHome" ? "home call" : "call"]
          .filter(Boolean)
          .join(" ")
      : service || s.title;
  return `Tomorrow: ${what}${s.site ? ` at ${s.site}` : ""}`;
}

/** The day's most telling working shift (the order of dayLine), or none on an off or post-call day. */
function workShift(shifts: readonly Shift[], date: string): Shift | undefined {
  const order: Shift["kind"][] = ["callIn", "or", "callHome", "clinic", "rotation"];
  const on = shiftsOn(shifts, date);
  if (on.some((s) => s.kind === "off" || s.kind === "postCall")) return undefined;
  return on
    .filter((s) => order.includes(s.kind))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
}

/** K-35: the service a case started on this day belongs to, from the calendar (none for "Other"). */
export function dayService(shifts: readonly Shift[], date: string): Service | undefined {
  const s = workShift(shifts, date);
  return s && s.service !== "Other" ? s.service : undefined;
}

/**
 * K-35, D-09: the calendar's site for a case on this day, only when it is a site the resident has already logged
 * (compared without case or spacing) and in that logged spelling, because the ACGME form matches the program's own
 * site list exactly. A room or building name from the calendar is never filled in.
 */
export function daySite(
  shifts: readonly Shift[],
  date: string,
  loggedSites: readonly string[],
): string | undefined {
  const site = workShift(shifts, date)?.site;
  if (!site) return undefined;
  const key = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();
  return loggedSites.find((l) => l.trim() && key(l) === key(site));
}

/**
 * K-35, D-79: attendings the calendar names for this day, offered as suggestions next to the attending field and never
 * filled in. Only names that are still among the resident's logged attendings (compared without case or spacing), in
 * that logged spelling, because the ACGME form matches its attending list exactly. None on an off or post-call day.
 */
export function dayAttendings(
  shifts: readonly Shift[],
  date: string,
  loggedAttendings: readonly string[],
): string[] {
  const on = shiftsOn(shifts, date);
  if (on.some((s) => s.kind === "off" || s.kind === "postCall")) return [];
  const key = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();
  const out: string[] = [];
  for (const s of on) {
    if (!s.attending) continue;
    const logged = loggedAttendings.find((l) => l.trim() && key(l) === key(s.attending!));
    if (logged && !out.includes(logged)) out.push(logged);
  }
  return out;
}

/** K-35a: one calendar attending offered as a tap: `next` is the attending value the tap sets (never set without it). */
export type AttendingOffer = { name: string; selected: boolean; next: string };

/**
 * K-35a, D-79: the taps offered next to an attending picker for `names` (dayAttendings output, so only already-logged
 * attendings in the logged spelling). `current` is the picker's value. Where the screen shows the chosen attending
 * elsewhere (QuickLog, the board card) the chosen name is not offered again (`keepChosen` false); where it does not
 * (Capture; paste-plan when its Attending field is hidden) it stays as a selected tap and a second tap clears the choice (`keepChosen` true).
 */
export function calendarOffers(
  names: readonly string[],
  current: string,
  keepChosen = false,
): AttendingOffer[] {
  const now = current.trim();
  return names.flatMap((name) => {
    const selected = name === now;
    if (selected && !keepChosen) return [];
    return [{ name, selected, next: selected ? "" : name }];
  });
}

/**
 * Replace one feed's shifts (by source) and keep every other connected feed's. Review: only feeds in `state.feeds`
 * keep shifts, so a feed that is not (or no longer) connected never leaves any behind.
 */
export function withFeedShifts(
  state: ScheduleState,
  feedId: string,
  shifts: readonly Shift[],
): Shift[] {
  const connected = new Set(state.feeds.map((f) => f.id));
  return [
    ...state.shifts.filter(
      (s) => s.source !== feedId && connected.has(s.source),
    ),
    ...(connected.has(feedId) ? shifts : []).map((s) => ({
      ...s,
      // The occurrence part of the id (event order and start, K-49) stays; the feed part becomes this feed, so ids hold across refreshes.
      id: `${feedId}${s.id.includes("|") ? s.id.slice(s.id.indexOf("|")) : `|${s.id}`}`.slice(
        0,
        600,
      ),
      source: feedId,
    })),
  ].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.start ?? "").localeCompare(b.start ?? ""),
  );
}

/** A feed is due when its last attempt, worked or failed, is older than REFRESH_MS. */
export function feedDue(f: FeedMeta, now: Date): boolean {
  const last = Math.max(
    Date.parse(f.updatedAt),
    f.failedAt ? Date.parse(f.failedAt) : 0,
  );
  return now.getTime() - last >= REFRESH_MS;
}

/** "Updated 14:05" today, "Updated 12 Dec" before; a failed read since adds when it last worked. */
export function feedStatus(f: FeedMeta, today: string): string {
  const at = (s: string) => {
    const d = new Date(s);
    const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return local === today
      ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      : // C1.3 (S-135): "12 Dec", the one formatter's date with no year.
        dateTitleIn(local, local);
  };
  return f.failedAt
    ? `Could not read it at ${at(f.failedAt)}; showing the copy from ${at(f.updatedAt)}`
    : `Updated ${at(f.updatedAt)}`;
}
