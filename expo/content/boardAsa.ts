import type { ProcedureCase } from "./acgme/caseModel";

/** A suggestion for the resident to confirm. Never set a draft field on parse.
 * Limit to one explicit numeric class: at the end of the label, or anywhere with an attached E (B06), which aspirin
 * never has.
 * Do not infer urgency from the procedure name or from "stat". */
export function boardAsa(label = "") {
  if (label.length >= 120) return; // Board labels may have been truncated.
  const match =
    /(?:^|[\s,;])asa\s*(?:class\s*)?([1-6])(e?)$/i.exec(label.trim()) ??
    /(?:^|[\s,;])asa\s*(?:class\s*)?([1-6])(e)(?=[\s,;])(?!.*(?:\basa\b|\b(?:vs|or)\b|[?]))/i.exec(
      label.trim(),
    );
  if (!match || !/[a-z]/i.test(label.slice(0, match.index))) return;
  if (
    /\b(?:asa|prior|history|hx|previous|possible|prob|probably|perhaps|if|vs|not|no|aspirin|hold|meds?|taking|allergy|allergic|on|was|consider|maybe|likely|suspected|pending|without)\b|[?]/i.test(
      label.slice(0, match.index),
    )
  )
    return;
  const asa = Number(match[1]) as ProcedureCase["asa"];
  return {
    title: match[2] ? `Confirm ASA ${asa} · Emergency` : `Confirm ASA ${asa}`,
    patch: match[2] ? { asa, emergency: true } : { asa },
  };
}
