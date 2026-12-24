/**
 * S-386: a case name with one letter wrong ("apendectomy") matches no setup, so its checklist stays empty. This finds the
 * procedure the resident most likely meant, by the search's one-edit rule, for the case page to offer as a tap. It is
 * never applied by itself: one letter can be another operation.
 */
import { near } from "../services/search";
import { procedureIndex } from "./acgme/parsePlan";
import { checklistsForLabel, type BoardChecklist } from "./boardChecklists";

/** Long enough that a word one letter away is a slip and not another short word. */
const LONG_WORD = /[a-z]{7,}/g;
let known: Set<string> | undefined;
const knownWords = () => (known ??= new Set(procedureIndex().flatMap((t) => t.term.match(LONG_WORD) ?? [])));

export type NearProcedure = {
  /** The corrected words alone, for the question. */
  meant: string;
  /** The case name with those words corrected. */
  label: string;
  setups: BoardChecklist[];
};

export function nearProcedure(name: string, ageBand?: string): NearProcedure | undefined {
  const typed = name.toLowerCase();
  const words = knownWords();
  const meant: string[] = [];
  const label = typed.replace(LONG_WORD, (word) => {
    const right = words.has(word) ? undefined : [...words].find((w) => near(word, w));
    if (right) meant.push(right);
    return right ?? word;
  });
  if (!meant.length || checklistsForLabel(name, 2, ageBand).length) return undefined;
  const setups = checklistsForLabel(label, 2, ageBand);
  return setups.length ? { meant: meant.join(" "), label, setups } : undefined;
}
