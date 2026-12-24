import { DEGREE_AFTER, EPONYM, isKnown, oneApostrophe, PATIENT_CUE, patientBefore } from "../../utils/deidentify";
import { givenNames } from "../../utils/givenNames";

/** Surnames that are words on an OR line and in none of Gas's lists: "ICG green angiography", "visual fields", "Black male". */
const ALSO_WORD = /^(?:black|brown|gr[ae]y|green|rose|hill|fields|banks|grant|marks|graves|swan|lance|waters)$/i;
/** A name as whole words, not inside a longer or a hyphenated one. */
const whole = (name: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}]|\\p{L}[’-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:’s)?(?![\\p{L}\\p{N}]|[’-]\\p{L})`, "giu");

const TITLED = /\b(?:dr|att|attending|staff|anesth\w*)\b[.:]?\s*$/i;
/** Operations and diseases Gas lists by a surname alone that is hardly a first name. */
const ALONE = /^(?:conn|graves|norwood)(?![\p{L}’-])/iu;
/** S-631: where a patient stands: opening the line, also after its room and time, or after "for". */
const OPENS = String.raw`(?:(?:^|\n)(?:[\s|]*(?:(?:or|rm|room|suite)\s*(?:#\s*)?\d+|\d{1,2}:?\d\d)(?![\p{L}\d]))*[\s|]*|\b(?:for|on|of|re|about):?\s+)`;
const PATIENT_HERE = new RegExp(`${OPENS}$`, "iu");
const FIRST_NAME = new RegExp(`${OPENS}(\\p{L}[\\p{L}’-]+)\\s+(?:\\p{L}\\.?\\s+)?$`, "iu");
/** The words beside a saved surname make it another person's whole name: "LEE, BRUCE" in any cell, and where a patient stands
 * "Bruce Lee", "LEE BRUCE |" and "LEE, QUILLON |". `staff`: "Lee, Kim" are two attendings when both are saved. Gives how many
 * letters before and after the surname are that name's too. */
function anothers(name: string, before: string, after: string, staff: string[]): [number, number] | null {
  // "Bruce Lee, MD" is the attending's own whole name.
  if (/\s/.test(name) || TITLED.test(before) || DEGREE_AFTER.test(after) || /(?:\bwith|w\/)\s*$/i.test(before)) return null;
  const ends = (text: string) => /^\s*(?:$|[|·\t\n])|^ {2}/.test(text);
  const saved = (word: string) => staff.some((s) => oneApostrophe(s).toLowerCase().split(/\s+/).includes(word.toLowerCase()));
  // "Mark" and "May" are words too, so with one of those the name has to end its cell.
  const given = (word: string, ended: boolean) => givenNames.has(word.toLowerCase()) && (ended || !isKnown(word)) && !saved(word);
  const first = FIRST_NAME.exec(before)?.[1];
  if (first && given(first, ends(after))) return [before.length - before.lastIndexOf(first), 0];
  const [all, comma, next] = /^(,?)\s*(\p{L}[\p{L}’-]+)/u.exec(after) ?? [];
  if (!all || !next) return null;
  const rest = after.slice(all.length);
  // "LEE, GRAHAM PATCH": the attending, then the operation.
  const words = after.slice(all.length - next.length);
  if (EPONYM.test(words) || ALONE.test(words)) return null;
  // "Marsh, Lewis, Grace |": the attending, then the patient.
  const third = comma && /^,\s*(\p{L}[\p{L}’-]+)/u.exec(rest);
  if (DEGREE_AFTER.test(rest) || (third && given(third[1], ends(rest.slice(third[0].length))))) return null;
  const ended = ends(rest);
  if (ownFirstName(name, before, after, staff)) return null;
  const theirs = comma
    ? given(next, ended) || (ended && PATIENT_HERE.test(before) && /^\p{Lu}{4,}$/u.test(next) && !isKnown(next) && !saved(next))
    : ended && PATIENT_HERE.test(before) && given(next, true);
  return theirs ? [0, all.length] : null;
}

/** An age and sex with a word after it: the patient has been told, and so has some of the case. */
const TOLD = /\d[ \t]*(?:(?:y\/?o|yrs?|mo|wks?|[ymwd])[ \t]*)?[MF]\b.*\p{L}{3}/iu;
/** The attending's own column, last on a line that has told its patient: "SMITH, JOHN | 63M | TKA | GETA | MARSH, HELEN".
 * Gives the first name. Not with another saved name by itself on the line: "TKA 63F Marsh GETA LEE, ROBERT". */
function ownFirstName(name: string, before: string, after: string, staff: string[]): string | null {
  const first = /^,\s*(\p{L}[\p{L}’-]+)\s*(?:$|\n)/u.exec(after)?.[1];
  const line = before.slice(before.lastIndexOf("\n") + 1);
  if (!first || !givenNames.has(first.toLowerCase()) || isKnown(first) || !TOLD.test(line) || PATIENT_HERE.test(line) || CUED.test(line) || !OWN_CELL.test(line) || NOT_THEIRS.test(line) || NAMED.test(line)) return null;
  const other = staff.map((s) => oneApostrophe(s.trim())).filter(Boolean);
  if (other.some((s) => s.toLowerCase() === first.toLowerCase() || [...line.matchAll(whole(s))].some((m) => !/^\s*,\s*\p{L}/u.test(line.slice(m.index + m[0].length))))) return null;
  return first;
}

const OWN_CELL = /(?:[|·\t]|\b(?:geta|ga|mac|lma|tiva|cse|general|spinal|epidural|regional|sedation|block))\s*$/i;
const NOT_THEIRS = /(?:\b(?:patient|pt|name|surgeon|crna|srna|resident|fellow|nurse|rn|mother|father|mom|dad)|\b(?:mrn|dob|id)\b[^|]*)[\s|:(.-]*$/i;
const NAMED = /\b(?:dr\.?|attending:?|anesthesiologist:?)[ \t]+(?:dr\.?[ \t]+)?\p{L}|\p{L},?[ \t]+(?:MD|DO)\b/iu;
const CUED = new RegExp(`${PATIENT_CUE.source}|\\bname\\b[\\s:=-]*$`, "i");
/** S-631: a board line without those whole names, cut before its attending is read: "Helen Marsh | CABG | Dr. Marsh".
 * `typed`: the line with the age that `text` has lost. */
export function withoutOthers(text: string, staff: string[], typed = text): { rest: string; names: string[] } {
  const names: string[] = [];
  let rest = text;
  for (const name of staff.map((s) => oneApostrophe(s.trim())).filter(Boolean)) {
    const full = oneApostrophe(typed);
    const last = [...full.matchAll(whole(name))].at(-1);
    const column = last ? ownFirstName(name, full.slice(0, last.index), full.slice(last.index + last[0].length), staff) : null;
    for (const m of [...oneApostrophe(rest).matchAll(whole(name))].reverse()) {
      const line = oneApostrophe(rest);
      const [before, after] = [line.slice(0, m.index), line.slice(m.index + m[0].length)];
      if (column && after.replace(/^,\s*/, "").trim() === column) {
        // The surname is the attending's; the first name goes, as it may still be a patient's.
        names.push(column);
        rest = rest.slice(0, m.index + m[0].length);
        continue;
      }
      const more = anothers(name, before, after, staff);
      if (!more) continue;
      // With its "Mr." or "name:", as the de-identifier takes it.
      const from = CUED.exec(line.slice(0, m.index - more[0]))?.index ?? m.index - more[0];
      const to = m.index + m[0].length + more[1];
      names.push(rest.slice(from, to));
      rest = `${rest.slice(0, from)} ${rest.slice(to)}`;
    }
  }
  return { rest, names };
}

/**
 * S-626: where a saved attending's name stands by itself in a typed line or note. Never a part of a word or of a longer
 * name: with Lee saved, "gastric sleeve" is no case of Lee's, and Dr. Leeds and Dr. Lee-Park are other people. A name
 * that is a word too ("Stone", "Long") needs a title or "with" before it, a capital at the end of its cell, or a cell
 * of its own, also in capitals: "kidney stone removal", "long arm cast", but "TKA | BURNS | spinal". `staff`: all saved names.
 */
export function savedName(text: string, saved: string, staff: string[]): RegExpExecArray[] {
  const name = oneApostrophe(saved.trim());
  if (!name) return [];
  const line = oneApostrophe(text);
  return [...line.matchAll(whole(name))].filter((m) => {
    const before = line.slice(0, m.index);
    const after = line.slice(m.index + m[0].length);
    if (patientBefore(before, after)) return false;
    if (TITLED.test(before)) return true;
    if (anothers(name, before, after, staff)) return false;
    // "Miller 2", "Graves disease", "Hill-Sachs".
    if (EPONYM.test(line.slice(m.index, m.index + 40))) return false;
    if (!isKnown(name) && !ALSO_WORD.test(name)) return true;
    // "with Long GETA", not "with stone extraction", "with NG tube", "With Long Stem".
    if (/(?:\bwith|w\/)\s*$/i.test(before)) return /^\p{Lu}\p{Ll}/u.test(m[0]) ? !/^\s+\p{L}*\p{Ll}/u.test(after) : !/^\p{Lu}/u.test(m[0]) && !after.trim();
    // A cell of its own: a board in capitals, or one pasted with tabs or double spaces.
    if (/^\p{Lu}/u.test(m[0]) && m[0].length > 2 && /(?:[|\t·]\s*| {2,})$/.test(before) && /^\s*(?:$|[|·])|^ *\t| {2,}/.test(after.slice(0, 1 + after.search(/\S|$/)))) return true;
    // First on the line it needs a column mark after it: "White | CABG", not "Burns, 30% TBSA".
    return /^\p{Lu}\p{Ll}/u.test(m[0]) && (before.trim() ? /[^\s\p{L}\p{N}]\s*$/u.test(before) && /^\s*(?:$|[^\s\p{L}])/u.test(after) : /^\s*[|/\t·]/u.test(after));
  });
}

/**
 * The saved names a line may keep. One that is a word too and stands nowhere on it as an attending's is not kept: the
 * line may hold a patient with that surname ("Emma Stone 45F lap chole"), who is taken out as if it were not saved.
 */
export const keptOn = (text: string, saved: string[]): string[] =>
  saved.filter((name) => savedName(text, name, saved).length > 0 || !whole(oneApostrophe(name.trim())).test(oneApostrophe(text)));

/** True when saved names are all the words of `run`: "Lee", "Dr. Lee", not "Bruce Lee", nor "Handley" with An saved. */
export function onlySaved(run: string, saved: string[]): boolean {
  const was = oneApostrophe(run);
  const left = saved.map((n) => oneApostrophe(n.trim())).filter(Boolean).reduce((t, n) => t.replace(whole(n), " "), was);
  return left !== was && !/\p{L}{2}/u.test(left.replace(/\b(?:dr|md)\b/gi, " "));
}
