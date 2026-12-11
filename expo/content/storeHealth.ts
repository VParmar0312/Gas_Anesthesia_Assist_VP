/**
 * B-20a: what the resident is told when Gas cannot read something it saved on the phone. The store keeps the raw data
 * as it was (services/store.ts never overwrites invalid data), so the message says nothing is lost and where the
 * export and restore are. Pure, so the wording is tested.
 */
export type StoreState = {
  name: string;
  loaded: boolean;
  error: string | null;
  writeError?: string | null;
};

export function storeProblems(states: StoreState[]): string[] {
  return states.filter((s) => s.loaded && s.error).map((s) => s.name);
}

const listOf = (names: string[]) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Y-07b: stores whose last change the phone refused, but whose saved data reads normally. */
export function storeWriteProblems(states: StoreState[]): string[] {
  return states.filter((s) => s.loaded && !s.error && s.writeError).map((s) => s.name);
}

export function storeWriteText(names: string[]): string | null {
  if (!names.length) return null;
  return `Your last change to your ${listOf(names)} was not saved on this phone. What was saved before is kept; try again, and if it keeps failing, free some storage on the phone.`;
}

export function storeProblemText(names: string[]): string | null {
  if (!names.length) return null;
  const list = listOf(names);
  return `Gas could not read your ${list} on this phone, so new changes there are not saved. The saved data is kept as it was. In Preferences & data, Storage recovery exports it and can restore the previous copy.`;
}
