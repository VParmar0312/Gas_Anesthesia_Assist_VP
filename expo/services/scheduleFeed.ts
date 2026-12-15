/**
 * K-34: the app's wiring for calendar feeds: the Keychain for the links (chunked, this device only, as for the sign-in
 * session), the schedule store, the phone's fetch and its local day. See services/scheduleFeedCore.ts.
 */
import { acgmeCaseStore, loggedAttendings, scheduleStore } from "./data";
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
    attendings: async () => {
      await acgmeCaseStore.load();
      return loggedAttendings(acgmeCaseStore.snapshot().data);
    },
  };
}
