/**
 * B-20a: what the resident is told when Gas cannot read something it saved on the phone. The store keeps the raw data
 * as it was (services/store.ts never overwrites invalid data), so the message says nothing is lost and where the
 * export and restore are. Pure, so the wording is tested.
 */
export type StoreState = { name: string; loaded: boolean; error: string | null };

export function storeProblems(states: StoreState[]): string[] {
  return states.filter((s) => s.loaded && s.error).map((s) => s.name);
}

export function storeProblemText(names: string[]): string | null {
  if (!names.length) return null;
  const list =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Gas could not read your ${list} on this phone, so new changes there are not saved. The saved data is kept as it was. In Preferences & data, Storage recovery exports it and can restore the previous copy.`;
}
