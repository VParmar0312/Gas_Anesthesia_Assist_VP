/**
 * S-523: a case's airway, line and monitor words, and the one question that changes them: on the match card, on the log
 * sheet (LogFlow) and, as ticks, on the Log tab's sheet (QuickLogSheet). The choices are the words Gas itself writes, and
 * those the case has. The write is `writeWords` in services/workspaceLog.ts.
 */
import type { AcgmeCase } from "./caseModel";
import { fieldMap } from "./fieldmap";
import { GAS_WORDS } from "./parseCaseText";

/** Each with the name its row has in Gas. */
export const WORD_FIELDS = { airwayTechniques: "Airway", vascularAccess: "Lines", monitoring: "Monitoring" } as const;
export type WordField = keyof typeof WORD_FIELDS;
export const isWordField = (f: unknown): f is WordField => typeof f === "string" && Object.hasOwn(WORD_FIELDS, f);
export const wordFields = Object.keys(WORD_FIELDS) as WordField[];

/** The case field of one of ACGME's form fields, when it is one of these. */
export function wordFieldOf(formId: string): WordField | undefined {
  const from = fieldMap.fields.find((f) => f.id === formId)?.from;
  return isWordField(from) ? from : undefined;
}

export const wordsOf = (c: AcgmeCase, field: WordField): readonly string[] => (c.kind === "procedure" ? c[field] : []);
export const wordChoices = (field: WordField, now: readonly string[]): string[] => [...new Set([...GAS_WORDS[field], ...now])];
/** The case with these words, in the order of the choices; the same case when it has them, or has no such field. */
export function withWords<T extends AcgmeCase>(c: T, field: WordField, words: readonly string[]): T {
  const now = wordChoices(field, words).filter((w) => words.includes(w));
  return c.kind !== "procedure" || JSON.stringify(now) === JSON.stringify(c[field]) ? c : { ...c, [field]: now };
}

/** For QuestionCard. Done with nothing chosen takes the words off the case. */
export function wordQuestion(field: WordField, now: readonly string[]) {
  const options = wordChoices(field, now);
  return {
    field,
    question: `${WORD_FIELDS[field]}?`,
    hint: `${now.length ? `Now: ${now.join(", ")}. ` : ""}Choose all that were used, or none.`,
    options,
    allowed: options,
    multi: true,
    allowOther: false,
    mayBeEmpty: true as const,
    picked: [...now],
  };
}
