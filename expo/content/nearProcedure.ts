/**
 * S-386: a case name with one letter wrong ("apendectomy") matches no setup, so its checklist stays empty. This finds the
 * procedure the resident most likely meant, by the search's one-edit rule, for the case page and Start a case (S-680)
 * to offer as a tap. It is never applied by itself: one letter can be another operation.
 */
import { near } from "../services/search";
import { procedureIndex } from "./acgme/parsePlan";
import { checklistsForLabel, type BoardChecklist } from "./boardChecklists";

/** Long enough that a word one letter away is a slip and not another short word. */
const LONG_WORD = /[a-z]{7,}/g;
let known: Set<string> | undefined;
const knownWords = () => (known ??= new Set(procedureIndex().flatMap((t) => t.term.match(LONG_WORD) ?? [])));

export type NearProcedure = {
  /** The misspelled words. */
  typed: string[];
  /** The corrected words alone, for the question. */
  meant: string;
  /** The case name with those words corrected. */
  label: string;
  setups: BoardChecklist[];
};

const rightWord = (word: string) => (knownWords().has(word) ? undefined : [...knownWords()].find((w) => near(word, w)));

/** `declined`: misspelled words whose offer the resident has put away (S-680). */
export function nearProcedure(name: string, ageBand?: string, declined: readonly string[] = []): NearProcedure | undefined {
  const typed: string[] = [];
  const meant: string[] = [];
  const label = name.toLowerCase().replace(LONG_WORD, (word) => {
    const right = declined.includes(word) ? undefined : rightWord(word);
    if (right) {
      typed.push(word);
      meant.push(right);
    }
    return right ?? word;
  });
  if (!meant.length || checklistsForLabel(name, 2, ageBand).length) return undefined;
  const setups = checklistsForLabel(label, 2, ageBand);
  return setups.length ? { typed, meant: meant.join(" "), label, setups } : undefined;
}

/** The resident's own text with the offered words put right and nothing else changed. */
export const withRightWords = (text: string, { typed }: NearProcedure): string =>
  text.replace(/[a-z]{7,}/gi, (word) => (typed.includes(word.toLowerCase()) ? rightWord(word.toLowerCase())! : word));
