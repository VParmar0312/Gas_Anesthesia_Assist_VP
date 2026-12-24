/**
 * E-28 (D-22): an anesthetic plan note from what the case already holds, on the phone, by rules: the ACGME draft
 * (procedure, age band, ASA, anesthetic, airway, access, monitoring) and the plan form's sections (induction,
 * maintenance, emergence, pain, PONV, destination). Every line restates the resident's own entries; Gas adds no clinical
 * advice, and a line with nothing behind it is left out. The resident edits it before copying it anywhere. The case's
 * text is de-identified before it is kept (D-07), and cleanPlan reads it once more, as an older Gas let some names by.
 */
import { knownFacts, suggestedFields, type GasCase } from "./caseWorkspace";
import { cleanText, type Taken } from "./planCheck";
import { cleanForm, type PlanSectionId } from "./planForm";

const joinNonEmpty = (xs: (string | undefined | null | false)[], sep = "; ") =>
  xs
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .map((x) => x.trim())
    .join(sep);

/** What the resident put in a plan-form section: the chips they chose (form.chips), as planFormLines reads them, and
 * their typed lines. */
export function planSection(c: GasCase, id: PlanSectionId): { chips: string[]; lines: string[] } {
  return {
    chips: c.planForm?.chips[id] ?? [],
    lines: (c.planForm?.notes[id] ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 2),
  };
}

/** A section as one phrase: its chips, then its typed lines. */
function section(c: GasCase, id: PlanSectionId): string {
  const { chips, lines } = planSection(c, id);
  return joinNonEmpty([chips.join(", "), ...lines]);
}

/** S-737: the case with the words its note is made of checked one by one, and what was taken out. The case itself stays. */
export function cleanPlan(c: GasCase, staff: string[]): { c: GasCase; taken: Taken[] } {
  const taken: Taken[] = [];
  const clean = (words: string) => {
    const r = cleanText(words, staff);
    taken.push(...r.taken);
    return r.text;
  };
  const form = c.planForm && cleanForm(c.planForm, staff);
  if (form) taken.push(...form.removed);
  return {
    c: {
      ...c,
      draft: { ...c.draft, procedure: c.draft.procedure && clean(c.draft.procedure) },
      planForm: form?.form,
      // The note has these only where the case has no form.
      checklist: form ? c.checklist : c.checklist.map((i) => (i.from === "plan" && !i.suggested ? { ...i, text: clean(i.text) } : i)),
    },
    taken,
  };
}

export function planNote(c: GasCase): string {
  const d = c.draft;
  const p = d.kind === "procedure" ? d : undefined;
  // S-701: a value still marked Suggested is not the resident's yet, and the copied note could not mark it.
  const suggested = new Set<string>(suggestedFields(c));
  const list = (field: "anesthesia" | "airwayTechniques" | "vascularAccess" | "monitoring", sep = ", ") =>
    p && !suggested.has(field) ? p[field].join(sep) : "";
  // S-339: an ASA class or age band the case still asks for is a placeholder, so the note leaves it out, as the cards do.
  const { asa, ageBand } = knownFacts(d, c.asks);
  const out: [string, string][] = [
    [
      "Summary",
      joinNonEmpty([!suggested.has("procedure") && d.procedure, ageBand, asa, section(c, "patient")]),
    ],
    [
      "Plan",
      joinNonEmpty([
        list("anesthesia", " + "),
        section(c, "induction") && `induction: ${section(c, "induction")}`,
        section(c, "maintenance") &&
          `maintenance: ${section(c, "maintenance")}`,
      ]),
    ],
    [
      "Airway",
      joinNonEmpty([
        list("airwayTechniques"),
        p && p.difficultAirway !== "None"
          ? `difficult airway ${p.difficultAirway.toLowerCase()}`
          : "",
      ]),
    ],
    [
      "Lines and monitoring",
      joinNonEmpty([list("vascularAccess"), list("monitoring")]),
    ],
    ["Analgesia", section(c, "pain")],
    ["PONV", section(c, "ponv")],
    ["Emergence", section(c, "emergence")],
    ["Disposition", section(c, "destination")],
    // A pasted or dictated plan has no sections: its own lines, as the case keeps them, close the note.
    [
      "As written",
      c.planForm
        ? ""
        : joinNonEmpty(
            c.checklist
              .filter((i) => i.from === "plan" && !i.suggested)
              .map((i) => i.text),
          ),
    ],
  ];
  return out
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}
