/**
 * E-33h (D-07, D-09): the text Start a case may send to the case builder for a first detail ("0730 TKA spinal
 * Dr. Okafor"). Measured on tests/fixtures/first-detail-golden.json before wiring (ops/LEDGER.md E-33h): the board rules
 * alone got every field right on 8 of 21 lines, the rules with the case builder filling only their blanks on 17.
 *
 * Two de-identifiers read the line: the plan de-identifier (the same as Paste a plan) and the board parser, which also
 * drops a patient name written before an age ("Jane Doe 81 yo M"). Anything either one removed is removed from what
 * is sent; kept staff names (the resident's attendings) stay, so the attending can be suggested.
 */
import { boardAge, parseBoardLine, sexedAges } from "./acgme/board";
import { parsePlanText, type ParsedPlan } from "./acgme/parsePlan";

export function firstDetailBuildText(
  text: string,
  staff: string[],
): { clean: string; staff: string[]; parsed: ParsedPlan } | null {
  const line = parseBoardLine(text, staff);
  if (!line) return null;
  // Mask what the board parser found in the line as written, longest first, before the plan de-identifier runs: once
  // that de-identifier has rewritten part of a name ("Petrov, Ilya A." -> "Petrov, Ilya [NAME]"), the board finding no
  // longer matches the text and the rest of the name would be sent.
  let masked = text;
  for (const f of [...line.findings].sort((a, b) => b.text.length - a.text.length)) {
    const t = f.text.trim();
    if (!t) continue;
    // A name only as a whole word: the surname Cho is not part of "Chole".
    const exact = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const [open, close] = [/^\p{L}/u.test(t) ? "(?<!\\p{L})" : "", /\p{L}$/u.test(t) ? "(?!\\p{L})" : ""];
    masked =
      f.type === "NAME"
        ? masked.replace(new RegExp(open + exact + close, "gu"), "[NAME]")
        : masked.split(t).join(`[${f.type}]`);
  }
  // An age over 89 is an identifier (HIPAA Safe Harbor). The plan de-identifier catches "92 yo" but not the board's
  // short forms ("94F", "pt 91 M"), which the board parser reads as an age; mask those here.
  const age = boardAge(masked);
  if (age && age.months >= 90 * 12) masked = masked.replace(age.text, "[AGE>89] ");
  for (const s of sexedAges(masked))
    if (s.months >= 90 * 12) masked = masked.replace(s.text, "[AGE>89] ");
  const clean = parsePlanText(masked, staff).clean.replace(/\s{2,}/g, " ").trim();
  return { clean, staff, parsed: parsePlanText(clean, staff) };
}
