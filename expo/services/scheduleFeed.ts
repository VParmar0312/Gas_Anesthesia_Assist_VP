/**
 * K-34: the app's wiring for calendar feeds: the Keychain for the links (chunked, this device only, as for the sign-in
 * session), the schedule store, the phone's fetch and its local day. See services/scheduleFeedCore.ts.
 */
import { withBothWords } from "../content/acgme/spelling";
import { acgmeCaseStore, acgmeSpellingStore, loggedAttendings, scheduleStore } from "./data";
import { keychain } from "./supabase";
import { chunkedStore } from "./supabaseCore";
import type { FeedDeps } from "./scheduleFeedCore";
import { localDate } from "../content/serviceDay";

export function feedDeps(): FeedDeps {
  const k = keychain();
  return {
    links: k ? chunkedStore(k) : null,
    state: scheduleStore,
    fetch: (url, init) => fetch(url, init),
    now: () => new Date(),
    today: () => localDate(),
    // K-35, D-79: only attendings already in the case log can be kept from a feed, in their logged spelling.
    // S-516: the feed still writes the word one had before it took ACGME's spelling.
    attendings: async () => {
      await Promise.all([acgmeCaseStore.load(), acgmeSpellingStore.load()]);
      return withBothWords(acgmeSpellingStore.snapshot().data, "attending", loggedAttendings(acgmeCaseStore.snapshot().data));
    },
  };
}
