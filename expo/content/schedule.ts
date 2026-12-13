/**
 * K-32, K-33 (packet 027, D-62): a calendar subscription feed (QGenda, Amion, Google, Outlook or any iCalendar link)
 * read into daily shifts on the phone. Pure logic, no I/O: the fetch and the Keychain link live in
 * services/scheduleFeed.ts. RFC 5545 (2009) structure: VEVENT, DTSTART/DTEND (DTEND exclusive; all-day when VALUE=DATE),
 * TZID, RRULE, EXDATE, RECURRENCE-ID, STATUS:CANCELLED and folded lines.
 *
 * Privacy (D-07, K-33): only SUMMARY, DTSTART, DTEND, LOCATION, UID, RRULE, EXDATE, RECURRENCE-ID and STATUS are read.
 * DESCRIPTION, ATTENDEE, ORGANIZER, URL and attachments are never read or kept. Every kept string goes through the
 * on-device de-identifier; an event whose title or location holds an ID number, a date, a contact detail or an age over
 * 89 is dropped whole and counted, because a hospital calendar can carry patient details. Names are removed from the
 * kept text and the event stays.
 */
import { deidentify, type Finding } from "../utils/deidentify";
import { guessService, type Rotation, type Service } from "./rotations";

export const shiftKinds = [
  "rotation",
  "or",
  "callIn",
  "callHome",
  "postCall",
  "off",
  "didactics",
  "clinic",
  "other",
] as const;
export type ShiftKind = (typeof shiftKinds)[number];

export type Shift = {
  /** Stable across refreshes: source, UID and the occurrence's start. */
  id: string;
  /** Local date (YYYY-MM-DD) the shift starts, in the output time zone. */
  date: string;
  /** Local HH:MM; absent for all-day events. */
  start?: string;
  /** Local YYYY-MM-DDTHH:MM for timed events; the last day (inclusive, YYYY-MM-DD) for all-day events. */
  end: string;
  allDay: boolean;
  kind: ShiftKind;
  service: Service;
  /** De-identified title, at most 60 characters. */
  title: string;
  /** De-identified LOCATION, at most 40 characters. */
  site?: string;
  /** Feed label, e.g. "QGenda". */
  source: string;
};

export type FeedResult = {
  shifts: Shift[];
  skipped: { noDate: number; looksLikePatient: number; cancelled: number };
};

// ---------------------------------------------------------------------------------------------------------------
// Classifier. Rules first, in this order, because the earlier kinds are the more specific words: "Post-call (off)" is
// post-call, "Home call" is home call before "call", "Preop Clinic Rotation" is a rotation before a clinic.

const KIND_RULES: [ShiftKind, RegExp][] = [
  ["postCall", /\bpost[\s-]?call\b|^pc$/i],
  [
    "off",
    /\bvacation\b|\bpto\b|\boff\b(?!-)|\bholiday\b|\bsick\b|\bleave\b|\bcomp day\b|\bwellness day\b|\binterview day\b/i,
  ],
  ["callHome", /\bhome\b|\bback-?up\b|\bpager\b/i],
  [
    "callIn",
    /\bcall\b|\bnight\b|\bovernight\b|\bnight float\b|\b24 ?h(r|rs|ours?)?\b/i,
  ],
  [
    "rotation",
    /\brotation\b|\bblock\s*\d+\b|\bblock\)?\s*$|\(block\b|\belective\b/i,
  ],
  [
    "didactics",
    /\bgrand rounds\b|\blecture\b|\bdidactic|\bjournal club\b|\bm&m\b|\bmorbidity\b|\bsimulation\b|\bsim\b|\bboard (review|prep)\b|\bkeywords\b|\bite\b|\bhalf day\b|\bworkshop\b|\bmock oral\b/i,
  ],
  ["clinic", /\bclinic\b|\bpat\b|\bpre-?anesthesia testing\b/i],
  [
    "or",
    /\bor\b|\broom\b|\bsuite\b|\basc\b|\bendo|\bl&d\b|\blabou?r\b|\bdelivery\b|\b(ob|aps) day\b|\bday shift\b|\bcvor\b|\bnora\b|\bmri\b|\bsurgery center\b/i,
  ],
];

const NON_CLINICAL: ShiftKind[] = ["off", "postCall", "other"];

/** The kind and service of one event title. The service reuses the rotation guesser (D-10) with three feed rules. */
export function classify(title: string): { kind: ShiftKind; service: Service } {
  const kind = KIND_RULES.find(([, re]) => re.test(title))?.[0] ?? "other";
  return { kind, service: serviceFor(title, kind) };
}

function serviceFor(title: string, kind: ShiftKind): Service {
  if (NON_CLINICAL.includes(kind)) return "Other";
  const t = title.toLowerCase();
  if (/transplant/.test(t)) return "Other";
  if (/\bct\b|\bcvor\b|\bheart\b/.test(t)) return "Cardiac";
  // A block number names the rotation, not a nerve block.
  const guess = guessService(
    kind === "rotation" ? t.replace(/\bblock\s*\d*\b/g, " ") : t,
  );
  if (kind === "clinic" && guess !== "Pain medicine") return "Other";
  if (
    guess === "Other" &&
    (kind === "or" || kind === "callIn" || kind === "callHome")
  )
    return "General OR";
  return guess;
}

// ---------------------------------------------------------------------------------------------------------------
// Time zones without a dependency: Intl gives the offset of any IANA zone at an instant.

const pad = (n: number) => String(n).padStart(2, "0");

type Wall = { y: number; mo: number; d: number; h: number; mi: number };

function partsIn(t: number, tz: string): Wall {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const p = Object.fromEntries(
    f.formatToParts(new Date(t)).map((x) => [x.type, x.value]),
  );
  return {
    y: Number(p.year),
    mo: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour) % 24,
    mi: Number(p.minute),
  };
}

const wallUtc = (w: Wall) => Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi);

/** The instant at which the wall-clock time `w` happens in zone `tz` (two passes settle daylight-saving edges). */
function instantOf(w: Wall, tz: string): number {
  let t = wallUtc(w);
  for (let i = 0; i < 2; i++) t = wallUtc(w) - (wallUtc(partsIn(t, tz)) - t);
  return t;
}

function validZone(tz: string | undefined): string | undefined {
  if (!tz) return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return undefined;
  }
}

const dateOf = (w: Wall) => `${w.y}-${pad(w.mo)}-${pad(w.d)}`;
const timeOf = (w: Wall) => `${pad(w.h)}:${pad(w.mi)}`;

// ---------------------------------------------------------------------------------------------------------------
// Parsing.

type Prop = { value: string; params: Record<string, string> };
type Raw = Record<string, Prop[]>;

function unfold(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
}

function prop(line: string): [string, Prop] | null {
  // The name ends at the first ":" that is not inside a quoted parameter value.
  let q = false;
  let i = 0;
  for (; i < line.length; i++) {
    if (line[i] === '"') q = !q;
    else if (line[i] === ":" && !q) break;
  }
  if (i === 0 || i >= line.length) return null;
  const [name, ...ps] = line.slice(0, i).split(";");
  const params: Record<string, string> = {};
  for (const p of ps) {
    const j = p.indexOf("=");
    if (j > 0)
      params[p.slice(0, j).toUpperCase()] = p
        .slice(j + 1)
        .replace(/^"|"$/g, "");
  }
  return [name.toUpperCase(), { value: line.slice(i + 1), params }];
}

const unescape = (v: string) =>
  v
    .replace(/\\n/gi, " ")
    .replace(/\\([,;\\])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

type When = { wall: Wall; allDay: boolean; tz?: string; utc: boolean };

function when(p: Prop | undefined, calendarTz?: string): When | undefined {
  const m = p?.value.match(
    /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/,
  );
  if (!m) return undefined;
  const allDay = !m[4];
  return {
    wall: {
      y: Number(m[1]),
      mo: Number(m[2]),
      d: Number(m[3]),
      h: allDay ? 0 : Number(m[4]),
      mi: allDay ? 0 : Number(m[5]),
    },
    allDay,
    utc: !!m[7],
    tz: m[7] ? "UTC" : (validZone(p!.params.TZID) ?? calendarTz),
  };
}

/** The UTC instant of a timed value; floating times (no zone) are read in the output zone. */
const instant = (w: When, outTz: string) =>
  w.utc ? wallUtc(w.wall) : instantOf(w.wall, w.tz ?? outTz);

const DAY = 86_400_000;
const addDays = (w: Wall, n: number): Wall => {
  const t = new Date(Date.UTC(w.y, w.mo - 1, w.d + n, w.h, w.mi));
  return {
    y: t.getUTCFullYear(),
    mo: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    h: t.getUTCHours(),
    mi: t.getUTCMinutes(),
  };
};

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/** Start walls of a daily or weekly RRULE (other frequencies give the first occurrence only), within the window. */
function occurrences(
  first: Wall,
  rrule: string | undefined,
  exdates: Set<string>,
  window: [string, string],
): Wall[] {
  if (!rrule) return [first];
  const r = Object.fromEntries(
    rrule.split(";").map((kv) => {
      const [k, v] = kv.split("=");
      return [k.toUpperCase(), v ?? ""];
    }),
  );
  if (r.FREQ !== "DAILY" && r.FREQ !== "WEEKLY") return [first];
  const interval = Math.max(1, Number(r.INTERVAL) || 1);
  const count = r.COUNT ? Number(r.COUNT) : Infinity;
  const until = r.UNTIL?.match(/^(\d{4})(\d{2})(\d{2})/);
  const untilDate = until
    ? `${until[1]}-${until[2]}-${until[3]}`
    : "9999-12-31";
  const days =
    r.FREQ === "WEEKLY"
      ? (r.BYDAY
          ? r.BYDAY.split(",")
          : [BYDAY[new Date(wallUtc(first)).getUTCDay()]]
        ).map((d) => BYDAY.indexOf(d.replace(/^[+-]?\d+/, "")))
      : null;
  const out: Wall[] = [];
  let n = 0;
  for (let i = 0; i < 800 && n < count; i++) {
    const w = addDays(first, i);
    const date = dateOf(w);
    if (date > untilDate || date > window[1]) break;
    const dayIndex = Math.floor((wallUtc(w) - wallUtc(first)) / DAY);
    const inStep =
      days === null
        ? dayIndex % interval === 0
        : days.includes(new Date(wallUtc(w)).getUTCDay()) &&
          Math.floor(dayIndex / 7) % interval === 0;
    if (!inStep) continue;
    n++;
    if (date < window[0] || exdates.has(date)) continue;
    out.push(w);
  }
  return out;
}

const DROP_TYPES = new Set<Finding["type"]>([
  "ID",
  "DATE",
  "AGE>89",
  "CONTACT",
]);

/** De-identify a kept string; `null` when it holds something that points at a patient (drop the whole event). */
function keep(text: string, max: number): string | null {
  const { clean, findings } = deidentify(text);
  if (findings.some((f) => DROP_TYPES.has(f.type))) return null;
  // Names and places are removed from the kept text (the de-identifier reads "Pain Clinic" as a place name).
  return clean
    .replace(/\[[A-Z>0-9]+\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([-–,:)])/g, "$1")
    .replace(/^[\s\-–/,:·]+|[\s\-–/,:·(]+$/g, "")
    .slice(0, max);
}

const KIND_LABELS: Record<ShiftKind, string> = {
  rotation: "Rotation",
  or: "OR",
  callIn: "Call",
  callHome: "Home call",
  postCall: "Post-call",
  off: "Off",
  didactics: "Teaching",
  clinic: "Clinic",
  other: "Schedule",
};

export type ParseOptions = {
  source: string;
  /** Local date the feed is read on (YYYY-MM-DD); occurrences are kept from 400 days before to 400 days after it. */
  today: string;
  /** Output IANA time zone; defaults to the phone's. */
  tz?: string;
};

/**
 * Parse a calendar feed into shifts (K-32) with the privacy guard (K-33). Never throws on bad input: anything without
 * a usable date is counted in `skipped.noDate`.
 */
export function parseFeed(text: string, opts: ParseOptions): FeedResult {
  const outTz =
    validZone(opts.tz) ??
    Intl.DateTimeFormat().resolvedOptions().timeZone ??
    "UTC";
  const window: [string, string] = [
    new Date(Date.parse(`${opts.today}T00:00:00Z`) - 400 * DAY)
      .toISOString()
      .slice(0, 10),
    new Date(Date.parse(`${opts.today}T00:00:00Z`) + 400 * DAY)
      .toISOString()
      .slice(0, 10),
  ];
  const skipped = { noDate: 0, looksLikePatient: 0, cancelled: 0 };
  const events: Raw[] = [];
  let calendarTz: string | undefined;
  let ev: Raw | null = null;
  let depth = 0; // nested components (VALARM) inside an event are ignored
  for (const line of unfold(text)) {
    if (/^BEGIN:VEVENT$/i.test(line)) {
      ev = {};
      depth = 0;
    } else if (/^END:VEVENT$/i.test(line)) {
      if (ev) events.push(ev);
      ev = null;
    } else if (ev && /^BEGIN:/i.test(line)) depth++;
    else if (ev && /^END:/i.test(line)) depth--;
    else {
      const p = prop(line);
      if (!p) continue;
      if (!ev && p[0] === "X-WR-TIMEZONE")
        calendarTz = validZone(p[1].value.trim());
      if (ev && depth === 0) (ev[p[0]] ??= []).push(p[1]);
    }
  }

  // Overridden occurrences (RECURRENCE-ID) replace the master's occurrence on that date.
  const overridden = new Set<string>();
  for (const e of events) {
    const rid = when(e["RECURRENCE-ID"]?.[0], calendarTz);
    if (rid) overridden.add(`${e.UID?.[0]?.value ?? ""}|${dateOf(rid.wall)}`);
  }

  const byId = new Map<string, Shift>();
  for (const e of events) {
    const get = (k: string) => e[k]?.[0];
    if (/^CANCELLED$/i.test(get("STATUS")?.value ?? "")) {
      skipped.cancelled++;
      continue;
    }
    const start = when(get("DTSTART"), calendarTz);
    const rawTitle = unescape(get("SUMMARY")?.value ?? "");
    if (!start || !rawTitle) {
      skipped.noDate++;
      continue;
    }
    const endRaw = when(get("DTEND"), calendarTz);
    const title = keep(rawTitle, 60);
    const loc = get("LOCATION") ? unescape(get("LOCATION")!.value) : "";
    const site = loc ? keep(loc, 40) : "";
    if (title === null || site === null) {
      skipped.looksLikePatient++;
      continue;
    }
    const uid = get("UID")?.value ?? rawTitle;
    const isOverride = !!get("RECURRENCE-ID");
    const exdates = new Set<string>();
    for (const x of e.EXDATE ?? [])
      for (const v of x.value.split(",")) {
        const w = when({ value: v, params: x.params }, calendarTz);
        if (w) exdates.add(dateOf(w.wall));
      }
    const durationMs = endRaw
      ? instant(endRaw, outTz) - instant(start, outTz)
      : start.allDay
        ? DAY
        : 0;
    // Classified from the raw title in memory (never stored); only the de-identified title is kept.
    const { kind: titleKind, service } = classify(rawTitle);
    // A run of a week or more of all-day "OR" or "other" is a rotation block, whatever its name.
    const kind =
      start.allDay &&
      durationMs >= 7 * DAY &&
      ["or", "other", "clinic"].includes(titleKind)
        ? "rotation"
        : titleKind;
    const shown = title.length >= 3 ? title : KIND_LABELS[kind];
    for (const w of occurrences(
      start.wall,
      get("RRULE")?.value,
      exdates,
      window,
    )) {
      if (!isOverride && overridden.has(`${uid}|${dateOf(w)}`)) continue;
      let shift: Shift;
      if (start.allDay) {
        const days = Math.max(1, Math.round(durationMs / DAY));
        const date = dateOf(w);
        if (date < window[0] || date > window[1]) continue;
        shift = {
          id: `${opts.source}|${uid}|${date}`,
          date,
          end: dateOf(addDays(w, days - 1)),
          allDay: true,
          kind,
          service,
          title: shown,
          source: opts.source,
        };
      } else {
        const t0 = instant({ ...start, wall: w }, outTz);
        const s = partsIn(t0, outTz);
        const e2 = partsIn(t0 + Math.max(0, durationMs), outTz);
        if (dateOf(s) < window[0] || dateOf(s) > window[1]) continue;
        shift = {
          id: `${opts.source}|${uid}|${dateOf(s)}T${timeOf(s)}`,
          date: dateOf(s),
          start: timeOf(s),
          end: `${dateOf(e2)}T${timeOf(e2)}`,
          allDay: false,
          kind,
          service,
          title: shown,
          source: opts.source,
        };
      }
      if (site) shift.site = site;
      byId.set(shift.id, shift);
    }
  }
  const shifts = [...byId.values()].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.start ?? "").localeCompare(b.start ?? ""),
  );
  return { shifts, skipped };
}

/** Shifts that cover a local date: all-day ones by their date range, timed ones by the day they start. */
export function shiftsOn(shifts: readonly Shift[], date: string): Shift[] {
  return shifts.filter((s) =>
    s.allDay ? s.date <= date && date <= s.end : s.date === date,
  );
}

const KIND_WORDS: Record<ShiftKind, string> = {
  rotation: "",
  or: "",
  callIn: "call",
  callHome: "home call",
  postCall: "Post-call",
  off: "Off",
  didactics: "",
  clinic: "",
  other: "",
};

/**
 * One line for the top of Today (K-35): the day's most telling shift, e.g. "OB Night Call · 17:00 to 07:00 · Main".
 * A day shift beats the rotation block it sits in; off and post-call say so plainly.
 */
export function dayLine(
  shifts: readonly Shift[],
  date: string,
): string | undefined {
  const on = shiftsOn(shifts, date);
  const order: ShiftKind[] = [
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
  const s = [...on].sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
  )[0];
  if (!s) return undefined;
  if (s.kind === "off" || s.kind === "postCall") return KIND_WORDS[s.kind];
  const hours = s.start ? `${s.start} to ${s.end.slice(11)}` : "";
  return [s.title, hours, s.site].filter(Boolean).join(" · ");
}

/**
 * Feed rotations for the D-10 schedule: all-day rotation shifts as they are, and runs of 5 or more consecutive days of
 * the same clinical service (OR days and in-house call) collapsed into one block. A hand-made rotation that overlaps
 * wins: the feed block is left out.
 */
export function blocksFrom(
  shifts: readonly Shift[],
  handMade: readonly Rotation[] = [],
): Rotation[] {
  const out: Rotation[] = [];
  for (const s of shifts)
    if (s.kind === "rotation")
      out.push({
        id: `feed-${s.id}`,
        name: s.title,
        service: s.service,
        start: s.date,
        end: s.end,
      });
  const days = new Map<string, Service>();
  for (const s of shifts)
    if (
      (s.kind === "or" || s.kind === "callIn") &&
      s.service !== "General OR" &&
      !days.has(s.date)
    )
      days.set(s.date, s.service);
  const dates = [...days.keys()].sort();
  let runStart = 0;
  for (let i = 1; i <= dates.length; i++) {
    const prev = dates[i - 1];
    const next = dates[i];
    const contiguous =
      next !== undefined &&
      Date.parse(`${next}T00:00:00Z`) - Date.parse(`${prev}T00:00:00Z`) ===
        DAY &&
      days.get(next) === days.get(prev);
    if (!contiguous) {
      if (i - runStart >= 5)
        out.push({
          id: `feed-run-${dates[runStart]}`,
          name: days.get(prev)!,
          service: days.get(prev)!,
          start: dates[runStart],
          end: prev,
        });
      runStart = i;
    }
  }
  const overlaps = (a: Rotation, b: Rotation) =>
    a.start <= b.end && b.start <= a.end;
  return out
    .filter((r) => !handMade.some((h) => overlaps(h, r)))
    .filter((r, i, all) => !all.slice(0, i).some((o) => overlaps(o, r)))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Turn a pasted subscription link into the https URL to fetch; `null` for anything that is not a calendar link. */
export function feedUrl(link: string): string | null {
  const t = link.trim();
  const m = t.match(/^(webcals?|https?):\/\/([^\s/]+)(\/\S*)?$/i);
  if (!m) return null;
  if (/^http:$/i.test(`${m[1]}:`)) return null; // plain http would expose the link's token on the network
  return `https://${m[2]}${m[3] ?? ""}`;
}

/** The host of a link, the only part ever shown in a message (the rest is a bearer secret). */
export function feedHost(link: string): string {
  return link.trim().match(/^[a-z]+:\/\/([^\s/]+)/i)?.[1] ?? "";
}
