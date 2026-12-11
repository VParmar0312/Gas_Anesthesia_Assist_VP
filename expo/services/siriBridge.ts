/**
 * B-29k: where spoken Siri entries come from. The native App Intent (B-29c, B-29d) will provide a source that reads
 * the App Group container and deletes each entry as it is taken; until it exists there is no source on any platform,
 * and tests pass their own. Gas keeps only the de-identified inbox items (content/acgme/siriInbox.ts).
 */
import {
  InboxItem,
  SpokenEntry,
  spokenEntryExpired,
  toInboxItems,
} from "../content/acgme/siriInbox";

export interface SpokenSource {
  /** Returns the waiting entries and removes them from the shared container. */
  take(): Promise<SpokenEntry[]>;
}

/** The source in this build: none yet (the native module is B-29c). */
export const nativeSpokenSource: SpokenSource | null = null;

interface InboxStore {
  snapshot(): { data: InboxItem[] };
  load(): Promise<void>;
  update(change: (current: InboxItem[]) => InboxItem[]): Promise<void>;
}

/**
 * Moves waiting entries into the inbox; returns how many new items were added. Entries older than
 * SPOKEN_ENTRY_MAX_DAYS were taken out of the container with the rest and are dropped unread (L-24).
 */
export async function importSpoken(
  source: SpokenSource | null,
  store: InboxStore,
  keepNames: string[] = [],
  now: Date = new Date(),
): Promise<number> {
  if (!source) return 0;
  await store.load();
  const entries = (await source.take()).filter(
    (e) => !spokenEntryExpired(e, now),
  );
  if (!entries.length) return 0;
  let added = 0;
  await store.update((current) => {
    const items = toInboxItems(
      entries,
      new Set(current.map((i) => i.id)),
      keepNames,
    );
    added = items.length;
    return [...current, ...items];
  });
  return added;
}
