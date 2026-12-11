/**
 * B-29k (D-39): the Siri inbox. Raw spoken entries become de-identified inbox items; the raw text is never stored; an
 * item becomes a case only when every required field is known. All samples are synthetic.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  caseFromInboxItem,
  InboxItem,
  isInbox,
  NOTE_LIMIT,
  SPOKEN_ENTRY_MAX_DAYS,
  SpokenEntry,
  spokenEntryExpired,
  toInboxItems,
} from "../content/acgme/siriInbox";
import { caseProblems, minimumsCountedBy } from "../content/acgme/caseModel";
import { importSpoken, SpokenSource } from "../services/siriBridge";
import { KeyValue, Store } from "../services/store";

const ctx = {
  today: "2026-12-03",
  yearInProgram: 2 as const,
  site: "University Hospital",
  attending: "Dr Example",
};
const entry = (id: string, text: string): SpokenEntry => ({
  id,
  text,
  capturedAt: "2026-12-03T14:05:00Z",
  capturedOn: "2026-12-03",
});

function memory(): KeyValue & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem: async (k) => raw.get(k) ?? null,
    setItem: async (k, v) => {
      raw.set(k, v);
    },
  };
}

test("entries become inbox items with parsed fields; empty and repeated entries are skipped", () => {
  const items = toInboxItems(
    [
      entry(
        "a",
        "Combined spinal-epidural on a 30-year-old woman for a C-section, ASA 2",
      ),
      entry("b", "   "),
      entry("a", "duplicate"),
      entry("c", "labor epidural"),
    ],
    new Set(),
  );
  assert.deepEqual(
    items.map((i) => i.id),
    ["a", "c"],
  );
  assert.deepEqual(items[0].fields.anesthesia, ["Combined spinal-epidural"]);
  assert.equal(items[0].fields.category, "Cesarean section");
  assert.deepEqual(items[0].missing, []);
  assert.deepEqual(items[1].missing, ["Patient age band", "ASA class"]);
  assert.ok(isInbox(items));
});

test("an item already in the inbox is not added again", () => {
  assert.equal(toInboxItems([entry("a", "spinal")], new Set(["a"])).length, 0);
});

test("identifiers spoken to Siri are removed and only the de-identified text is kept", () => {
  const [item] = toInboxItems(
    [
      entry(
        "x",
        "Mrs. Jane Doe MRN 98765432, 40 year old, spinal for TKA, ASA 2",
      ),
    ],
    new Set(),
  );
  assert.doesNotMatch(JSON.stringify(item), /Doe|98765432/);
  assert.match(item.removed, /name/);
  assert.match(item.removed, /record or ID number/);
});

test("importSpoken stores no raw text, takes entries once, and adds only new items", async () => {
  const kv = memory();
  const store = new Store<InboxItem[]>(kv, "gas:siri-inbox:v1", [], isInbox);
  let waiting: SpokenEntry[] = [
    entry(
      "1",
      "Mr. Bob Example MRN 11223344, 70 year old, general for hip, ASA 3",
    ),
    entry("2", "labor epidural, 25 year old, ASA 2"),
  ];
  const source: SpokenSource = {
    take: async () => {
      const out = waiting;
      waiting = [];
      return out;
    },
  };
  // The fixtures are dated 3 Dec 2026; the clock is pinned to that afternoon so they are inside the 7-day limit.
  const now = new Date("2026-12-03T15:00:00Z");
  assert.equal(await importSpoken(source, store, [], now), 2);
  assert.equal(await importSpoken(source, store, [], now), 0);
  const saved = [...kv.raw.values()].join("\n");
  assert.doesNotMatch(saved, /Bob Example|11223344/);
  assert.equal(store.snapshot().data.length, 2);
  assert.equal(await importSpoken(null, store), 0);
});

test("L-24: a raw spoken entry older than 7 days is dropped unread, and one with no readable time too", async () => {
  const kv = memory();
  const store = new Store<InboxItem[]>(kv, "gas:siri-inbox:v1", [], isInbox);
  const at = (id: string, capturedAt: string): SpokenEntry => ({
    ...entry(id, "labor epidural, 25 year old, ASA 2"),
    capturedAt,
  });
  let waiting: SpokenEntry[] = [
    at("fresh", "2026-12-03T14:05:00Z"),
    at("six-days", "2026-11-27T15:00:00Z"),
    at("eight-days", "2026-11-25T14:00:00Z"),
    at("no-time", "sometime"),
  ];
  const source: SpokenSource = {
    take: async () => {
      const out = waiting;
      waiting = [];
      return out;
    },
  };
  const now = new Date("2026-12-03T14:05:00Z");
  assert.equal(SPOKEN_ENTRY_MAX_DAYS, 7);
  assert.equal(await importSpoken(source, store, [], now), 2);
  assert.deepEqual(
    store.snapshot().data.map((i) => i.id),
    ["fresh", "six-days"],
  );
  // Taken means gone from the container, expired or not: nothing waits to be read again.
  assert.equal(waiting.length, 0);
  assert.equal(
    spokenEntryExpired(at("edge", "2026-11-26T14:05:00Z"), now),
    false,
  );
});

test("Yes turns a complete item into a valid case that counts toward the right minimums", () => {
  const [item] = toInboxItems(
    [
      entry(
        "a",
        "Combined spinal-epidural on a 30-year-old woman for a C-section, ASA 2",
      ),
    ],
    new Set(),
  );
  const r = caseFromInboxItem(item, ctx, {}, new Set());
  assert.ok("case" in r);
  assert.deepEqual(caseProblems(r.case), []);
  assert.equal(r.case.date, "2026-12-03");
  assert.equal(r.case.site, "University Hospital");
  assert.equal(r.case.yearInProgram, 2);
  assert.deepEqual(minimumsCountedBy(r.case), [
    "cesarean",
    "epidural",
    "spinal",
  ]);
  assert.ok(r.case.note!.length <= NOTE_LIMIT);
});

test("a missing field stops Yes until the resident answers it on the card", () => {
  const [item] = toInboxItems([entry("b", "labor epidural")], new Set());
  const blocked = caseFromInboxItem(item, ctx, {}, new Set());
  assert.deepEqual(blocked, { problems: ["Patient age band", "ASA class"] });
  const done = caseFromInboxItem(
    item,
    ctx,
    { ageBand: "12 to <65 years", asa: 2 },
    new Set(),
  );
  assert.ok("case" in done);
  assert.deepEqual(done.case.anesthesia, ["Epidural"]);
});

test("without a usual site or attending the case reports what is missing (never invented)", () => {
  const [item] = toInboxItems(
    [entry("a", "spinal, 50 year old, ASA 2")],
    new Set(),
  );
  const r = caseFromInboxItem(
    item,
    { ...ctx, site: "", attending: "" },
    {},
    new Set(),
  );
  assert.deepEqual(r, { problems: ["Site", "Attending"] });
});
