/**
 * S-095: where the cases for a minimum come from: the services that usually have them, the starters and case setups that
 * are logged as one, and what Gas already knows is coming. It is about finding cases to log, never about care, and it
 * says "usually": no program's rotations are known here. Pure.
 */
import { caseSetupIndex } from "../caseSetupIndex";
import { type GasCase, openRequiredAsks } from "../caseWorkspace";
import { type Rotation, rotationOn, type Service, services } from "../rotations";
import { isSample } from "../sample";
import { blocksFrom, type Shift } from "../schedule";
import { addDays } from "../serviceDay";
import { isOpen } from "../todayCases";
import { dayTitleIn } from "../../utils/dayTitle";
import { type AcgmeCase, asGiven, minimumsCountedBy, withoutAnswers } from "./caseModel";
import { howCasesCount } from "./explain";
import { minimumSetups, openBrainSetups } from "./minimumSetups";
import { draftFromTemplate, type Template } from "./quickLog";

/** The minimums each service usually has cases for. Critical care and Other name none. */
export const minimumsOnService: Record<Service, readonly string[]> = {
  "General OR": ["spinal", "peripheral-nerve-block", "life-threatening"],
  Obstetric: ["vaginal-delivery", "cesarean", "epidural", "spinal"],
  Cardiac: ["cardiac", "cardiac-cpb"],
  Pediatric: ["peds-under-12y", "peds-under-3y", "peds-under-3mo"],
  "Regional / acute pain": ["peripheral-nerve-block", "epidural"],
  Neuro: ["intracerebral"],
  "Thoracic / vascular": ["intrathoracic-noncardiac", "major-vessel"],
  "Pain medicine": ["pain-initial-evaluation"],
  "Critical care": [],
  Other: [],
};

export const SETUPS_SHOWN = 3;
const STARTERS_SHOWN = 2;

const open = (c: AcgmeCase) => c.kind === "procedure" && !!c.category?.startsWith("Intracerebral, open");
/** `openOnly`: too few of the intracerebral cases were open (majorityShort), so only an open one helps (S-240, S-542). */
const helps = (c: AcgmeCase, ruleId: string, openOnly: boolean) =>
  minimumsCountedBy(c).includes(ruleId) && (!openOnly || open(c));

export type Guidance = {
  services: Service[];
  starters: Template[];
  setups: { id: string; title: string }[];
  /** What ACGME counts, in its form's own words; only where no starter or setup can say it. */
  counts: string[];
};

/** What fills one minimum. `templates`: the resident's own first, then the starters. */
export function guidanceFor(ruleId: string, templates: readonly Template[], openOnly = false): Guidance {
  const starters = templates
    .filter((t) => helps(draftFromTemplate(t, { today: "2000-01-01", yearInProgram: 1, site: "", attending: "" }), ruleId, openOnly))
    .slice(0, STARTERS_SHOWN);
  const ids = openOnly ? openBrainSetups : (minimumSetups[ruleId] ?? []);
  const setups = ids.slice(0, SETUPS_SHOWN).flatMap((id) => {
    const setup = caseSetupIndex.find((s) => s.id === id);
    return setup ? [{ id, title: setup.title.replace(/: case setup$/, "") }] : [];
  });
  return {
    services: services.filter((s) => minimumsOnService[s].includes(ruleId)),
    starters,
    setups,
    counts: starters.length || setups.length ? [] : (howCasesCount().find((x) => x.ruleId === ruleId)?.countedBy ?? []),
  };
}

/** "Usually on Obstetric or General OR rotations." */
export const servicesLine = (on: readonly Service[]): string =>
  on.length ? `Usually on ${on.join(" or ")} rotations.` : "";

/**
 * "Counts: 1 case planned tomorrow": open cases from today on whose given answers already count. "" when there is none.
 * `asOf`: the day of ACGME's number for this minimum, which may hold that day's cases already (S-354).
 */
export function plannedLine(ruleId: string, pages: readonly GasCase[], today: string, openOnly = false, asOf = ""): string {
  const days = pages
    .filter(
      (p) =>
        isOpen(p) &&
        !isSample(p.draft) &&
        p.draft.date >= today &&
        p.draft.date > asOf &&
        helps(withoutAnswers(asGiven(p.draft), openRequiredAsks(p)), ruleId, openOnly),
    )
    .map((p) => p.draft.date)
    .sort();
  if (!days.length) return "";
  const day = days[0] === today ? "today" : days[0] === addDays(today, 1) ? "tomorrow" : `on ${dayTitleIn(days[0], today)}`;
  const n = `${days.length} ${days.length === 1 ? "case" : "cases"} planned`;
  return `Counts: ${n}${days.at(-1) === days[0] ? " " : ", the first "}${day}`;
}

/** The rotations Gas knows, for rotationOn: the calendar's where no own one overlaps (blocksFrom), then the resident's own. */
export const knownRotations = (own: readonly Rotation[], shifts: readonly Shift[]): Rotation[] =>
  [...blocksFrom(shifts, own), ...own];

/**
 * "On now: Cardiac, to Sun 3 Jan" or "Coming up: Cardiac, from Mon 4 Jan". "" when no known rotation usually has them.
 * The rotation of a day is rotationOn's, as everywhere: a vacation entered inside a block is a vacation.
 */
export function rotationLine(ruleId: string, known: readonly Rotation[], today: string): string {
  const on = (date: string) => {
    const r = rotationOn([...known], date);
    return r && minimumsOnService[r.service].includes(ruleId) ? r : undefined;
  };
  // The rotation of a day changes only where one starts or the day after one ends.
  const changes = known
    .flatMap((r) => [r.start, addDays(r.end, 1)])
    .filter((d) => d > today)
    .sort();
  const now = on(today);
  // Its last day is the one before another rotation or a vacation takes over, which may be before its own end.
  if (now) return `On now: ${now.service}, to ${dayTitleIn(addDays(changes.find((d) => on(d)?.service !== now.service)!, -1), today)}`;
  const from = changes.find(on);
  return from ? `Coming up: ${on(from)!.service}, from ${dayTitleIn(from, today)}` : "";
}
