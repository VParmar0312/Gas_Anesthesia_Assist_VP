/**
 * W-07 (first part): the plan form inside a case, in the Capnolog section order (ops/design/CASE-WORKSPACE.md §4):
 * intro, patient, history by system, induction, maintenance, emergence, pain, PONV, destination, notes. Each section
 * holds chips and a short note. Drug chips are the names in Gas's drug library (content/drugs.ts, label-sourced), grouped
 * by that library's own category; Gas adds no dose or advice here. The resident can add their own chips and save a
 * section's chips as a drug set to reuse on the next case. Typing "." then a word in a note offers My checklists whose
 * title contains it (Capnolog's ".rsi").
 *
 * Every typed text passes the plan's identifier check before it is kept (D-07, content/planCheck.ts). Pure functions; the case screen saves
 * the form on the case (GasCase.planForm) and its lines become "Your plan" checklist items.
 */
import { drugReferences } from "./drugs";
import { MyChecklist } from "./myChecklists";
import { cleanText, type Taken } from "./planCheck";

export type PlanSectionId =
  | "intro"
  | "patient"
  | "history"
  | "induction"
  | "maintenance"
  | "emergence"
  | "pain"
  | "ponv"
  | "destination"
  | "notes";

export interface PlanSection {
  id: PlanSectionId;
  title: string;
  /** The words shown under the title; never a clinical recommendation. */
  hint: string;
  chips: string[];
  /** Drug sections can save and reuse drug sets. */
  drugs: boolean;
}

const names = (re: RegExp) =>
  drugReferences.filter((d) => re.test(d.category)).map((d) => d.name);
const named = (...n: string[]) =>
  drugReferences.filter((d) => n.includes(d.name)).map((d) => d.name);

export const PLAN_SECTIONS: PlanSection[] = [
  {
    id: "intro",
    title: "Intro",
    hint: "The case in a line, as you would present it.",
    chips: [],
    drugs: false,
  },
  {
    id: "patient",
    title: "Patient",
    hint: "Age band, weight, airway. No names, dates of birth or record numbers.",
    chips: [],
    drugs: false,
  },
  {
    id: "history",
    title: "History by system",
    hint: "Tap the systems that matter, then add the detail in the note.",
    chips: [
      "Airway",
      "Cardiac",
      "Pulmonary",
      "Neuro",
      "Renal",
      "Hepatic",
      "Endocrine",
      "Heme",
      "GI",
      "Prior anesthetics",
    ],
    drugs: false,
  },
  {
    id: "induction",
    title: "Induction",
    hint: "From the drug library; add your own.",
    chips: names(/^(Induction|Sedation|Opioid|Neuromuscular)/),
    drugs: true,
  },
  {
    id: "maintenance",
    title: "Maintenance",
    hint: "From the drug library; add your own.",
    chips: [
      ...names(/^Inhaled/),
      ...named("Propofol"),
      ...names(/^(Opioid|Neuromuscular|Vasopressor)/),
    ],
    drugs: true,
  },
  {
    id: "emergence",
    title: "Emergence",
    hint: "From the drug library; add your own.",
    chips: names(/^Reversal/),
    drugs: true,
  },
  {
    id: "pain",
    title: "Pain",
    hint: "From the drug library; add your own (blocks, adjuncts).",
    chips: [...names(/^Opioid/), ...named("Ketamine")],
    drugs: true,
  },
  {
    id: "ponv",
    title: "PONV",
    hint: "From the drug library; add your own.",
    chips: names(/^Antiemetic/),
    drugs: true,
  },
  {
    id: "destination",
    title: "Destination",
    hint: "Where the patient goes after the case.",
    chips: ["PACU", "ICU", "Step-down", "Floor", "Home same day"],
    drugs: false,
  },
  {
    id: "notes",
    title: "Notes",
    hint: "Anything else. Type . and a word to add one of your checklists.",
    chips: [],
    drugs: false,
  },
];

export interface PlanForm {
  chips: Partial<Record<PlanSectionId, string[]>>;
  notes: Partial<Record<PlanSectionId, string>>;
  updatedAt: string;
}

export interface DrugSet {
  id: string;
  name: string;
  section: PlanSectionId;
  chips: string[];
  updatedAt: string;
}

export const MAX_CHIP = 40;
export const MAX_NOTE = 600;
export const MAX_CHIPS = 30;
export const MAX_SETS = 50;

const SECTION_IDS = PLAN_SECTIONS.map((s) => s.id);
const iso = (d: Date) => d.toISOString();

export const emptyPlanForm = (now: Date): PlanForm => ({
  chips: {},
  notes: {},
  updatedAt: iso(now),
});

export function sectionOf(id: PlanSectionId): PlanSection {
  return PLAN_SECTIONS.find((s) => s.id === id)!;
}

/** Chips shown for a section: the fixed ones, then the resident's own (custom chips kept on the form). */
export function sectionChips(form: PlanForm, id: PlanSectionId): string[] {
  const fixed = sectionOf(id).chips;
  const lower = new Set(fixed.map((c) => c.toLowerCase()));
  return [
    ...fixed,
    ...(form.chips[id] ?? []).filter((c) => !lower.has(c.toLowerCase())),
  ];
}

export function toggleChip(
  form: PlanForm,
  id: PlanSectionId,
  chip: string,
  now: Date,
): PlanForm {
  const have = form.chips[id] ?? [];
  const on = have.some((c) => c.toLowerCase() === chip.toLowerCase());
  const next = on
    ? have.filter((c) => c.toLowerCase() !== chip.toLowerCase())
    : [...have, chip].slice(0, MAX_CHIPS);
  return { ...form, chips: { ...form.chips, [id]: next }, updatedAt: iso(now) };
}

/** A chip without its identifiers, not cut: a tag may have made it longer than MAX_CHIP. "" where nothing else is left of it. */
function cleanChip(chip: string, staff: string[]): { chip: string; removed: Taken[] } {
  const { text, taken } = cleanText(chip, staff);
  const left = text.replace(/\[[A-Z>0-9]+\]/g, "");
  return { chip: /[\p{L}\d]/u.test(left) ? text : "", removed: taken };
}

/** The form with the chip on; the form itself where it is empty or already on. */
const withChip = (form: PlanForm, id: PlanSectionId, chip: string, now: Date) =>
  !chip || (form.chips[id] ?? []).some((c) => c.toLowerCase() === chip.toLowerCase()) ? form : toggleChip(form, id, chip, now);

/** A chip of the resident's own, de-identified and switched on. Empty or duplicate text changes nothing. */
export function addCustomChip(
  form: PlanForm,
  id: PlanSectionId,
  text: string,
  staff: string[],
  now: Date,
): { form: PlanForm; removed: Taken[] } {
  const { chip, removed } = cleanChip(text.trim().slice(0, MAX_CHIP), staff);
  return { form: withChip(form, id, chip, now), removed };
}

/** A section's note, de-identified on this phone before it is kept (D-07), whole: the notes of two copies of a case add up. */
export function setNote(
  form: PlanForm,
  id: PlanSectionId,
  text: string,
  staff: string[],
  now: Date,
): { form: PlanForm; removed: Taken[] } {
  const r = cleanText(text, staff);
  const notes = { ...form.notes };
  if (r.text) notes[id] = r.text;
  else delete notes[id];
  return { form: { ...form, notes, updatedAt: iso(now) }, removed: r.taken };
}

/** S-737: the whole form through the same check, nothing cut. An older Gas, a template or a drug set may have put a name in
 * it. Without `now` it keeps its own date, which in a damaged backup may be any words. */
export function cleanForm(
  form: PlanForm,
  staff: string[],
  now?: Date,
): { form: PlanForm; removed: Taken[] } {
  const removed: Taken[] = [];
  const at = now ?? new Date();
  let next: PlanForm = { ...form, chips: {} };
  for (const id of SECTION_IDS) {
    for (const old of form.chips[id] ?? []) {
      const r = cleanChip(old, staff);
      next = withChip(next, id, r.chip, at);
      removed.push(...r.removed);
    }
    const r = setNote(next, id, form.notes[id] ?? "", staff, at);
    next = r.form;
    removed.push(...r.removed);
  }
  return { form: { ...next, updatedAt: now ? iso(now) : form.updatedAt }, removed };
}

/**
 * The form as checklist lines, one per section with chips ("Induction: Propofol, Rocuronium") and one per note line.
 * These become "Your plan" items on the case; ticking them is how the resident works through the plan.
 */
export function planFormLines(form: PlanForm): string[] {
  const out: string[] = [];
  for (const s of PLAN_SECTIONS) {
    const chips = form.chips[s.id] ?? [];
    if (chips.length) out.push(`${s.title}: ${chips.join(", ")}`);
    for (const line of (form.notes[s.id] ?? "").split(/\r?\n/)) {
      const t = line.trim();
      if (t.length >= 3) out.push(s.id === "notes" ? t : `${s.title}: ${t}`);
    }
  }
  return out;
}

/**
 * E-33g: the saved form as plan text for the case builder, or null when it says too little to be worth a call (fewer
 * than two lines). The form was checked when it was saved (cleanForm). Whole lines are kept up to
 * `maxChars` (the server refuses a longer plan).
 */
export function planFormBuildText(
  form: PlanForm,
  maxChars = 6000,
): string | null {
  const lines = planFormLines(form);
  if (lines.length < 2) return null;
  const kept: string[] = [];
  let size = 0;
  for (const l of lines) {
    const add = l.length + (kept.length ? 1 : 0);
    if (size + add > maxChars) break;
    kept.push(l);
    size += add;
  }
  return kept.length >= 2 ? kept.join("\n") : null;
}

/** "Capnolog .rsi": the word after a "." that starts the last word of a note, if any ("… then .rsi" → "rsi"). */
export function dotQuery(note: string): string | undefined {
  const m = /(?:^|\s)\.([a-z][\w-]{0,30})$/i.exec(note);
  return m ? m[1].toLowerCase() : undefined;
}

/** My checklists whose title contains the dot word (case-insensitive, spaces and hyphens ignored). */
export function dotMatches(query: string, lists: MyChecklist[]): MyChecklist[] {
  const flat = (s: string) => s.toLowerCase().replace(/[\s-]+/g, "");
  const q = flat(query);
  return q ? lists.filter((l) => flat(l.title).includes(q)).slice(0, 6) : [];
}

/** The note without its trailing ".word" (after a checklist was chosen for it). */
export function stripDot(note: string): string {
  return note.replace(/(?:^|\s)\.[a-z][\w-]{0,30}$/i, "").trimEnd();
}

/** Saves a section's chips as a named drug set; the same name in the same section replaces the old chips. */
export function saveDrugSet(
  all: DrugSet[],
  name: string,
  section: PlanSectionId,
  chips: string[],
  staff: string[],
  id: string,
  now: Date,
): { all: DrugSet[]; saved: boolean } {
  const n = cleanText(name.trim().slice(0, MAX_CHIP), staff).text;
  const own = [...new Set(chips.map((c) => cleanChip(c, staff).chip))].filter(Boolean);
  if (!n || !own.length) return { all, saved: false };
  const have = all.find(
    (s) => s.section === section && s.name.toLowerCase() === n.toLowerCase(),
  );
  const set: DrugSet = {
    id: have?.id ?? id,
    name: have?.name ?? n,
    section,
    chips: own.slice(0, MAX_CHIPS),
    updatedAt: iso(now),
  };
  if (have) return { all: all.map((s) => (s === have ? set : s)), saved: true };
  if (all.length >= MAX_SETS) return { all, saved: false };
  return { all: [...all, set], saved: true };
}

/** Switches on every chip of a set in its section (chips already on stay on). */
export function applyDrugSet(
  form: PlanForm,
  set: DrugSet,
  now: Date,
): PlanForm {
  const have = form.chips[set.section] ?? [];
  const lower = new Set(have.map((c) => c.toLowerCase()));
  const add = set.chips.filter((c) => !lower.has(c.toLowerCase()));
  return {
    ...form,
    chips: {
      ...form.chips,
      [set.section]: [...have, ...add].slice(0, MAX_CHIPS),
    },
    updatedAt: iso(now),
  };
}

const strings = (v: unknown) =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

export function isPlanForm(v: unknown): v is PlanForm {
  if (!v || typeof v !== "object") return false;
  const f = v as Record<string, unknown>;
  const chips = f.chips as Record<string, unknown> | undefined;
  const notes = f.notes as Record<string, unknown> | undefined;
  return (
    typeof f.updatedAt === "string" &&
    !!chips &&
    typeof chips === "object" &&
    Object.entries(chips).every(
      ([k, c]) => SECTION_IDS.includes(k as PlanSectionId) && strings(c),
    ) &&
    !!notes &&
    typeof notes === "object" &&
    Object.entries(notes).every(
      ([k, n]) =>
        SECTION_IDS.includes(k as PlanSectionId) && typeof n === "string",
    )
  );
}

export function isDrugSets(v: unknown): v is DrugSet[] {
  return (
    Array.isArray(v) &&
    v.every(
      (s) =>
        s &&
        typeof s.id === "string" &&
        typeof s.name === "string" &&
        SECTION_IDS.includes(s.section) &&
        strings(s.chips) &&
        typeof s.updatedAt === "string",
    )
  );
}

/** W-07: a whole plan form saved under a name ("Lap chole, Okafor"), to start the next case's plan from. */
export interface PlanTemplate {
  id: string;
  name: string;
  chips: PlanForm["chips"];
  notes: PlanForm["notes"];
  updatedAt: string;
}

export const MAX_TEMPLATES = 50;

/** Sections that describe one patient; a template never keeps them, so one patient's facts never reach the next case. */
export const PATIENT_SECTIONS: PlanSectionId[] = ["patient", "history"];

const withoutPatient = <T>(r: Partial<Record<PlanSectionId, T>>) =>
  Object.fromEntries(
    Object.entries(r).filter(
      ([k]) => !PATIENT_SECTIONS.includes(k as PlanSectionId),
    ),
  ) as Partial<Record<PlanSectionId, T>>;

/**
 * Saves the form as a template without its patient sections; the same name replaces the old one. A name or form with
 * nothing to keep saves nothing.
 */
export function savePlanTemplate(
  all: PlanTemplate[],
  name: string,
  form: PlanForm,
  staff: string[],
  id: string,
  now: Date,
): { all: PlanTemplate[]; saved: boolean } {
  const n = cleanText(name.trim().slice(0, MAX_CHIP), staff).text;
  const chips = withoutPatient(form.chips);
  const notes = withoutPatient(form.notes);
  const empty =
    !Object.values(chips).some((c) => c?.length) &&
    !Object.values(notes).some((t) => t?.trim());
  if (!n || empty) return { all, saved: false };
  const have = all.find((t) => t.name.toLowerCase() === n.toLowerCase());
  const tpl: PlanTemplate = {
    id: have?.id ?? id,
    name: have?.name ?? n,
    chips,
    notes,
    updatedAt: iso(now),
  };
  if (have) return { all: all.map((t) => (t === have ? tpl : t)), saved: true };
  if (all.length >= MAX_TEMPLATES) return { all, saved: false };
  return { all: [...all, tpl], saved: true };
}

/**
 * Starts from a template: its chips are switched on alongside any already on, and its notes fill only the sections
 * whose note is still blank (nothing the resident typed is overwritten).
 */
export function applyPlanTemplate(
  form: PlanForm,
  tpl: PlanTemplate,
  now: Date,
): PlanForm {
  const chips = { ...form.chips };
  for (const [k, add] of Object.entries(tpl.chips)) {
    const id = k as PlanSectionId;
    const have = chips[id] ?? [];
    const lower = new Set(have.map((c) => c.toLowerCase()));
    chips[id] = [
      ...have,
      ...(add ?? []).filter((c) => !lower.has(c.toLowerCase())),
    ].slice(0, MAX_CHIPS);
  }
  const notes = { ...form.notes };
  for (const [k, t] of Object.entries(tpl.notes)) {
    const id = k as PlanSectionId;
    if (!notes[id]?.trim() && t) notes[id] = t;
  }
  return { chips, notes, updatedAt: iso(now) };
}

export function isPlanTemplates(v: unknown): v is PlanTemplate[] {
  return (
    Array.isArray(v) &&
    v.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.name === "string" &&
        isPlanForm({ chips: t.chips, notes: t.notes, updatedAt: t.updatedAt }),
    )
  );
}

/** W-07: a saved phrase the resident inserts by typing "." and its name in a plan note (Capnolog dotphrases). */
export interface Phrase {
  id: string;
  /** Lower-case name typed after the dot: "rsi", "peds-mask". */
  key: string;
  text: string;
  updatedAt: string;
}

export const MAX_PHRASES = 100;

/** The name as typed after the dot: lower case, spaces as hyphens, no leading dot. Empty when not usable. */
export function phraseKey(s: string): string {
  const k = s.trim().toLowerCase().replace(/^\.+/, "").replace(/\s+/g, "-");
  return /^[a-z][\w-]{0,30}$/.test(k) ? k : "";
}

/** Saves a phrase (de-identified); the same name replaces the old text. */
export function savePhrase(
  all: Phrase[],
  name: string,
  text: string,
  staff: string[],
  id: string,
  now: Date,
): { all: Phrase[]; saved: boolean; removed: Taken[] } {
  const key = phraseKey(name);
  const { text: clean, taken: removed } = cleanText(text.trim().slice(0, MAX_NOTE), staff);
  if (!key || !clean) return { all, saved: false, removed };
  const have = all.find((p) => p.key === key);
  const phrase: Phrase = {
    id: have?.id ?? id,
    key,
    text: clean,
    updatedAt: iso(now),
  };
  if (have)
    return {
      all: all.map((p) => (p === have ? phrase : p)),
      saved: true,
      removed,
    };
  if (all.length >= MAX_PHRASES)
    return { all, saved: false, removed };
  return { all: [...all, phrase], saved: true, removed };
}

/** Phrases whose name starts with the dot word, then those that contain it; at most six. */
export function phraseMatches(query: string, phrases: Phrase[]): Phrase[] {
  const q = query.toLowerCase();
  return [
    ...phrases.filter((p) => p.key.startsWith(q)),
    ...phrases.filter((p) => !p.key.startsWith(q) && p.key.includes(q)),
  ].slice(0, 6);
}

/** Replaces the trailing ".word" with the phrase's text. */
export function insertPhrase(note: string, phrase: Phrase): string {
  const before = stripDot(note);
  return before ? `${before} ${phrase.text}` : phrase.text;
}

export function isPhrases(v: unknown): v is Phrase[] {
  return (
    Array.isArray(v) &&
    v.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.key === "string" &&
        phraseKey(p.key) === p.key &&
        typeof p.text === "string" &&
        typeof p.updatedAt === "string",
    )
  );
}
