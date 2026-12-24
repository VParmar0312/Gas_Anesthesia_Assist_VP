/**
 * F-09 (U7.3): the one way a typed or proposed preference is kept: the length and the tone first, then the identifier
 * check inside savePref, then this phone's own store. A refusal always says why, and nothing was written.
 */
import { MAX_PREF_TEXT, MAX_PREFS, savePref } from "../content/attendingPrefs";
import { editPref } from "../content/attendingCard";
import { staffNames } from "../content/acgme/quickLog";
import { caseStaff } from "../content/caseWorkspace";
import { toneFlag, toneQuestion } from "../content/toneRules";
import { describeFindings, type Finding } from "../utils/deidentify";
import { acgmeCaseStore, acgmeSpellingStore, attendingPrefsStore, workspaceStore } from "./data";

/** Under a field that takes a preference. */
export const PREF_HINT = "How to prepare, not about a patient. Names and dates are taken out on this phone.";

/** The names the identifier check keeps: the resident's own staff. */
const staff = () => [
  ...staffNames(acgmeCaseStore.snapshot().data),
  ...caseStaff(workspaceStore.snapshot().data, attendingPrefsStore.snapshot().data),
];

/** Why this text may not be kept as a preference of `name`, before anything is written. */
export function prefProblem(name: string, text: string): string | undefined {
  const t = text.trim();
  if (!t) return "Type a preference first.";
  if (t.length > MAX_PREF_TEXT) return `Keep it to ${MAX_PREF_TEXT} characters; this has ${t.length}.`;
  const word = toneFlag(t, [name]);
  return word && toneQuestion(word);
}

const WHY = {
  empty: () => "Nothing is left once names and dates are taken out. Say how to prepare.",
  have: (name: string) => `Already in ${name}'s preferences.`,
  full: (name: string) => `${name}'s list is full (${MAX_PREFS}). Remove one first.`,
};
export const takenOut = (removed: Finding[]) => (removed.length ? ` Taken out on this phone: ${describeFindings(removed)}.` : "");

async function write(name: string, text: string, how: (...a: Parameters<typeof savePref>) => Omit<ReturnType<typeof savePref>, "added">): Promise<Finding[]> {
  const no = prefProblem(name, text);
  if (no) throw Error(no);
  let r!: ReturnType<typeof how>;
  await attendingPrefsStore.update((all) => (r = how(all, name, text, staff(), new Date(), acgmeSpellingStore.snapshot().data)).all);
  if (r.why) throw Error(WHY[r.why](name));
  return r.removed;
}

/** Keeps a new preference and gives what the identifier check took out; throws the reason when it is not kept. */
export const addPreference = (name: string, text: string) => write(name, text, savePref);

/** The same for one that is rewritten. */
export const rewritePreference = (name: string, from: string, to: string) =>
  write(name, to, (all, who, text, known, now, pairs) => editPref(all, who, from, text, known, pairs ?? [], now));
