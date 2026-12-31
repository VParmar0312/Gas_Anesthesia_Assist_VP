import { boardAge, clearAge } from "./board";
import { AgeBand } from "./caseModel";
import { ageOf } from "./maskNames";
import { ageBandFromMonths } from "./migrate";
import type { ParsedCase } from "./parseCaseText";
import { plainLetters } from "../../utils/deidentify";

/**
 * The age band of a text whose own reader found none, from a board's compact forms ("45M", "87yoM"), put on `read`: a typed line,
 * a pasted plan and a description by voice give the same one. `typed`: the words before any name was taken out; not kept.
 */
export function addCompactAge(read: Pick<ParsedCase, "clean" | "fields" | "evidence" | "missing">, typed: string): AgeBand | undefined {
  // S-546: the words that make weeks a pregnancy's may have gone with a name, so the text as typed has to agree.
  const age = !read.fields.ageBand && ageOf(read.clean) && boardAge(plainLetters(typed)) && clearAge(read.clean, typed);
  if (!age) return undefined;
  read.fields.ageBand = ageBandFromMonths(age.months);
  read.evidence.ageBand = read.fields.ageBand;
  read.missing = read.missing.filter((x) => x !== "Patient age band");
  return read.fields.ageBand;
}
