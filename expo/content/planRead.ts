/**
 * S-760: the age and the weight a case page keeps from its plan (GasCase.planRead), for the calculators. A note is read once,
 * as typed and together with what the case already says, and the answer replaces the one before: alone, "mom 31F 82 kg" is a
 * patient. A blank is safer than somebody else's number.
 */
import { ageSaid, clearAge, namedCase, patientsOwn } from "./acgme/board";
import type { AgeBand } from "./acgme/caseModel";
import { ageBandFromMonths } from "./acgme/migrate";
import { familyAside, ownAges, weightSaid, withoutMasked, withoutNamed, withoutNumbers } from "./acgme/parsePlan";
import type { CaseEvent, GasCase } from "./caseWorkspace";

type Said = { age?: string; weight?: string };
/** "4yo, now 17.5 kg", "" for neither. */
const written = ({ age, weight }: Said) => [age, weight].filter(Boolean).join(", ");
const read = (text = ""): Said => ({ age: ageSaid(text), weight: weightSaid(text) });
const kg = (weight?: string) => weight?.replace("now ", "");
const months = (age = "") => clearAge(age)?.months ?? -1;

/** S-760: a board keeps the age band alone. In its place, to tell whose a weight is; never an answer. */
const STAND_IN: Record<AgeBand, string> = { "<3 months": "1 mo old", "3 months to <3 years": "2 yo", "3 to <12 years": "8 yo", "12 to <65 years": "40 yo", "≥65 years": "70 yo" };

const isPlan = (e: CaseEvent) => /^plan-\d/.test(e.source ?? "");

/** The note that an older Gas started a case from, without what may be somebody else's. */
const ownPart = (text: string) => { const own = withoutMasked(text); return patientsOwn(own, read(own).age); };

/** The words that give the plan's age and weight. A page from before planRead has only the text without its names. */
export function planWords(c: GasCase): string | undefined {
  if (c.planRead === undefined) {
    // On a case that was there before it, the text is a note: "[NAME] 89 kg" alone does not say that the patient is a child.
    const note = c.typed || (c.history?.some(isPlan) && !/^(?:plan|dictation)$/.test(c.history[0].input));
    if (!c.planText) return undefined;
    // A long run of spaces says nothing and is slow to read.
    const text = c.planText.replace(/[ \t]{9,}/g, " ".repeat(8));
    if (note) return withMasked({ ...c, planText: undefined }, text);
    // S-807: a case started from a pasted note is that note up to the part that gives the age; the rest is read as added to it.
    const parts = text.split(/\n{2,}/);
    const k = parts.findIndex((p, i) => clearAge(p) && read(withoutMasked(parts.slice(0, i + 1).join("\n\n"))).age);
    if (k < 0 || k === parts.length - 1) return ownPart(text);
    // A weight that opens a part belongs to the part before it ("[NAME] 44F", "89 kg"). Without a digit a part says neither.
    const rest: string[] = [];
    for (const p of parts.slice(k + 1)) if (rest.length && /^\s*\d[\d.]* ?(?:kg|kilo|lb|pound)/i.test(p)) rest[rest.length - 1] += `\n\n${p}`; else rest.push(p);
    const first = written(read(ownPart(parts.slice(0, k + 1).join("\n\n"))));
    return rest.filter((p) => /\d/.test(p)).reduce((planRead, p) => withMasked({ ...c, planText: undefined, planRead, history: [] }, p), first);
  }
  // A plan that an older Gas added since is in the text alone.
  const plans = c.history.filter((e) => isPlan(e) && !e.undone);
  const last = plans.filter((e) => e.plan).at(-1);
  if (!last || last === plans.at(-1)) return c.planRead;
  const at = c.planText?.lastIndexOf(last.plan!.text) ?? -1;
  return at < 0 ? "" : withMasked({ ...c, history: [] }, c.planText!.slice(at + last.plan!.text.length));
}

/** "wt 5.8 kg" and no more words: a small child's own (S-804). */
const ALONE = /^\s*(?:(?:wt|weight|weighs|now|today)[ \t:]*)+\d[\d.]* ?kg\s*(?:now|today)?\s*$/i;

/** "DM x 20 yrs", "smoker 40y": how long, not how old. */
const HOW_LONG = /\b(?:(?:x|for|smok\w*|quit|since|sober|htn|dm[12]?|hd|esrd|etoh|osa|asthma|icd|cva)[ \t]*\d{1,2}[ -]?(?:yrs?|years?|y)\b(?![ -]?old)|\d{1,2}[ -]?(?:yrs?|years?|y)[ \t]+(?:smok\w*|ago|prior)\b|(?:at|since)[ \t]+(?:age[ \t]+)?\d{1,2}[ -]?(?:yo|y\/o)\b)/gi;

/** withNote for a note of an older Gas. "[NAME] small, 45 kg" may have been "foster mom small": no first weight for the case. */
const withMasked = (c: GasCase, note: string) => withNote(c, pageSays(c).weight ? note : withoutNamed(note));

/** What the case page says now: the plan's age and weight, or else those of the few words it was started from. */
function pageSays(c: GasCase): Said {
  const [plan, typed] = [read(planWords(c)), read(c.typed)];
  return { age: plan.age ?? typed.age, weight: plan.weight ?? typed.weight };
}
export const saidOn = (c: GasCase) => written(pageSays(c));

/**
 * GasCase.planRead once a note is on the case. `typed`: the note before names were taken out of it, read here and not kept.
 * `several`: the note holds two patients, so it says nothing of this one.
 */
export function withNote(c: GasCase, clean: string, typed = clean, several = false): string {
  const has = pageSays(c), d = c.draft;
  const band = c.asks?.some((a) => a.field === "ageBand") ? undefined : d.ageBand;
  const fits = (age?: string) => (age && (!band || ageBandFromMonths(months(age)) === band) ? age : undefined);
  const age = fits(has.age);
  if (several) return written({ age, weight: has.weight });
  // Today's weight stands against every earlier one, also one that was today's then.
  const before = weightSaid(typed)?.startsWith("now") ? kg(has.weight) : has.weight;
  // A case with no name yet still is somebody's: a mother in the note is not taken for the patient.
  const name = withoutNumbers(d.procedure ?? "") || (d.kind === "procedure" && d.category) || (namedCase(typed) ? "" : "case");
  const joint = (note: string, own = age, kept = before) => withoutMasked(`${name} ${written({ age: own, weight: kept })}\n${note}`);
  const hers = (its: string) => (age ? Math.abs(months(its) - months(age)) <= 12 : !!fits(its));
  const said = familyAside(name, typed, hers), [line, words] = [joint(clean), joint(said)];
  const stand = age ?? (band && STAND_IN[band]);
  const weight = weightSaid(joint(said, stand));
  // A note that gives the patient no weight ("mom 31F 82 kg", "2 g if >80 kg") takes none away. Nobody a year old weighs
  // under 6 kg: "newborn 3.2 kg to NICU".
  // "4yo", then "now 82 kg": no weight of a child's, yet said to be today's, so the one before it is no longer sure.
  const alone = weightSaid(said), noted = weightSaid(joint(said, stand, "")) ?? (alone?.startsWith("now") ? alone : undefined);
  if (!noted || (months(stand) >= 12 && parseFloat(kg(noted)!) < 6 && !ALONE.test(typed))) return written({ age: age ?? fits(ageSaid(line, words)), weight: has.weight });
  // The note's own age is not the patient's: only a weight said to be the one now can be.
  const ages = ownAges(`${name} ${written({ age })}\n${clean}`, words);
  const long = (t: string) => t.replace(HOW_LONG, (m) => " ".repeat(m.length));
  const its = ages.trim() ? ageSaid(long(ages.slice(-clean.length))) : ageSaid(long(clean), long(typed));
  // "PE tubes 18 mo", then "1yo 11 kg": the same year.
  const near = (a: string, b: string) => Math.abs(months(a) - months(b)) <= 1 || Math.floor(months(a) / 12) === Math.floor(months(b) / 12);
  const another = its && (age ? !near(its, age) : !fits(its));
  return written({ age: age ?? fits(ageSaid(line, words)), weight: another && !weight?.startsWith("now") ? undefined : weight });
}

/** S-804, S-750: the age and weight one line of the page gives by itself, read as a note on this case: its own weight first. */
export const lineSays = (c: GasCase, line: string) =>
  withNote({ ...c, planText: undefined, typed: undefined, planRead: written({ age: pageSays(c).age }), history: [] }, line);

/** planRead of one page made of two copies; undefined where neither has any. */
export function ofBoth(a: GasCase, b: GasCase): string | undefined {
  if (a.planRead === undefined && b.planRead === undefined) return undefined;
  const [own, other] = [pageSays(a), pageSays(b)];
  if (own.weight?.startsWith("now") && other.weight?.startsWith("now") && own.weight !== other.weight) return written({ age: own.age });
  return written(own) === written(other) ? written(own) : withNote(a, written(other));
}

/** planRead after the resident corrects a line of the plan from `was` to `now`; undefined where that changes nothing. */
export function withLine(c: GasCase, was: string, now: string): string | undefined {
  const has = pageSays(c), [old, next] = [read(was), read(now)];
  const weight = old.weight && next.weight && kg(old.weight) === kg(has.weight) ? next.weight : has.weight;
  const age = old.age && next.age && months(old.age) === months(has.age) ? next.age : has.age;
  return weight === has.weight && age === has.age ? undefined : written({ age, weight });
}

/** Each of age and weight goes from `from` to `to`; one that changed since is not known any more. */
function swapped(c: GasCase, from: string, to: string): string {
  const [has, old, next] = [pageSays(c), read(from), read(to)];
  const one = (k: keyof Said) => (old[k] === next[k] ? has[k] : has[k] === old[k] ? next[k] : undefined);
  return written({ age: one("age"), weight: one("weight") });
}

const each = (one: (k: keyof Said) => string | undefined): Said => ({ age: one("age"), weight: one("weight") });
const alike = (k: keyof Said, a?: string, b?: string) => (k === "age" ? months(a) === months(b) : kg(a) === kg(b));

/**
 * What the page says once the plan at `index` is gone, and what each later plan then says before and after it. A number of
 * that plan goes back to the one before it, unless a later plan says it too; one that a later plan changed is not known.
 */
function withoutSaid(c: GasCase, index: number, plan: NonNullable<CaseEvent["plan"]>): GasCase {
  // What the page said at each step with the plan, and says without it.
  let [had, left] = [read(plan.after), read(plan.before)];
  const its = each((k) => (had[k] === left[k] ? undefined : "its"));
  // Two notes that stay and disagree: a third settles that only with the weight now.
  const open: Partial<Record<keyof Said, boolean>> = {};
  const history = c.history.map((h, i) => {
    if (i <= index || !h.plan || h.undone) return h;
    const [was, now] = [read(h.plan.before), read(h.plan.after)];
    const before = each((k) => (its[k] && alike(k, was[k], had[k]) ? left[k] : was[k]));
    const says = read(withNote({ ...c, planText: undefined, typed: undefined, planRead: written(before), history: [] }, h.plan.text));
    const after = each((k) => {
      if (!its[k]) return now[k];
      if (!alike(k, now[k], was[k])) return alike(k, now[k], before[k]) ? now[k] : undefined;
      if ((alike(k, says[k], now[k]) || alike(k, says[k], before[k])) && (!open[k] || says[k]?.startsWith("now"))) return says[k];
      open[k] = true;
      return undefined;
    });
    [had, left] = [now, after];
    return { ...h, plan: { ...h.plan, before: written(before), after: written(after) } };
  });
  const has = pageSays(c);
  const planRead = written(each((k) => (!its[k] ? has[k] : alike(k, has[k], had[k]) ? left[k] : alike(k, has[k], left[k]) ? has[k] : undefined)));
  return { ...c, history, planRead };
}

/** The page without the text of one plan and what that said (W-04). */
export function withoutPlan(c: GasCase, index: number): GasCase {
  const e = c.history[index];
  if (!isPlan(e)) return c;
  if (!e.plan) {
    // Added by an older Gas, which kept no text to take out: where its lines give an age or a weight, neither is known now.
    const lines = c.checklist.filter((i) => i.source === e.source).map((i) => i.text).join("\n");
    return written(read(lines)) && !c.history.some((h) => h.plan) ? { ...c, planRead: "" } : c;
  }
  const [all, own] = [`\n\n${c.planText ?? ""}\n\n`, `\n\n${e.plan.text}\n\n`];
  const at = all.lastIndexOf(own);
  const planText = at < 0 ? c.planText : `${all.slice(0, at)}\n\n${all.slice(at + own.length)}`.trim() || undefined;
  return { ...withoutSaid(c, index, e.plan), planText };
}

/** Takes withoutPlan back: `before` and `after` are the page around it. */
export function withPlanAgain(c: GasCase, e: CaseEvent, before: GasCase, after: GasCase): GasCase {
  if (!isPlan(e)) return c;
  const planText = c.planText === after.planText || !e.plan ? before.planText : [c.planText, e.plan.text].filter(Boolean).join("\n\n");
  const planRead = c.planRead === after.planRead || !e.plan ? before.planRead : swapped(c, e.plan.before, e.plan.after);
  // The later plans too, where nothing was changed on them since.
  const history = c.history.map((h, k) => (before.history[k]?.plan && h.plan && JSON.stringify(h) === JSON.stringify(after.history[k]) ? before.history[k] : h));
  return { ...c, planText, planRead, history };
}
