/**
 * E-33h (D-07, D-09): the text Start a case may send to the case builder for a first detail ("0730 TKA spinal
 * Dr. Okafor"). Measured on tests/fixtures/first-detail-golden.json before wiring (ops/LEDGER.md E-33h): the board rules
 * alone got every field right on 8 of 21 lines, the rules with the case builder filling only their blanks on 17.
 *
 * Two de-identifiers read the line: the plan de-identifier (the same as Paste a plan) and the board parser, which also
 * drops a patient name written before an age ("Jane Doe 81 yo M"). Anything either one removed is removed from what
 * is sent; kept staff names (the resident's attendings) stay, so the attending can be suggested.
 */
import { agesOver89, boardAge, parseBoardLine, sexedAges } from "./acgme/board";
import { addCompactAge } from "./acgme/compactAge";
import { parsePlanText, type ParsedPlan } from "./acgme/parsePlan";
import { findIdentifiers, oneSpelling, plainLetters } from "../utils/deidentify";

export function firstDetailBuildText(
  typed: string,
  staff: string[],
): { clean: string; staff: string[]; parsed: ParsedPlan } | null {
  const text = oneSpelling(typed);
  const line = parseBoardLine(text, staff);
  if (!line) return null;
  // Mask what the board parser found in the line as written before the plan de-identifier runs: once that de-identifier
  // has rewritten part of a name ("Petrov, Ilya A." -> "Petrov, Ilya [NAME]"), the board finding no longer matches the
  // text and the rest of the name would be sent. S-455: by position and joined with what the de-identifier finds in the
  // whole line, for two findings may share a word.
  const spans = line.findings.flatMap((f) => {
    const t = f.text.trim();
    if (!t) return [];
    // A name only as a whole word: the surname Cho is not part of "Chole".
    const exact = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const name = f.type === "NAME";
    const [open, close] = [name && /^\p{L}/u.test(t) ? "(?<!\\p{L})" : "", name && /\p{L}$/u.test(t) ? "(?!\\p{L})" : ""];
    return [...text.matchAll(new RegExp(open + exact + close, "gu"))].map((m) => ({ type: f.type, start: m.index, end: m.index + m[0].length }));
  });
  spans.push(...findIdentifiers(text, staff));
  let masked = "";
  let done = 0;
  for (const f of spans.sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (f.start >= done) masked += `${text.slice(done, f.start)}[${f.type}]`;
    done = Math.max(done, f.end);
  }
  masked += text.slice(done);
  // An age over 89 is an identifier (HIPAA Safe Harbor). The plan de-identifier catches "92 yo" but not the board's
  // short forms ("94F", "pt 91 M"), which the board parser reads as an age; mask those here.
  const age = boardAge(plainLetters(masked));
  if (age && age.months >= 90 * 12) masked = masked.replace(age.text, "[AGE>89] ");
  for (const s of sexedAges(plainLetters(masked)))
    if (s.months >= 90 * 12) masked = masked.replace(s.text, "[AGE>89] ");
  // A relative's too, and one at another time ("father died at 92 y"): nobody's age over 89 is sent.
  for (const s of agesOver89(plainLetters(masked))) masked = masked.replace(s.text, "[AGE>89] ");
  const clean = parsePlanText(masked, staff).clean.replace(/\s{2,}/g, " ").trim();
  // The words as typed tell whose each age is, and that "two year old" was "thirty two year old"; they are not kept. Spaced as `clean`.
  const said = text.replace(/\s{2,}/g, " ").trim(), parsed = parsePlanText(clean, staff, said);
  addCompactAge(parsed, said);
  return { clean, staff, parsed };
}
