/**
 * K-32, K-33 (packet 027, D-62): a calendar subscription feed (QGenda, Amion, Google, Outlook or any iCalendar link)
 * read into daily shifts on the phone. Pure logic, no I/O: the fetch and the Keychain link live in
 * services/scheduleFeed.ts. RFC 5545 (2009) structure: VEVENT, DTSTART/DTEND (DTEND exclusive; all-day when VALUE=DATE),
 * TZID, VTIMEZONE (K-42), RRULE, EXDATE, RECURRENCE-ID, STATUS:CANCELLED and folded lines.
 *
 * Privacy (D-07, K-33): only SUMMARY, DTSTART, DTEND, LOCATION, UID, RRULE, EXDATE, RECURRENCE-ID and STATUS are read.
 * DESCRIPTION, ATTENDEE, ORGANIZER, URL and attachments are never read or kept. Every kept string goes through the
 * on-device de-identifier; an event whose title or location holds an ID number, a date, a contact detail or an age over
 * 89 is dropped whole and counted, because a hospital calendar can carry patient details. Names are removed from the
 * kept text and the event stays.
 *
 * K-35, D-79: the one exception is an attending the resident has already logged. When the raw title or location names
 * one (matchAttending, in memory), the shift keeps that attending in the resident's own logged spelling; the feed's
 * spelling is never kept, and a name that matches no logged attending is removed as before.
 */
import { deidentify, type Finding, isKnown, WORD_SURNAME } from "../utils/deidentify";
import { givenNames, surnameWords } from "../utils/givenNames";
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
  /**
   * K-35, D-79: an attending the resident had already logged when the feed was read, named in this event's title or
   * location, in the logged spelling (never the feed's). Only ever offered as a suggestion, never filled in.
   */
  attending?: string;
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
    /\bvac(ation)?\b|\bpto\b|\boff\b(?!-)|\bloa\b|\bfmla\b|\bout of (the )?office\b|\bhoneymoon\b|\bholiday\b|\bsick\b|\bleave\b|\bcomp day\b|\bwellness day\b|\binterview day\b/i,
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

/** S-591, S-602: home life in words the rules above know: "Call Mom", "Overnight Stay", "Escape room", "Package delivery". */
const PERSONAL =
  /\b(call|text|phone) (my |the )?(mom|mum|mother|dad|father|parents?|wife|husband|sister|brother|grand(ma|pa|mother|father)|dentist|doctor|bank|landlord|plumber|electrician|insurance|vet|daycare|(baby)?sitter|pharmacy)\b|\bovernight stay\b|\b(escape|living|dining|hotel|guest|laundry|dorm) room\b|\b(package|parcel|grocery|food|furniture|pizza|mattress|couch) delivery\b/i;
/** "Dinner or movie": the small word between two words, neither of them of the hospital ("cardiac or thoracic", "main or day"). */
const EITHER = /\b(\p{L}{3,}) or (\p{L}{3,})\b/gu;
const AT_WORK =
  /^(the|main|gen|general|cardiac|heart|thoracic|vascular|neuro|spine|ortho|peds|pediatric|trauma|robot|day|night|late|early|call|shift|room|coverage|team|block|week)$/i;

/** The kind and service of one event title. The service reuses the rotation guesser (D-10) with three feed rules. */
export function classify(typed: string): { kind: ShiftKind; service: Service } {
  if (PERSONAL.test(typed)) return { kind: "other", service: "Other" };
  const title = typed.replace(EITHER, (all, a: string, b: string) => (AT_WORK.test(a) || AT_WORK.test(b) ? all : `${a}, ${b}`));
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

// ---------------------------------------------------------------------------------------------------------------
// K-42: VTIMEZONE (RFC 5545 section 3.6.5). Outlook and Exchange name zones the Windows way ("Eastern Standard Time"),
// which Intl does not accept, and describe each one in a VTIMEZONE block. The block is the source of the offsets: no
// name table is kept here. Each STANDARD or DAYLIGHT part gives an onset (DTSTART, local time before the change), the
// offset after it (TZOFFSETTO) and an optional yearly RRULE (BYMONTH with BYDAY such as 1SU or -1SU, or BYMONTHDAY).

type TzRule = {
  start: Wall;
  from: number; // ms east of UTC before the onset
  to: number; // ms east of UTC after the onset
  rrule?: Record<string, string>;
  rdates: Wall[];
};
type VTimezone = { tzid: string; rules: TzRule[] };
/** Onsets kept per STANDARD or DAYLIGHT part (real zones list a handful; K-42 review). */
const MAX_RDATES = 200;

function rruleParts(v: string): Record<string, string> {
  return Object.fromEntries(
    v.split(";").map((kv) => {
      const [k, val] = kv.split("=");
      return [k.toUpperCase(), val ?? ""];
    }),
  );
}

function wallOf(v: string): Wall | undefined {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?Z?)?$/);
  if (!m) return undefined;
  return {
    y: Number(m[1]),
    mo: Number(m[2]),
    d: Number(m[3]),
    h: Number(m[4] ?? 0),
    mi: Number(m[5] ?? 0),
  };
}

function offsetMs(v: string | undefined): number | undefined {
  const m = v?.trim().match(/^([+-])(\d{2})(\d{2})(\d{2})?$/);
  if (!m) return undefined;
  const ms =
    (Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4] ?? 0)) * 1000;
  return m[1] === "-" ? -ms : ms;
}

/** The onset of a yearly rule in year `y` (a local wall time), or undefined when the rule does not fire that year. */
function yearlyOnset(rule: TzRule, y: number): Wall | undefined {
  const r = rule.rrule!;
  if (r.FREQ !== "YEARLY") return undefined;
  const mo = Number(r.BYMONTH) || rule.start.mo;
  const at = (d: number): Wall => ({
    y,
    mo,
    d,
    h: rule.start.h,
    mi: rule.start.mi,
  });
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const dow = (d: number) => new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const byday = r.BYDAY?.split(",")[0]?.match(/^([+-]?\d+)?([A-Z]{2})$/i);
  const monthDays = r.BYMONTHDAY
    ? r.BYMONTHDAY.split(",")
        .map(Number)
        .filter((n) => n >= 1 && n <= last)
    : null;
  if (!byday) return at(monthDays?.[0] ?? rule.start.d);
  const want = BYDAY.indexOf(byday[2].toUpperCase());
  const n = Number(byday[1] ?? 0);
  const matches: number[] = [];
  for (let d = 1; d <= last; d++)
    if (dow(d) === want && (!monthDays || monthDays.includes(d)))
      matches.push(d);
  const d =
    n > 0 ? matches[n - 1] : n < 0 ? matches[matches.length + n] : matches[0];
  return d === undefined ? undefined : at(d);
}

/** The UTC instant of a local wall time in a VTIMEZONE: the offset of the latest onset at or before it (K-42). */
function instantInVtz(w: Wall, vtz: VTimezone): number {
  const t = wallUtc(w);
  let best: { at: number; to: number } | undefined;
  let earliest: { at: number; from: number } | undefined;
  for (const rule of vtz.rules) {
    const onsets: Wall[] = [rule.start, ...rule.rdates];
    if (rule.rrule) {
      const until = rule.rrule.UNTIL ? wallOf(rule.rrule.UNTIL) : undefined;
      for (const y of [w.y - 1, w.y]) {
        const o = yearlyOnset(rule, y);
        if (
          o &&
          wallUtc(o) >= wallUtc(rule.start) &&
          (!until || wallUtc(o) <= wallUtc(until))
        )
          onsets.push(o);
      }
    }
    for (const o of onsets) {
      const at = wallUtc(o);
      // RFC 5545 section 3.3.5: a wall time skipped by a forward change is read with the offset before it, and a
      // repeated one (backward change) means its first occurrence, so a forward onset applies only after the gap.
      const from = at + Math.max(0, rule.to - rule.from);
      if (from <= t && (!best || at > best.at)) best = { at, to: rule.to };
      if (!earliest || at < earliest.at) earliest = { at, from: rule.from };
    }
  }
  // Before every onset the block describes, the offset in force is the one the first onset changes from.
  const offset = best?.to ?? earliest?.from ?? 0;
  return t - offset;
}

type When = {
  wall: Wall;
  allDay: boolean;
  tz?: string;
  utc: boolean;
  /** A non-IANA TZID described by a VTIMEZONE in the feed (K-42). */
  vtz?: VTimezone;
};

function when(
  p: Prop | undefined,
  calendarTz?: string,
  vtimezones?: Map<string, VTimezone>,
): When | undefined {
  const m = p?.value.match(
    /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/,
  );
  if (!m) return undefined;
  const allDay = !m[4];
  const tzid = p!.params.TZID;
  const iana = validZone(tzid);
  // An IANA name goes through Intl as before; any other name is read from the feed's VTIMEZONE when it has one.
  const vtz = m[7] || iana || !tzid ? undefined : vtimezones?.get(tzid.trim());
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
    tz: m[7] ? "UTC" : (iana ?? calendarTz),
    vtz,
  };
}

/** The UTC instant of a timed value; floating times (no zone) are read in the output zone. */
const instant = (w: When, outTz: string) =>
  w.utc
    ? wallUtc(w.wall)
    : w.vtz
      ? instantInVtz(w.wall, w.vtz)
      : instantOf(w.wall, w.tz ?? outTz);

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
  const r = rruleParts(rrule);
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
  // RFC 5545 section 3.3.10: weekly INTERVAL counts weeks that begin on WKST (default MO), not on DTSTART's weekday.
  const wkst = BYDAY.indexOf((r.WKST ?? "MO").toUpperCase());
  const lead =
    (new Date(wallUtc(first)).getUTCDay() - (wkst < 0 ? 1 : wkst) + 7) % 7;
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
          Math.floor((dayIndex + lead) / 7) % interval === 0;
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
/**
 * K-50: words a schedule title uses. A run of two or more capitalised words outside this list reads as a
 * personal name (OR-board-style feeds put patients and staff in titles; GAS2-CAL-3 keeps no attending names) and is
 * removed, as is an initial with a surname ("J. Doe"). The de-identifier alone needs a cue word ("Dr", "patient").
 */
const SCHEDULE_WORDS = new Set(
  (
    "or call home night day float post pre backup back up late early main room cardiac pain clinic peds pediatric " +
    "pediatrics ob labor delivery l&d neuro regional block blocks service team vascular thoracic liver kidney " +
    "transplant trauma icu sicu micu cvicu acute chronic anesthesia anaesthesia general surgery ambulatory outpatient " +
    "endoscopy gi cath lab ep ir mri ct preop pacu holding grand rounds conference journal club simulation sim lecture " +
    "didactics teaching vacation holiday leave off sick research elective rotation week weekend jeopardy moonlight " +
    "moonlighting swing shift first second third fourth call-in in-house hospital center medical university children's " +
    "memorial st saint campus north south east west tower building floor suite unit ward wing block-room ortho spine " +
    "joint joints eye ent plastics urology uro gyn gyne obgyn burn hand head neck heart lung ecmo vad cvor ccu nicu " +
    "picu ed er emergency remote nora offsite off-site site float-pool coverage supervising attending resident fellow " +
    "ca-1 ca-2 ca-3 ca1 ca2 ca3 cb intern pgy pgy-1 pgy-2 pgy-3 pgy-4 monday tuesday wednesday thursday friday saturday " +
    "sunday january february march april may june july august september october november december am pm"
  ).split(" "),
);
// A capitalised word, including O'Brien and McKay forms, optionally hyphenated.
const CAP_WORD = String.raw`(?:[A-Z]['’][A-Z][a-z]+|Ma?c[A-Z][a-z]+|[A-Z][a-z'’]+)(?:-[A-Z][a-z'’]+)?`;
const CAP_RUN = new RegExp(String.raw`\b${CAP_WORD}(?:\s+${CAP_WORD})+\b`, "g");
const INITIAL_NAME = new RegExp(String.raw`\b[A-Z]\.\s?${CAP_WORD}\b`, "g");

const scheduleWord = (w: string) =>
  SCHEDULE_WORDS.has(w.toLowerCase()) ||
  w.split("-").every((p) => SCHEDULE_WORDS.has(p.toLowerCase()));

/**
 * Two or more capitalised words in a row that are all outside the list read as a name ("John Smith", "Anna Lee
 * Taylor"); a single unknown word is kept, since schedules abbreviate freely ("Neuro Anes Block 9"). Known gap: a
 * lone surname next to a schedule word ("Call Smith") is kept.
 */
function withoutNames(text: string): string {
  return text.replace(INITIAL_NAME, " ").replace(CAP_RUN, (run) => {
    const words = run.split(/\s+/);
    const out: string[] = [];
    for (let i = 0; i < words.length; ) {
      let j = i;
      while (j < words.length && !scheduleWord(words[j])) j++;
      if (j - i >= 2) out.push(" ");
      else out.push(...words.slice(i, j));
      if (j < words.length) out.push(words[j]);
      i = j + 1;
    }
    return out.join(" ");
  });
}

function keep(text: string, max: number, title = false): string | null {
  const { clean, findings } = deidentify(title ? withoutNames(text) : text);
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

const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Degrees only where they are degrees: after a comma ("Test, MD", "Lee, D.O.") or written with dots ("M.D.", "D.O.").
 * Runs on the text as written, before case folding: after a comma "DO" in capitals is the degree, but "Lee, Do" is a
 * name ("Do" as a given name or surname, K-35b), and a bare "Do" ("Linh Do") always stays.
 */
const stripDegrees = (s: string) =>
  s
    .replace(/,\s*(?:m\.?\s?d|mbbs|ph\.?\s?d|facs)\.?(?![a-z0-9])/gi, " ")
    .replace(/,\s*(?:D\.?\s?O\.?|d\.o\.)(?![A-Za-z0-9])/g, " ")
    .replace(/(^|[^a-z0-9])(?:m\.d\.|d\.o\.|ph\.d\.)/gi, "$1 ");

const plainWords = (s: string) =>
  s
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

/**
 * K-35, D-79: the words of a logged name for matching: lower case, accents and punctuation dropped, a leading "Dr" left
 * out, degrees left out only where they are degrees (after a comma, dotted, or a trailing "MD", "MBBS", "PhD", "FACS";
 * never a bare "Do", which is a surname). A name of two or more words is never cut to one word.
 */
function nameWords(name: string): string[] {
  const folded = fold(name);
  const dropDr = (w: string[]) => {
    const out = [...w];
    while (out[0] === "dr" || out[0] === "doctor") out.shift();
    return out;
  };
  const whole = dropDr(plainWords(folded));
  const w = dropDr(plainWords(fold(stripDegrees(name))));
  while (w.length && ["md", "mbbs", "phd", "facs"].includes(w[w.length - 1]))
    w.pop();
  return whole.length >= 2 && w.length < 2 ? whole : w;
}

/** The forms a logged name can take: as written, and "Last, First" turned round. */
function nameForms(name: string): string[][] {
  const folded = fold(stripDegrees(name)).replace(/[,\s]+$/, "");
  const forms = [nameWords(name)];
  const comma = folded.indexOf(",");
  if (comma > 0) {
    const last = nameWords(folded.slice(0, comma));
    const first = nameWords(folded.slice(comma + 1));
    if (first.length && last.length) forms.push([...first, ...last]);
  }
  return forms;
}

/**
 * The words of a calendar text, each with the hyphenated name it belongs to: "Ann Lee-Smith" is ann, lee(1), smith(1).
 * A match must take a hyphenated name whole, so "Ann Lee" never matches "Ann Lee-Smith".
 */
function calendarWords(text: string): { w: string; g: number }[] {
  const out: { w: string; g: number }[] = [];
  let g = 0;
  for (const token of fold(stripDegrees(text))
    .replace(/[^a-z0-9-]+/g, " ")
    .split(" ")) {
    const parts = token.split("-").filter(Boolean);
    if (!parts.length) continue;
    g++;
    for (const w of parts) out.push({ w, g });
  }
  return out;
}

const runAt = (hay: { w: string; g: number }[], needle: string[]) => {
  for (let i = 0; i + needle.length <= hay.length; i++) {
    const end = i + needle.length;
    if (
      needle.every((x, j) => hay[i + j].w === x) &&
      (i === 0 || hay[i - 1].g !== hay[i].g) &&
      (end === hay.length || hay[end].g !== hay[end - 1].g)
    )
      return i;
  }
  return -1;
};

/**
 * K-35, D-79: the already-logged attending a calendar text names, in the logged spelling, or undefined. All of the
 * logged name's words must appear together (in either order around a comma: "Test, Alpha" matches "Alpha Test"), and
 * a hyphenated name only whole; a one-word logged name matches only after "Dr" ("Dr Test"), so a plain word in a title
 * is never taken for a name. When several match, the longest logged name wins. Nothing from `text` is returned.
 */
export function matchAttending(
  text: string,
  logged: readonly string[],
): string | undefined {
  const raw = calendarWords(text);
  if (!raw.length) return undefined;
  let best: { name: string; n: number } | undefined;
  for (const name of logged) {
    for (const w of nameForms(name)) {
      if (!w.length || w.join("").length < 3) continue;
      const at = runAt(raw, w);
      if (at < 0) continue;
      const before = raw[at - 1]?.w;
      if (w.length === 1 && ((before !== "dr" && before !== "doctor") || nameGoesOn(text, w[0]))) continue;
      if (!best || w.length > best.n) best = { name: name.trim(), n: w.length };
    }
  }
  if (best) return best.name;
  // S-479: "Dr. Stone" is the logged "Mark Stone" when no other logged name has that surname.
  const same = logged.filter((name) => {
    const surname = nameForms(name).at(-1)!.at(-1);
    const at = surname ? runAt(raw, [surname]) : -1;
    return at > 0 && /^(?:dr|doctor)$/.test(raw[at - 1].w) && !nameGoesOn(text, surname!);
  });
  return same.length === 1 ? same[0].trim() : undefined;
}

/** S-632: "Dr. Lee Park" is not the logged "Lee": after the surname and a space stands another name, and no word of a
 * calendar or a hospital ("Dr. Lee Tower"), nor its short form ("Dr. Lee MGH"). */
const nameGoesOn = (text: string, surname: string) => {
  const next = new RegExp(`(?<![a-z0-9])${surname}\\s+([A-Z][a-z]+)(?![a-z])`, "i").exec(text.normalize("NFD").replace(/\p{M}/gu, ""))?.[1] ?? "";
  const w = next.toLowerCase();
  return /^[A-Z][a-z]+$/.test(next) && !/^(?:day|call|main|west|hill|dr|tower|endo|mount)$/.test(w) && (givenNames.has(w) || surnameWords.has(w) || WORD_SURNAME.has(w) || !isKnown(w));
};

export type ParseOptions = {
  source: string;
  /**
   * K-35, D-79: attendings the resident has already logged, in their logged spelling. A feed event that names one keeps
   * it (Shift.attending); every other name is removed.
   */
  attendings?: readonly string[];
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
  const vtimezones = new Map<string, VTimezone>();
  let tzBlock: VTimezone | null = null;
  let tzPart: Raw | null = null;
  let ev: Raw | null = null;
  let depth = 0; // nested components (VALARM) inside an event are ignored
  for (const line of unfold(text)) {
    if (!ev && /^BEGIN:VTIMEZONE$/i.test(line)) {
      tzBlock = { tzid: "", rules: [] };
      tzPart = null;
    } else if (tzBlock && /^END:VTIMEZONE$/i.test(line)) {
      if (tzBlock.tzid && tzBlock.rules.length)
        vtimezones.set(tzBlock.tzid, tzBlock);
      tzBlock = null;
    } else if (tzBlock && /^BEGIN:(STANDARD|DAYLIGHT)$/i.test(line))
      tzPart = {};
    else if (tzBlock && tzPart && /^END:(STANDARD|DAYLIGHT)$/i.test(line)) {
      const start = wallOf(tzPart.DTSTART?.[0]?.value.trim() ?? "");
      const from = offsetMs(tzPart.TZOFFSETFROM?.[0]?.value);
      const to = offsetMs(tzPart.TZOFFSETTO?.[0]?.value);
      if (start && to !== undefined)
        tzBlock.rules.push({
          start,
          from: from ?? to,
          to,
          rrule: tzPart.RRULE
            ? rruleParts(tzPart.RRULE[0].value.trim())
            : undefined,
          // review of 46c8843: every event scans these onsets, so a hostile feed cannot make that unbounded
          rdates: (tzPart.RDATE ?? [])
            .flatMap((x) => x.value.split(","))
            .slice(0, MAX_RDATES)
            .map((v) => wallOf(v.trim()))
            .filter((w): w is Wall => !!w),
        });
      tzPart = null;
    } else if (tzBlock) {
      const p = prop(line);
      if (!p) continue;
      if (tzPart) (tzPart[p[0]] ??= []).push(p[1]);
      else if (p[0] === "TZID") tzBlock.tzid = p[1].value.trim();
    } else if (/^BEGIN:VEVENT$/i.test(line)) {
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
  // K-49: ids name an event by its order in the feed ("e1", "e2"), never by its UID or title, which can carry a patient
  // detail before de-identification (an MRN in a UID, a name in a title). A hash would not do: a short MRN can be
  // recovered by trying every value. Ids only need to be unique within one read; each read replaces the feed's shifts.
  const ordinals = new Map<string, string>();
  const ordinal = (key: string) => {
    if (!ordinals.has(key)) ordinals.set(key, `e${ordinals.size + 1}`);
    return ordinals.get(key)!;
  };
  for (const e of events) {
    const rid = when(e["RECURRENCE-ID"]?.[0], calendarTz, vtimezones);
    if (rid) overridden.add(`${e.UID?.[0]?.value ?? ""}|${dateOf(rid.wall)}`);
  }

  const byId = new Map<string, Shift>();
  for (const e of events) {
    const get = (k: string) => e[k]?.[0];
    if (/^CANCELLED$/i.test(get("STATUS")?.value ?? "")) {
      skipped.cancelled++;
      continue;
    }
    const start = when(get("DTSTART"), calendarTz, vtimezones);
    const rawTitle = unescape(get("SUMMARY")?.value ?? "");
    if (!start || !rawTitle) {
      skipped.noDate++;
      continue;
    }
    const endRaw = when(get("DTEND"), calendarTz, vtimezones);
    const title = keep(rawTitle, 60, true);
    const loc = get("LOCATION") ? unescape(get("LOCATION")!.value) : "";
    const site = loc ? keep(loc, 40) : "";
    if (title === null || site === null) {
      skipped.looksLikePatient++;
      continue;
    }
    // K-35, D-79: matched in memory against the resident's own log; only the logged spelling can be kept.
    const attending = opts.attendings?.length
      ? (matchAttending(rawTitle, opts.attendings) ??
        (loc ? matchAttending(loc, opts.attendings) : undefined))
      : undefined;
    const uid = get("UID")?.value ?? rawTitle;
    const eventKey = ordinal(uid);
    const isOverride = !!get("RECURRENCE-ID");
    const exdates = new Set<string>();
    for (const x of e.EXDATE ?? [])
      for (const v of x.value.split(",")) {
        const w = when({ value: v, params: x.params }, calendarTz, vtimezones);
        if (w) exdates.add(dateOf(w.wall));
      }
    const durationMs = endRaw
      ? instant(endRaw, outTz) - instant(start, outTz)
      : start.allDay
        ? DAY
        : 0;
    // Classified from the raw title in memory (never stored); only the de-identified title is kept.
    const read = classify(rawTitle);
    const titleKind = read.kind;
    // A run of a week or more of all-day "OR" or "other" is a rotation block, whatever its name.
    const kind =
      start.allDay &&
      durationMs >= 7 * DAY &&
      ["or", "other", "clinic"].includes(titleKind)
        ? "rotation"
        : titleKind;
    // "PICU" or "Cardiac" alone over four weeks: its service is read once it is known to be a block.
    const service = kind !== titleKind && titleKind === "other" && !PERSONAL.test(rawTitle) ? serviceFor(rawTitle, kind) : read.service;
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
          id: `${opts.source}|${eventKey}|${date}`,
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
          id: `${opts.source}|${eventKey}|${dateOf(s)}T${timeOf(s)}`,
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
      if (attending) shift.attending = attending;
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
  // S-603: a long entry Gas does not know ("Interview season") gives way to a block it does.
  const unknown = (r: Rotation) => Number(r.service === "Other" && classify(r.name).kind !== "rotation");
  return out
    .sort((a, b) => unknown(a) - unknown(b))
    .filter((r) => !handMade.some((h) => overlaps(h, r)))
    .filter((r, i, all) => !all.slice(0, i).some((o) => overlaps(o, r)))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * K-48: the parts of a pasted link. The authority ends at the first "/", "?" or "#", so a query or fragment can never be
 * read as part of the host; a link with userinfo ("user:token@host") is refused, since its secret would sit in the host
 * part and would be sent as credentials. React Native's URL class does not implement hostname everywhere, so this is
 * a strict pattern rather than `new URL`.
 */
function linkParts(link: string):
  | { scheme: string; host: string; rest: string }
  | null {
  const m = link
    .trim()
    .match(/^([a-z][a-z0-9+.-]*):\/\/([^\s/?#]*)([/?#]\S*)?$/i);
  if (!m) return null;
  const authority = m[2];
  if (authority.includes("@")) return null;
  const host = authority.replace(/:\d{1,5}$/, "").toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/.test(host))
    return null;
  return { scheme: m[1].toLowerCase(), host, rest: m[3] ?? "" };
}

/** Turn a pasted subscription link into the https URL to fetch; `null` for anything that is not a calendar link. */
export function feedUrl(link: string): string | null {
  const p = linkParts(link);
  if (!p || !/^(?:webcals?|https)$/.test(p.scheme)) return null; // plain http would expose the token on the network
  const authority = link.trim().match(/^[a-z][a-z0-9+.-]*:\/\/([^\s/?#]*)/i)![1];
  return `https://${authority}${p.rest}`;
}

/** The host name of a link, the only part ever shown or stored (the rest is a bearer secret); "" when unreadable. */
export function feedHost(link: string): string {
  return linkParts(link)?.host ?? "";
}
