/**
 * K-21: the plan as a text message to the attending. Every line is what the resident recorded or confirmed on the case:
 * a suggested value, a question still open and anything Gas or a checklist added are left out. Gas writes it on the
 * phone and never sends it; the resident copies or shares it. No name, room or record number, and the age as its band.
 */
import { sectionFor, type TodoSection } from "./caseSections";
import { knownFacts, PLAN_FORM_SOURCE, suggestedFields, type GasCase } from "./caseWorkspace";
import { cleanMessage } from "./planCheck";
import { sentenceRedundant } from "./planFormFill";
import type { PlanSectionId } from "./planForm";
import { planSection } from "./planNote";
import { isSample } from "./sample";

export { cleanMessage, cleanNote } from "./planCheck";

/** The attending the case shows as settled: neither suggested nor still asked. Gas may have filled in the last one used. */
export function messageTo(c: GasCase): string {
  const open = c.asks?.some((a) => a.field === "attending") || suggestedFields(c).includes("attending");
  return open ? "" : c.draft.attending.trim();
}

/** "Smith, John", "smith" and "Smith" are greeted as "Dr Smith". The check is told this form too, as it is no patient. */
export function greeting(name: string): string {
  const [, title, own] = /^(dr\b\.?|prof(?:essor)?\b\.?)?\s*(.*)$/i.exec(name.split(",")[0].trim())!;
  // A name typed without any capital; "van der Berg" stays.
  const upper = (t: string) => t.replace(/(?<![\p{L}'’])\p{Ll}/gu, (x) => x.toUpperCase());
  return own ? `${upper(title ?? "Dr")} ${/\p{Lu}/u.test(own) ? own : upper(own)}` : "";
}

type Line = { label: string; text: string; about: readonly TodoSection[]; words?: RegExp };
const said = (...parts: (string | undefined | false)[]) => parts.filter((x): x is string => !!x && !!x.trim()).join("; ");
const ask = (t: string) => /\?\s*$/.test(t);

/**
 * The message, or "" when the case holds no plan of the resident's own beyond the operation, and what the check took out
 * of it. `prefers`: the attending's saved preferences in their order. What they mention first comes first; the
 * preferences themselves are never in it.
 */
export function attendingMessage(c: GasCase, prefers: readonly string[] = [], staff: string[] = []): { text: string; taken: string } {
  const none = { text: "", taken: "" };
  if (isSample(c.draft)) return none;
  const suggested = new Set<string>(suggestedFields(c));
  const d = c.draft;
  const p = d.kind === "procedure" ? d : undefined;
  const list = (field: "anesthesia" | "airwayTechniques" | "vascularAccess" | "monitoring") =>
    // "+", as a list with commas reads as "Last, First" to the identifier check.
    p && !suggested.has(field) ? p[field].join(" + ") : "";
  const { asa, ageBand } = knownFacts(d, c.asks);
  const own = (id: PlanSectionId, name = "") => {
    const { chips, lines } = planSection(c, id);
    const text = said(chips.join(" + "), ...lines.filter((l) => !ask(l)));
    return text && name ? `${name} ${text}` : text;
  };
  const form = c.planForm;
  // A pasted or dictated plan, in the resident's words, unless the form already says it.
  const written = c.checklist.filter((i) => i.from === "plan" && !i.suggested && i.source !== PLAN_FORM_SOURCE).map((i) => i.text);

  const lines: Line[] = [
    { label: "History", text: own("history"), about: ["preop"] },
    { label: "Anesthetic", text: said(list("anesthesia"), own("induction", "induction"), own("maintenance", "maintenance")), about: ["drugs"] },
    { label: "Airway", text: said(list("airwayTechniques"), p?.difficultAirway === "Anticipated" && "difficult airway anticipated"), about: ["airway"] },
    { label: "Access and monitors", text: said(list("vascularAccess"), list("monitoring")), about: ["lines"] },
    { label: "Pain", text: own("pain"), about: ["blocks"], words: /\b(?:pain|analges\w*|opioids?|narcotics?)\b/i },
    { label: "PONV", text: own("ponv"), about: [], words: /\b(?:ponv|nausea|antiemetics?)\b/i },
    { label: "Emergence", text: own("emergence"), about: [], words: /\b(?:emergence|wake-?up|reversal|extubat\w*)\b/i },
    { label: "After", text: own("destination"), about: ["postop"], words: /\b(?:pacu|icu)\b/i },
    { label: "Also", text: said(...written.filter((t) => !ask(t) && !(form && sentenceRedundant(t, form))), own("notes")), about: [] },
  ];
  // The questions the resident wrote down, on the plan or among their own items.
  const questions = [
    ...(["intro", "patient", "history", "induction", "maintenance", "emergence", "pain", "ponv", "destination", "notes"] as const).flatMap(
      (id) => planSection(c, id).lines,
    ),
    ...written,
    ...c.checklist.filter((i) => i.from === "mine").map((i) => i.text),
  ].filter((t, i, all) => ask(t) && all.indexOf(t) === i);
  const plan = lines.filter((l) => l.text);
  if (!plan.length && !questions.length) return none;

  const first = (l: Line) => {
    const at = prefers.findIndex((t) => {
      const named = lines.find((x) => x.words?.test(t));
      return named ? named === l : l.about.includes(sectionFor({ text: t, from: "mine", phase: "" }));
    });
    return at < 0 ? prefers.length : at;
  };
  const name = greeting(messageTo(c));
  const text = [
    `Hi${name ? ` ${name}` : ""}, my plan for this case:`,
    [!suggested.has("procedure") && d.procedure, ageBand && `age ${ageBand}`, asa, own("intro"), own("patient")].filter(Boolean).join(", "),
    ...plan.sort((a, b) => first(a) - first(b)).map((l) => `${l.label}: ${l.text}`),
    ...questions.map((q, i) => (i ? q : `${questions.length > 1 ? "Questions" : "Question"}: ${q}`)),
  ].filter(Boolean);
  return cleanMessage(text.join("\n"), ageBand, [...staff, name, c.draft.attending].filter(Boolean));
}

const SMALL_WORDS = new Set("the and for with not before after until from use has have wants likes prefers always never only every per".split(" "));
const wordsOf = (t: string) => t.toLowerCase().match(/[\p{L}\d]{3,}/gu) ?? [];

/** The saved preferences the message does not repeat word for word: for the resident, beside the message. */
export function unsaid(prefers: readonly string[], message: string): string[] {
  const has = new Set(wordsOf(message));
  return prefers.filter((t) => {
    const words = wordsOf(t).filter((w) => !SMALL_WORDS.has(w));
    return !words.length || words.some((w) => !has.has(w));
  });
}
