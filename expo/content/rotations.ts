/**
 * D-10 rotation schedule (13 four-week blocks or any dates) with calendar (.ics) import, and D-11 rotation-aware
 * logging: the rotation's templates first, and a "usual for this rotation" draft after 3 cases. Pure logic; the
 * screens are app/(tabs)/log/rotations.tsx and features/QuickLog.tsx. Rotation names are run through the on-device
 * de-identifier on import (D-12): a calendar can hold anything.
 */
import { deidentify, describeFindings, type Finding } from "../utils/deidentify";
import { AcgmeCase } from "./acgme/caseModel";
import { validCaseDate } from "./acgme/caseDate";
import { looksLikePatient, misplaced } from "./typedFields";

const NAME_MAX = 60;

/** S-841: why a typed rotation name may not be kept, or undefined when it may. A hospital's name may: it is the resident's own. */
export const rotationProblem = (typed: string): string | undefined =>
  looksLikePatient(typed.trim())
    ? "That looks like patient information or a date. Type only the rotation's name; its dates go in the two fields below."
    : undefined;

/** S-841: a stored name as a file may hold it: the identifiers that `misplaced` finds are replaced; a hospital's name stays. */
function nameToShare(name: string): { name: string; found: Finding[] } {
  const found = misplaced(name);
  let clean = name;
  for (const f of [...found].reverse()) clean = `${clean.slice(0, f.start)}[${f.type}]${clean.slice(f.end)}`;
  // A tag can be longer than what it stands for; a file with a longer name could not be read back.
  return { name: clean.slice(0, NAME_MAX), found };
}

/** S-841: the schedule as it goes into a file, and what was replaced ("" for nothing). The phone's own stays as typed. */
export function rotationsToShare(rotations: readonly Rotation[]): { rotations: Rotation[]; left: string } {
  const checked = rotations.map((r) => ({ r, ...nameToShare(r.name) }));
  const found = checked.flatMap((c) => c.found);
  return {
    rotations: checked.map(({ r, name }) => ({ ...r, name })),
    left: found.length ? `Possible patient identifiers in your rotation names (${describeFindings(found)}) are replaced in the file, not on this phone.` : "",
  };
}

export const services = [
  "General OR",
  "Obstetric",
  "Cardiac",
  "Pediatric",
  "Regional / acute pain",
  "Neuro",
  "Thoracic / vascular",
  "Pain medicine",
  "Critical care",
  "Other",
] as const;
export type Service = (typeof services)[number];

export type Rotation = {
  id: string;
  name: string;
  service: Service;
  start: string;
  end: string;
};

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Thirteen consecutive four-week blocks from the academic-year start (the last one runs to the day before next year). */
export function thirteenBlocks(yearStart: string): Rotation[] {
  const start = utc(yearStart);
  const nextYear = utc(
    `${Number(yearStart.slice(0, 4)) + 1}${yearStart.slice(4)}`,
  );
  return Array.from({ length: 13 }, (_, i) => ({
    id: `block-${yearStart}-${i + 1}`,
    name: `Block ${i + 1}`,
    service: "Other" as Service,
    start: iso(start + i * 28 * DAY),
    end: iso(i === 12 ? nextYear - DAY : start + (i + 1) * 28 * DAY - DAY),
  }));
}

/**
 * S-307: the schedule with new rotations added: one already there (same start and name) is not added again, and an id
 * already taken gets a number, so removing or changing one rotation never touches another. S-841: a name and its copy
 * from a file, with its identifiers replaced, are the same name.
 */
export function addRotations(stored: Rotation[], added: Rotation[]): Rotation[] {
  const key = (r: Rotation) => `${r.start}|${nameToShare(r.name).name}`;
  const seen = new Set(stored.map(key));
  const ids = new Set<string>();
  return [...stored, ...added.filter((r) => !seen.has(key(r)))].map((r) => {
    let id = r.id;
    for (let n = 2; ids.has(id); n++) id = `${r.id}-${n}`;
    ids.add(id);
    return id === r.id ? r : { ...r, id };
  });
}

/** The rotation covering a date (inclusive), or undefined. Later entries win if two overlap. */
export function rotationOn(
  rotations: Rotation[],
  date: string,
): Rotation | undefined {
  return [...rotations].reverse().find((r) => r.start <= date && date <= r.end);
}

/** Best guess of the service from a rotation name; the resident can change it. */
export function guessService(name: string): Service {
  const n = name.toLowerCase();
  // An intensive care month is one whatever its patients: "Cardiac ICU", "PICU".
  if (/\b(\w{0,3}icu|ccu|critical care)\b/.test(n)) return "Critical care";
  if (/\b(ob|l&d|labou?r|obstetric|ob anes|women)/.test(n)) return "Obstetric";
  if (/\b(cardiac|ct anes|cardiothoracic|heart|cvor)/.test(n)) return "Cardiac";
  if (/\b(peds|pediatric|paediatric|children)/.test(n)) return "Pediatric";
  // S-398: programs number their four-week blocks ("Neuro block 4"), so "block" alone is no nerve block.
  if (/\b(regional|aps|acute pain|nerve[- ]blocks?\b|blocks? (team|service|room)\b)/.test(n))
    return "Regional / acute pain";
  if (/\b(neuro)/.test(n)) return "Neuro";
  if (/\b(thoracic|vascular)/.test(n)) return "Thoracic / vascular";
  if (/\b(pain clinic|chronic pain|pain medicine|pain)/.test(n))
    return "Pain medicine";
  if (/\b(or|general|main|ambulatory|asc|gi|endo)/.test(n)) return "General OR";
  return "Other";
}

/**
 * Parse an iCalendar export: one rotation per VEVENT with SUMMARY and DTSTART (DTEND exclusive, as RFC 5545 says for
 * all-day events). Folded lines are unfolded; events without a usable date are skipped and counted.
 */
export function parseIcs(text: string): {
  rotations: Rotation[];
  skipped: number;
} {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
  const rotations: Rotation[] = [];
  let skipped = 0;
  let ev: Record<string, string> | null = null;
  const date = (v?: string) => {
    const m = v?.match(/(\d{4})(\d{2})(\d{2})/);
    const day = m ? `${m[1]}-${m[2]}-${m[3]}` : "";
    return validCaseDate(day) ? day : undefined;
  };
  for (const line of lines) {
    if (line.startsWith("BEGIN:VEVENT")) ev = {};
    else if (line.startsWith("END:VEVENT") && ev) {
      const start = date(ev.DTSTART);
      const endRaw = date(ev.DTEND);
      const allDay = !(ev.DTEND ?? "").includes("T");
      const end = endRaw ? (allDay ? iso(utc(endRaw) - DAY) : endRaw) : start;
      const summary = (ev.SUMMARY ?? "")
        .replace(/\\,/g, ",")
        .replace(/\\n/g, " ")
        .trim();
      if (!start || !end || end < start || !summary) skipped++;
      else {
        const name = deidentify(summary).clean.slice(0, NAME_MAX);
        rotations.push({
          id: `ics-${start}-${rotations.length}`,
          name,
          service: guessService(name),
          start,
          end,
        });
      }
      ev = null;
    } else if (ev) {
      const i = line.indexOf(":");
      if (i > 0)
        ev[line.slice(0, i).split(";")[0].toUpperCase()] = line.slice(i + 1);
    }
  }
  return {
    rotations: rotations.sort((a, b) => a.start.localeCompare(b.start)),
    skipped,
  };
}

/** Which starter templates belong to a service (ids from content/acgme/quickLog.ts), shown first on that rotation. */
export const templatesForService: Record<Service, string[]> = {
  "General OR": ["gi-mac", "ga-block"],
  Obstetric: ["labor-epidural", "cesarean-spinal"],
  Cardiac: ["cardiac-cpb"],
  Pediatric: ["peds-ga"],
  "Regional / acute pain": ["ga-block"],
  Neuro: [],
  "Thoracic / vascular": [],
  "Pain medicine": ["pain-new"],
  "Critical care": [],
  Other: [],
};

/**
 * D-11: the resident's usual case on this rotation, once there are at least 3 cases in its dates: the most common
 * shape (kind, category, anesthesia, age band) among them, from the most recent case of that shape.
 */
export function usualCase(
  cases: AcgmeCase[],
  rotation: Rotation,
): AcgmeCase | undefined {
  const inside = cases.filter(
    (c) => c.date >= rotation.start && c.date <= rotation.end,
  );
  if (inside.length < 3) return undefined;
  const shape = (c: AcgmeCase) =>
    c.kind === "pain"
      ? `pain|${c.pain}|${c.ageBand}`
      : `proc|${c.category ?? ""}|${[...c.anesthesia].sort().join("+")}|${c.ageBand}`;
  const counts = new Map<string, { n: number; last: AcgmeCase }>();
  for (const c of inside) {
    const k = shape(c);
    const prev = counts.get(k);
    counts.set(k, {
      n: (prev?.n ?? 0) + 1,
      last: !prev || c.date >= prev.last.date ? c : prev.last,
    });
  }
  return [...counts.values()].sort(
    (a, b) => b.n - a.n || b.last.date.localeCompare(a.last.date),
  )[0].last;
}

/** Validator for the stored schedule. */
export function isRotations(value: unknown): value is Rotation[] {
  return (
    Array.isArray(value) &&
    value.every(
      (r) =>
        r &&
        typeof r.id === "string" &&
        typeof r.name === "string" &&
        r.name.length <= NAME_MAX &&
        (services as readonly string[]).includes(r.service) &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.start) &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.end) &&
        r.start <= r.end,
    )
  );
}
