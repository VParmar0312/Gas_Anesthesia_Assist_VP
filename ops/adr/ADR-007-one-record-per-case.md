# ADR-007: One record per case

**Status:** accepted 22 Dec 2026 by the session 6 lead after independent reviews; models only, nothing ran on a phone
(ledger row S-344; approved in principle as GAS2-S5-2, D-118). No app code is changed by this note. Measurements,
models and findings not taken: `ADR-007-evidence.md`.

**Question:** how should Gas store a case, so that one change to it is one write, and how do phones move over without
losing a case, a filing receipt or a count? **Builds on it:** S-347 (the store and the move), S-348 (one write per
case), S-349 (proof), S-356 (one set of details), S-097 (backup as a file). **Must hold:** D-07 (de-identified text
only), D-13 and ADR-001 (`filed` only after read-back), D-88 and D-119 (what Progress counts), D-14 (Trash for 30
days), S-083 (the sample is never real).

## 1. Facts this rests on

| Fact | Source |
|---|---|
| A case is spread over four keys: `gas:cases-workspace:v1` (pages), `gas:acgme-cases:v1` (log), `gas:acgme-trash:v1`, `gas:acgme-filing:v1`. Only the Gas label joins them | `expo/services/data.ts:67-162` |
| Logging a case is up to three writes, deleting one from its page up to six; a closed app can leave them apart | `services/workspaceLog.ts`, `services/logTrash.ts`; inventory §3 |
| One tick writes 12 kB with 1 prepared case, 3,541 kB with 300, 11,803 kB with 1,000 | S-321 (Node, not a phone) |
| iOS keeps a value of 1,024 UTF-16 units or fewer inside `manifest.json`, a longer one in its own file. `multiSet` writes the files, then the manifest once, last | `RNCAsyncStorage.mm:21, 625-650, 715-753` (AsyncStorage 2.2.0) |
| When a value shrinks to 1,024 or fewer, its file is deleted before the manifest is written: a kill between them loses it | `:625-633` |
| A manifest entry whose write was refused stays in memory, and the next successful manifest write saves it | `:632, 641, 750` |
| A file that exists but cannot be read gives an error once; its key then leaves the in-memory manifest, and a second read gives null with no error. A missing file gives null with no error at once | `:82-107, 590-606` |
| `multiRemove` ignores a file it cannot delete. For a key that is no longer in memory it writes nothing and reports success | `multiRemove` |
| If the manifest cannot be opened, every call gives an error, and the next call tries again | `_ensureSetup` |
| `multiGet` rejects the whole call when one key fails; its callback gets one error per failed key, with the key | `src/AsyncStorage.native.ts:202-235`, `src/helpers.ts` |
| `clear()` removes the storage folder; `multiRemove` cannot remove a file no key lists | `:837-880` |

## 2. Decision

1. **One key per case**, holding its page, log entry, deleted copy, filing receipt and place in each list.
2. **The four stores stay as views** (§2.1) with the same names, types and keys, so screens and rules do not change in
   S-347.
3. **S-347:** each view keeps its own queue. **S-348:** one queue, and one call that changes a case in one write.
4. **The move copies.** It reads the old stores, writes records, compares, and writes a marker last. Old stores are
   never written by it, and are removed 30 days later.
5. **No value changes in the move.** Where page and log entry differ, both stay as they are until S-356 (§9).

### 2.1 What a view does

`store.ts` gets an interface `StoreView<T>` with the members below. `Store` implements it, and so does the view. A
view's members are bound (arrow fields, as on `Store`), because `useSyncExternalStore` and Recovery pass them loose.
`useStore` and the helpers of §14 take the interface, so today's tests can go on passing a `Store`. While Gas works on
the old stores (§5.3, §6.1), each member calls the old `Store`.

| Member | On a view |
|---|---|
| `snapshot`, `subscribe`, `load` | The list. One load for all four. `error` only when the whole store cannot be read (§6.2) |
| `update(fn)` | Runs `fn` on the list, checks the result with today's validator, writes the records that changed; none if none did |
| `updateAfter(fn)` | S-347 only. S-348 takes it off the interface; `Store` keeps it for the board |
| `key` | Today's key (scene loader, names in exports) |
| `reads(text)` (S-238) | True when a text passes this list's check |
| `raw()` | Today's form, `{"version":1,"data":…}`, made from memory; null when the list is empty |
| `recoverWith(next)`, `startFresh()` | Replace, or empty, that list in every record that was read. One recovery copy of the whole old list goes first, under today's `<key>:recovery:<ms>`, with today's text (not padded) and S-256's rule for how many stay |
| `recoverPrevious()` | Rejects: "No previous backup is available." Recovery does not show the button for a view (§7) |
| `previousRaw()` (S-238) | Null, so S-238's `previousFilings` rejects with the same words |
| `recoveries` | Counts `recoverWith` and `forget` |
| `forget()` | New, on `Store` too: waits for the store's own queue and for a load under way, then empties the list in memory and writes nothing. Only Erase uses it (§7.1) |

**Matching a changed list to records,** in this order: the same object; the same page id, or the same label for a log
or Trash entry (repeats pair up in list order); the same index, if the length is the same and neither side has a match
(a new label). What is left in the old list is removed; what is left in the new one is a new part (§3.1). "Old" is the
list `fn` was given. The writer applies only the difference, so a receipt that a log write added meanwhile (§6.4) is
not dropped.

The cases that could not be read sit on the record store, not on `Snapshot`, so the notice names a case once and not
four times.

## 3. The record

```ts
/** `CaseRecord` is already the v1.0.0 type (content/cases.ts), so this one is StoredCase. */
type Placed<T> = { at: number; value: T };

type StoredCase = {
  version: 1;
  /** ISO time of the last ordinary write. Absent on a record only the migration has written. */
  savedAt?: string;
  /** Preparation: the case page. */
  page?: Placed<GasCase>;
  /** The live log entry. */
  log?: Placed<AcgmeCase>;
  /** Copies in Trash. Normally none or one; two after a new label. May hold the same label as `log`. */
  deleted?: Placed<Trashed>[];
  /** Filing receipts by Gas label, as today. */
  filing?: Record<string, FilingState>;
};

/** Every state from the first day (S-238 writes held, S-351 byWord, S-354 submittedAt on filed and changed). */
type FilingState =
  | { status: "draft" }
  | { status: "ready" }
  | { status: "held"; heldAt: string; from: "restore" | "reset" }
  | { status: "byWord"; saidAt: string }
  | { status: "submitted"; submittedAt: string; awaitingReply?: true; caseDate?: string; mapVersion: number; fingerprint: string }
  | { status: "filed" | "changed"; acgmeCaseNumber: string; filedAt: string; submittedAt?: string; mapVersion: number; fingerprint: string };
```

- **Check:** each part goes through today's validators (`isGasCases([page])`, `isAcgmeCases([log])`,
  `isTrash(deleted)`, `isFilingStates(filing)`); each `at` is a finite number. A record fails or passes whole, so a
  case whose receipt is damaged is never shown as ready.
- **Later fields:** an unknown top-level field is carried through every write. A change of meaning raises `version`.
- **`filing` is a map, `deleted` a list,** because a receipt and a Trash entry belong to a label, and a case can get a
  new label (S-177, S-228). Receipts with no case are kept in a record of their own, which needs no previous copy: the
  launch removes one if it is there.
- **One label live and deleted at once** (an older backup, or a close during today's delete): normally in one record.
  After a new label they can sit in two; the action is then two writes under the order rule of §10. Identical copies:
  Delete or Restore finishes the job. Different copies: both refuse, as `checkCollision` does today.

### 3.1 Which record a part goes to

An existing part never moves to another record, except a receipt (below). A new part goes to the first record that
fits, else to a new one. A part that the same change removes still counts as holding its label.

| New part | Goes to the record that has |
|---|---|
| Page | its label (log entry, then Trash, then receipt) and no page yet; or a Trash entry with this page's id |
| Log entry | **the receipt of its label** and no log entry yet; else its label (page, then Trash) and no log entry yet |
| Trash entry | the page named by `pageId`; else its label |
| Receipt | its label (log entry, then page, then Trash) |

- **A log entry always has its receipt beside it.** A write that puts a log entry in a record, or gives it a new
  label, also puts that label's receipt there; the other copy is cleared after it. A close between leaves two copies:
  the more advanced one counts (S-238's `moreAdvanced`). Nothing clears the other one (§17 item 5). So a record that cannot
  be read hides a log entry and its receipt together, never the receipt alone (D-13).
- A row given a new label in the list (same index, same length, old label gone) is the same case and stays put.
- Two pages with one label pass today's check. Each has its own record; in the move the log entry goes with the page
  marked logged, else with the first. With such a pair, a log, delete or restore can touch two records (§10).

### 3.2 Order

`at` is the place in that list, compared as a number; a tie goes to the lower record number.

- The move numbers each list from its array (0, 1, 2, …). Log rows carry no save time, so this cannot be rebuilt
  later.
- Append: last `at` + 1. Prepend (new page, new Trash entry): first `at` − 1. Insert (Restore at its `place`): halfway
  between its neighbors. One gap takes 50 inserts before a tie; a tie can put a restored case one place off.
- Kept rows keep their `at`. Only when a list comes back in another order is it numbered again. That writes many
  records, so a close part-way leaves a mixed order; no case is touched otherwise.
- `Trashed.place` stays as it is, so `content/acgme/trash.ts` and its tests do not change.

## 4. Keys, padding and one write

| Key | Holds |
|---|---|
| `gas:case:v1:000123` | One record. The number is 1 + the highest among the listed records, the listed previous copies and the marker's `unread` and `moved`; never reused while Gas is open |
| `gas:case:v1:000123:previous` | The record before its last write |
| `gas:case-store:v1` | The marker: `state` (`done`, `old` or `erasing`), `movedAt`, `moved` (the highest number the move wrote; absent on a new phone), length and hash of each old store (§8), `unread` (at most 40 numbers) and `removed` (§6.4). At most 544 characters with everything in it |
| `gas:case-store:v1:probe` | Only during the move: the test for room (§5.1) |
| `gas:case-store:v1:recovery:<ms>`, `gas:case-store:v1:removed:<ms>` | Recovery copies (§4.2) |

The number says nothing about the case, because a label can change. The `gas:` prefix keeps every key in the raw
export and in Erase.

**Padding.** Every record, previous copy and recovery copy of §4.2 is stored as
`JSON.stringify(value).padEnd(1200, " ")`. JSON allows trailing spaces, so reading needs no change.

- Why: a log-only record is about 440 characters, 580 with its receipt, so it would live in the manifest and could
  cross 1,024 in both directions. Crossing down can lose the case (§1).
- It also keeps cases out of the manifest, which every small write in Gas rewrites.
- 1,200, not 1,025, leaves room for a miscount. If C-09 encrypts records, pad after encrypting.

**One write.** Write `:previous`, then the record. Each is one file, replaced whole. Killed before or after
`:previous`: the case as it was. Killed after the record: the case as changed. `:previous` is made from the record in
memory, not read back: after a refused write the iOS cache can return the text that was not saved (`:635-638`).

### 4.1 Many records, and removals

- **Changed records:** first their `:previous` copies by `multiSet`, 100 at a time (each equals the record still in
  place, so a close there changes nothing), then the records one by one. One at a time, each first `:previous` would
  rewrite the manifest.
- **New records** go by `multiSet`, 100 at a time; on iOS each group is listed all at once or not at all. A refused
  group, or a refused single new record, is taken back whole with `multiRemove`; otherwise a case reported as not
  saved can appear at a later launch (§1).
- **Killed inside a take-back:** iOS has deleted some files and still lists every key of the group. The next launch
  shows the cases whose files are left, whole. The others are listed with no text (table below). No other case
  changes. The same backup or list can be added again and brings only what is missing.
- **Removing a record** (a page deleted that was never logged, a purge that leaves nothing): write it empty
  (`{"version":1}`) the usual way, then `multiRemove([previous, record])`. An empty record always has a listed
  `:previous`, so a stop inside that call can be told from a lost file (table below).
- **A purge** is a write in which a Trash entry goes and its label is afterwards in neither the log nor Trash. So the
  second write of a Restore in S-347 is not one: its label is in the log by then. If the record stays, remove
  `:previous` first, then write the record without a new one. Closed between, the entry is still there and the purge
  runs again, so a deleted case does not outlive its 30 days in `:previous`. A page removed from a record that stays
  can stay in `:previous` until the record's next change, so without limit for a filed case (T18).

A case exists if its key, its `:previous` or its number in `unread` is there. What the next launch finds:

| Found | Meaning |
|---|---|
| An empty record; or a record with no text whose listed `:previous` has no text either, and no read error | A removal was cut short. Finish it, say nothing |
| A listed record **above `moved`** with no text, no read error, no listed `:previous`, and not in `unread` | Nothing is left of it: a take-back was cut short, or a power cut lost a new file. It does not count towards the 40 (§6.2), gets no number in `unread` and no buttons, and nothing is held for it (§17 item 5). Gas says it in that launch only (§6.3) |
| Any other record with no text, so **every one up to `moved` that no removal explains**; a text that fails the check; only a `:previous`; a number in `unread` that still does not read | The case could not be read (§6.3) |

### 4.2 Recovery copies

- **One copy per action,** saved before anything is changed. It holds the whole text of everything the action replaces
  or removes, by key: `{"version":1,"texts":{"gas:case:v1:000123":"…"}}`. Restore writes `recovery:<ms>`; Remove writes
  `removed:<ms>`, one copy for one case or for all of them. Where nothing could be read there is no copy.
- **How many stay,** settled after each such action: every `removed` copy younger than 30 days; of the rest, the
  newest three. A Reset of a list keeps its copy under the list's own key (§2.1).

## 5. The move

### 5.1 Steps

Runs at the first launch without a marker, before any view publishes.

1. Read the marker, finish an unfinished erase (both are the launch check of §7.2), then list the keys. If the marker
   or the list cannot be read, §6.2. `done`: load the records. `erasing`, because the erase was refused again: the
   views are empty and the next write finishes it. `old` or none: go on. If none, but a record with `savedAt`, a
   `:previous` of any record or a recovery copy of §4.2 exists, or records and no old store, the marker was lost: never
   move twice. No move writes any of these, so they count also when no record can be read. Write it again with `moved` as the highest
   listed number and, because what it held is not known, `removed` with `all` (§6.4). `movedAt` and the hashes are gone,
   so the old stores then stay until Erase. Load the records.
2. Read each old store **once** and check it with today's validator (§6.1). No old store: a new phone, or one just
   erased; the marker is written just before the first case.
3. Pair the four lists into records in memory (§3.1): log entries in order, then pages (those marked logged first),
   Trash, receipts.
4. Remove what an earlier try left. Then **test for room:** write one value twice as long as all the records, and
   remove it. That is what the records and their previous copies will need. Refused: §5.3.
5. Write the records, 100 to a `multiSet`.
6. Read them back, compare the text, rebuild the four lists **through the same code every launch uses**, and compare
   them with the old ones: every value, every order, nothing named as unreadable.
7. Write the marker, last. It stays inside the manifest, so it is there whole or not at all.
8. Publish the views.
9. At a launch 30 days or more after `movedAt`, remove the old stores (§8).

**The S-252 repair** (page not marked logged) stays in the root layout: once at every launch, after the load has ended,
on the records and on the old stores. Inside the load it would wait for itself, because every write waits for the load
(§7.2). In S-348 it is one `change` (§10).

The read-back can come from the phone's memory cache, so it proves the pairing, not the disk. Step 9 comes after a
launch that has read the files.

### 5.2 Killed

| Killed after | On the phone | Next launch |
|---|---|---|
| 1, 2 or 3 | Old stores only | Starts again |
| 4 | Old stores, perhaps some records of the earlier try or the test value | Removes them, starts again |
| 5, within a group | Old stores, earlier groups, some files no key lists | Removes the groups, starts again. The same numbers are used, so the loose files are written over |
| 5, all groups; or 6 | Old stores and all records, no marker | The same: records without a marker are not trusted |
| 7 | Old stores, records, marker | Loads the records; the old stores are used only by the raw export |
| 7 refused, `old` not saved yet (§5.3) | Old stores, all records; the marker is missing, or `done` if another store's write saved it | Missing: starts again. `done`: loads the records. Both show the same cases, because no case write was accepted since |
| 7 refused, `old` saved, within the clean-up | Old stores, marker `old`, some records | Removes the rest, starts again |
| 9, within the removal | Files of old stores gone, their keys may still be listed | Removes the rest: a missing text counts as removed (§8). The marker says `done`, so no old store is loaded |

Until step 9 the old stores are byte for byte as they were.

### 5.3 A full phone

- A refusal in steps 4 to 7 ends the try for this launch, and Gas works on the old stores as today (§10 says how
  paired actions run there after S-348). Refused in steps 4 to 6: remove the records.
- Refused in step 7: the refused `done` is still in memory, and any store's next write would save it. So Gas **first
  writes the marker again as `old`. No record is removed until that is saved.** If it is refused, the records stay,
  and every case write first tries `old` and then the clean-up again; while `old` is refused, so is the case write
  (`NOT_SAVED`). A small value always writes the manifest; a repeated `multiRemove` does not (§1).
- The move is tried again at the next launch, not in the same session. Storage recovery says: "Gas could not move your
  cases to its new storage yet. They are safe where they are. Free some space, then open Gas again."

## 6. What cannot be read

### 6.1 An old store

- If one of the four fails its check, or is listed and gives an error or no text, or its own key is missing while its
  `:previous` is listed (§1: a failed read can drop the key), **nothing moves**.
- **The move hands each old `Store` its result as that store's load:** a text or an error. A listed key with no text is
  handed over as an error, because `Store` takes no text for an empty list it may write. No old key is loaded a second
  time in that launch: a second read gives null with no error, `Store` would take that for an empty log, and the next
  case would replace the file. An unreadable store blocks its writes, with today's notice and Recovery.
- After Restore previous or Reset the next launch moves them.
- Limit: an old store written only once has no `:previous`. If its file cannot be read and Gas is closed after another
  store's write, no trace is left and it reads as empty. That is so today.

### 6.2 The whole store

If the key list or the marker cannot be read, the marker has a state or version this build does not know, or more than
40 cases cannot be read (a build that refuses sound records looks like this): all four views carry `error`, every case
write is refused, nothing is moved, numbered or removed, and every case counts as sent, as today when a store cannot be
read. The next launch tries again.

**With more than 40,** any store's write would make the dropped keys final (§1). So the shared storage object (§7.2)
refuses every Gas write in that launch except **Erase and Remove, for one case or for all** (§7). Once 40 or fewer are
left, the store opens without a relaunch. The marker's 40 numbers go first to cases with no text, with or without a
read error, because the others stay listed. If more than 40 of those are left after Remove for one case, the ones
without a number are not named after Gas is closed; `removed` then covers all (§6.4).

### 6.3 One case

- It is left as it is, not written and not renumbered. All other cases work.
- **Its number goes into the marker's `unread`** right after the load. Every Gas write waits until the case load, with
  this marker write, has ended (§7.2), because the first manifest write makes the dropped key final and must carry the
  number too. If the marker write is refused, the load goes on.
- **How long it is named.** A text that reads but fails the check keeps its key: the case comes back by itself if a
  later build can read it. After a read error, or when the file is missing, the key is gone from the list for good, so
  the case is named until it is restored or removed, even if the file is sound again.
- When a `multiGet` group is rejected, the keys in its error list gave a read error. Gas reads the rest one by one.
- **Its label is known** only if its text parses as JSON or its previous copy reads. An empty previous copy (Remove was
  cut short) counts as one that does not read.
- **Two live log entries, or two Trash entries, with one label:** the higher number is named as unreadable, and its
  receipts still count. It does not count towards the 40. An import made while the first record could not be read can
  cause this. A repeated page id or page label is shown as today, never hidden.

| Notice | Words |
|---|---|
| Unreadable, label known | "1 case could not be read: G-XXXXX. Your other cases are fine." |
| Unreadable, label not known | "1 case could not be read. Your other cases are fine. Until you restore or remove it, Gas asks you to check your ACGME list before you file a case you log now." |
| Listed, nothing left (§4.1) | "2 cases were not saved completely, and nothing is left of them. If you were adding cases from a file, add it again: Gas adds only the ones that are missing." |

### 6.4 Filing while a case is hidden, or after it was removed (D-13)

A hidden log entry can come back without its receipt: from a second page with its label, Gas's CSV, an older backup or
the Trash; and under a new label from the older log or the resident's own case list. Filed again, it would be on ACGME
twice. A log entry and its receipt are hidden together (§3.1), and `maybeSent` is true for the known labels of a hidden
case.

**One check, in the store's own write, so no path can miss it.** When a write adds a log entry, or gives one a new
label, and that label has no receipt, the entry gets the receipt `held` (from "restore") in the same record write, if:

1. an unreadable case has no known label: every such entry;
2. the label is a known label of an unreadable case: that entry;
3. any case is unreadable, and the entry came from outside: it has a `legacyId` (the older log) or a `reconcile` note
   that begins "Imported from" (a case list or a Gas CSV, `content/acgme/caseImport.ts`);
4. the marker has `removed`, and the entry is dated on or before `removed.day`: every such entry if `removed.all`, else
   those from outside.

**After a removal the hold ends by itself.** Remove sets `removed`, in the same `multiSet` as its recovery copy, with
`all` if a case without a known label is removed or left without a number (§6.2). A removed case cannot have been sent
with a date after the day of its removal (S-163). `removed.day` is the later of tomorrow, which covers a change of time
zone, and the latest date of any case Gas can read; a case with a mistyped far-off year therefore lengthens the hold
until that date, which costs list checks and never a double filing. Cases dated the day after a removal are held too. A second removal
moves the day forward, never back, and never takes `all` away. A removed case with known labels leaves its receipts in
its record: the sent or byWord one its text or previous copy shows, else `held`.

**Limit:** a sent case dated after `removed.day` is not held when it is added again. That needs a clock set back by
weeks at the removal, or a later date given to the case or its copy after it was sent.

The sample is never held. A JSON backup is held by S-238 before its rows arrive.

The resident sees S-238's words: the case is under "Check your ACGME list first", never under Ready to file, and
leaves it by a list read or "Not on ACGME". A screen that says what happened after a log reads the receipt **after**
the write (§18, step 8).

## 7. Recovery, backups and an older build

| Action | Today | After S-347 |
|---|---|---|
| Restore previous | One whole store, one change back | Only for a case that cannot be read, below (§17 item 2) |
| Remove an unreadable case, or all | Not possible alone | New, below |
| Reset case log, cases, deleted cases | Empties one store, keeps a recovery copy | The same words and result (§2.1). An unreadable record is not touched |
| Reset ACGME filing status | Every case without a receipt reads ready | As S-238 builds it: every case held, none ready. Cut short, no case becomes ready |
| Erase | Empties each store, then removes the keys | §7.1 |
| Raw export | Every `gas:` key; one failed read stops it | Every key, with old stores while they last. **Cases come from memory, and unreadable ones from the texts kept at launch** (below). The previous copies of cases that read well are not in the file. The other keys are read in groups; a failed one is written as "could not be read" and the rest still export |
| Case log backup, plans and checklists backup (JSON) | `gas-acgme-cases`, `gas-workspace` | The same files, from the views, with S-238's receipts. They go by label or page id, never by record number, so files from before and after the move restore into either. Each says how many cases could not be read |

**After the load, no code reads a case key from storage** (a record or its previous copy). A failed read takes the key
out of the phone's list, the next write of any store makes that final (§1), and nothing would name the case. So:

- `:previous`, `raw()` and the raw export are made from the records in memory;
- Restore, Remove and the raw export use the texts kept at launch: the record's, and its previous copy's even
  if that is damaged. A text that could not be read then is not tried again;
- the shared storage object gives no case key (§7.2).

**One exception:** the load read no records, because the marker or the key list could not be read or the marker has an
unknown state (§6.2). Then the raw export reads them. It sets the lock to `many` first, and back to `open` only if no
read failed, so no dropped key is saved.

The other stores, and the four old lists while Gas works on them, are read as today, with today's risk.

**Restore,** in this order: a recovery copy of any text; then the previous copy replaces the record, and in that write
every label without a submitted, filed, changed or byWord receipt becomes `held` (from "restore"), because the lost
write may have been the Submit receipt; then its number leaves `unread`. It is refused with more than 40 unreadable,
and when its log entry's label is in the log again or its Trash entry's in Trash. A page with that label does not
count, because two pages may share one (§3.1). There is no Restore from the old stores: the raw export holds that copy
while they last.

**Remove,** in this order:

1. `multiSet`: the marker with `removed`, then the recovery copy. One manifest write on iOS.
2. Write each record over, 100 to a `multiSet`: with its receipts if it has a known label (§6.4), else empty, with an
   empty `:previous` before it (§4.1). iOS reports a refused write but not a refused delete, so this is what lets Gas
   say the case is gone. It also puts a key back that a failed read had dropped.
3. `multiRemove` the previous copies and the empty records.
4. Write the marker without the numbers, then settle the recovery copies (§4.2).

Refused at any step: `NOT_SAVED`, the case stays named, and Remove can be tapped again. It copies the texts read at
launch, so a second try copies the same. Killed: each case is still named, or replaced by its receipts, or covered by
`removed`; its text is still in the record or in the copy.

**Words** (G-XXXXX, or "the case that could not be read"):

| Button | Confirmation |
|---|---|
| Restore G-XXXXX | "Restore G-XXXXX as it was before its last change? If it is not marked as sent to ACGME, Gas asks you to check your ACGME list before you file it." |
| Remove G-XXXXX | "Remove G-XXXXX from Gas? It could not be read. What is left of it stays in the raw export for at least 30 days." |
| Remove, no text and no previous copy | "Remove the case that could not be read? Nothing of it can be read, so Gas keeps no copy. This cannot be undone." |
| Remove all 45 | "Remove the 45 cases that could not be read? What is left of 40 of them stays in the raw export for at least 30 days. Nothing of the other 5 can be read." |

If the action sets `removed.all`, the confirmation ends with its day: "Gas will also ask you to check your ACGME list
before you file a case you add from now on that is dated 23 December 2026 or earlier." "Removed." is shown only after
step 4.

**An older build** installed after the move reads the old stores as they were that day, and nothing after 30 days. What
is saved there does not come back to the newer build. Two ways to file a case twice (D-13), and no test guards either:

- it shows a case filed since the move as Ready to file;
- a case filed **from the older build** has its receipt only in the old store, so back in the newer build it is Ready
  to file, and Gas says nothing before day 30 (§8).

No way back is built (approved default). The build notes say: "Do not go back to an older build. If you did, do not
file from it. If you did file from it, check your ACGME list before you file those cases here."

### 7.1 Erase

1. Read the names of the calendar links from the schedule store. Then set the lock to `running` (§7.2) and save the
   marker as `erasing`.
2. `forget()` every store: each waits (§2.1), so a write already under way has ended, saved or refused, before its
   memory is emptied. Nothing is written, because on a full phone today's emptying writes could stop the erase.
3. Remove the calendar links from the Keychain, then every Gas key but the marker, then cancel the reminders (today's
   order).
4. Remove the marker, last: `erasePhoneData` removes all its keys in one call, so it is given a key list without it.
   If the phone now lists no key at all, call `clear()` for files no key lists. If one is left (the sign-in session, on
   a phone without the Keychain store), such files stay.

**Cut short or refused:** the lock becomes `erasing`, and the next write does steps 1, 3 and 4 again. So does the next
launch, before any store is given a text (§7.2). If that try is refused too, the lock stays `erasing`, every store is
empty and the next write tries again. Each try saves the marker first (§1: a repeated `multiRemove` can write nothing
and report success). A reminder or link that cannot be removed in such a try does not block it.

If the marker cannot be saved, the erase goes on; it stays in memory, so the removal's manifest write carries it.
Closed while files are being removed, that erase is not finished by the next launch: Gas has not said it was done, what
is left shows, and moved cases whose files are gone are named as unreadable.

### 7.2 The shared storage object

Every store, the note slot of S-346 (`services/captureNote.ts`), the raw export, Erase and the scene loader use one
object, `gasStorage`, in place of AsyncStorage. So does the function that brings over the first version's log
(`services/data.ts:61`). Only the sign-in session does not. The record store, the move and the erase use the storage
under it. A read or write of a case key through `gasStorage` is refused with an error.

**The launch check.** The first call of a launch reads the marker and, if it says `erasing`, tries to finish the erase.
**Every call, read or write, waits until that has ended;** else a store takes the list from before the erase into
memory, and its next edit writes it back. A read does not wait for the rest of the case load. If the marker cannot be
read, the call that asked gives an error, as today when the key list cannot be opened, and the next call tries the
marker again; no store is read before the marker has been.

After the check, the lock decides:

| Lock | A read | A write |
|---|---|---|
| `open` | Reads | Waits for the case load, then writes |
| `running`: an erase is under way | Gives nothing | Refused with `NOT_SAVED` |
| `erasing`: an erase was cut short | Gives nothing | Finishes the erase first, else refused with `NOT_SAVED` |
| `many`: more than 40 unreadable (§6.2), or an export with a failed read (§7) | Reads | Refused with `NOT_SAVED` |

The lock is looked at in the same turn as the storage call. So nothing saved after a refused erase is erased later, and
nothing from before an erase that saved its marker is saved after it.

**What it costs the first frame.** The splash waits for preferences (`app/_layout.tsx`), and their read now waits for
the marker. In the model that is one or two short calls and no opened file, with 1,000 cases. `app/_layout.tsx` starts
the check when it is loaded, before anything is drawn. Its time on a phone is part of what §12 compares. After an
unfinished erase the splash also waits for the erase, at most 3 seconds (`services/splash.ts`).

## 8. How long the old stores stay

At a launch, Gas removes the four old keys, their `:previous` and their recovery copies made before the move when all
hold:

1. 30 days have passed since `movedAt`;
2. at this launch every record was read and none had nothing left (§4.1), and `unread` is empty;
3. no old store has a text that differs from the length and hash in the marker, or gives a read error. **A missing
   text with no error counts as already removed** (§5.2). If a text differs, an older build changed it: all stay, and
   Storage recovery says that they hold cases saved in an older version, and to export the raw data.

Erase removes them at once. Until then only the raw export uses them, and a launch before that day does not open them.
A case deleted just before the move stays in the old Trash up to 30 days after it, so up to 60 days after its deletion,
on the phone and in the raw export only. **Under condition 2 or 3 there is no upper limit:** until the unreadable case
is restored or removed, or, for an older build's changes, until Erase.

## 9. When the page and the log entry differ

| Case | S-347 and S-348 | S-356 (one set of details) |
|---|---|---|
| Both have a value | Both kept, nothing changed | **The log entry wins:** it is what is counted and filed, and every paired write saves it first |
| The page's other value | Stays on the page | One line in the case history names each field and the page's value |
| ASA class or age band never answered | The question stays open | Still open: a placeholder is not an answer, from either side (`pageAsRow`, S-376, S-456) |
| Emergency | As stored | Goes with the ASA class |
| Page with no log entry | The page | The page |
| Submitted, filed, changed, held or byWord | Log entry unchanged | Log entry unchanged, so a filed case never turns to changed |
| Deleted copy and page | Today's rule (`withPageEdits`, `RESTORE_CHANGED`) | The same for older Trash entries |

**As built (S-356, 23 Dec 2026).** `content/oneSet.ts`, called by `change` on both back ends, so no screen can write one side
only. What a change sets on the page goes on the log entry unless the case was sent; otherwise the log entry counts, also where it
is empty, because the resident may have taken that value off. The launch step (`joinAll`) changes no log entry, so no count moves
and nothing taken off comes back. While the filing record cannot be read nothing is joined. A log file and a plans file restored in
either order meet by the same rule (`meet`); the page's ASA class, age band and year still count when the page was there first
(S-239, S-456), and the history names the value that lost. The year goes with its date: where the two dates differ, the log
entry's date and year both count. A row that comes back from Trash keeps the class and age band it was given (S-540). A log
backup marks the page of a sent entry logged in the same change (S-541), and a page from a plans backup whose entry is nowhere
here comes in as not logged, unless it was sent (S-536). A pasted plan fills no log detail of a case that is or may be on ACGME
(S-534). Killed on the simulator with 81, 95 and 116 of 120 differing cases written (23 Dec 2026):
no record half changed, no log entry or receipt changed, and the next launch did the rest. The storage shape is unchanged: an older build can read it.

**S-552, S-553 (23 Dec 2026).** Restore in Recovery, a previous copy put back and Reset end with the same matching step, in the same
job, so the next launch has nothing left to do; if the phone refuses it, the recovery stands and the launch does it. An edit on the
page takes to the log entry only an ASA class or age band that the edit itself gave, never the page's own unanswered placeholder.

## 10. Queues and locking

**S-347.** Each view keeps its own queue, taken in today's order: board, pages, log, Trash; filing alone. Below them
the record store has one writer queue. A view hands it the list it started from and the list it wants, and waits; the
writer never waits on a view. It is always the last lock taken, so there is no circle and no deadlock. The writer
applies the difference to the record as it is in memory at that moment, so two views writing one case never undo each
other. A paired action is still two or three writes, in today's order.

**S-348.** One queue for all cases, on the records and on the old stores, and one call, `change(fn)` (signature in
§18).

- It waits for the load, then runs `fn` once on the four lists. `fn` is synchronous: it cannot wait on a store, so it
  cannot lock. If it throws, nothing changes and the promise rejects with that error.
- One record is written once, with all its parts. All four views are replaced before any listener runs, so no screen
  draws half a change.
- Every paired helper moves in the same unit, and a view's `update` goes through the same queue.
- The board stays its own store and is always the outer lock. The record is written first, then the board line. Killed
  between: the case is in Plan or the log, and the line is still on the board; the label check stops a second copy, as
  today.

**On the old stores** (marker missing or `old`: a full phone, an unreadable old store, the web preview; for any length
of time) `change` has a second back end, not a second set of helpers. It writes only the lists that changed, through
the four old `Store`s: a receipt before the case it holds back, then Trash, log, pages; with `trashLast` (Restore)
log, pages, Trash. That is today's order. A refusal puts back the lists already written, as `changeBoth` does. A close
between two writes leaves what it leaves today (inventory §3), and the S-252 repair runs at every launch.
After a refusal, iOS may still save the refused text with its next manifest. So the next change first writes the lists in
doubt again, as they are on screen, and then the marker `old`; if that is refused too, the whole change is refused and
says so. A list that has its own file is never shrunk back into the manifest. Two limits, both older than S-348: Log case
for a case deleted earlier can leave it only on its page, not logged, after a close or two refusals; a refused Reset or
Restore previous can still appear at the next launch (the case is then held, never ready). S-348's kill
tests run in this mode too, against today's results.

**Order rule** when one action touches several records: a receipt before the case it holds back; the record that gains
a part before the one that loses it; each case whole. No batch marker is needed, because each batch can be run again:

| Batch | Cut short | Run again |
|---|---|---|
| Wrap up, Log all | Some cases logged, the rest still open | They are still listed |
| Restore a backup, import | Some cases added | The same file adds the rest |
| Fix my year | Some years fixed | The notice still shows the rest |
| Reset of one list | Some records emptied; the recovery copy, written first, holds the whole list | Reset again |
| Remove unreadable cases | §7 | Remove again |
| Trash purge, expired entries first | Some removed | The rest go. `purgeTrash` lowers `place` on kept entries only while the expired ones are there, so a case restored later can land too late in the list, by as many places as cases were purged. `mostRecent` settles same-day ties by place. No case is lost |

**One case in two records** (two pages with one label, or a label come back after a new one):

| Action | Closed between the two writes |
|---|---|
| Log | In the log, its page not marked logged. Logging again marks it and adds no second row |
| Delete | In Trash and in the log, identical. Delete or Restore finishes |
| Restore | The same |
| Log entry meets its receipt | Two copies of the receipt, the more advanced one counts (§3.1) |

If a write in a batch is refused, the view publishes what was saved and `change` rejects with the count: "12 of 40
cases saved." It counts records, so one case held in two of them reads "1 of 2".

## 11. The same object

- Records are parsed once, at load. A view's rows **are** the objects in the records, never copies.
- A write replaces only the changed part. Every other row, receipt and page keeps its identity.
- After a write the store keeps the object the caller passed in, not a parsed copy.
- A list keeps its array when nothing in it changed.

Submit depends on it: `recordTap` and `settleTap` act only if the stored receipt is the very object they saved
(`services/filingAttempt.ts:27, 29, 82`). So do Delete and Restore (`services/logTrash.ts:75, 216`), the roll-back in
`services/workspaceLog.ts:42-60` and the hash cache in `content/acgme/currentFilings.ts:9`.

## 12. Load time, bytes and space

**How:** `getAllKeys`, then `multiGet` in groups of 250, parse, check, sort by `at`. Never one `getItem` per case.
Previous copies are read only for a case that cannot be read. The four views share one load.

**Budget:** first content with 1,000 cases no slower than before S-347, on the simulator. "Slower" means: the median
of 7 launches is above the old median by more than the spread (slowest less fastest) of the 7 old launches, same build
type and same cases. An ordinary launch with the marker `done` counts; the launch that moves is recorded apart, with
no limit. **It can fail:** the Mac numbers predict 19 ms more for 1,000 log rows and 21 ms more with pages. Then stop
before S-348 and report the numbers. The way out is SQLite (§15), or the owner's word on a limit in ms.

**The number to compare with does not exist yet.** Session 5's 746 ms (Log, 1,000 cases) comes from
`scripts/perf-check.js`, which fills only the v1.0.0 store (`gas:cases:v1`, line 87). S-347 does not touch that store,
so the number would pass whatever is built. S-347 measures the old code first, then the new:

- simulator: 1,000 log rows and receipts with 300 pages, and with 1,000 pages;
- web: 1,000 log rows and receipts without pages, and 200 cases with page, row and receipt, filled without previous
  copies. More does not fit beside the test for room, and Gas would then time the old code.
- The script fails unless the marker reads `done` before it records an "after" time.

**Result (S-349, 23 Dec 2026, iPhone simulator, production bundle, old and new in turns, 7 launches each).** Opening Gas to
the Log tab painted, median, 1,000 log rows with receipts and 300 pages: 1,419 ms before, 1,188 ms after (spread of the old
181). With 1,000 pages: 1,595 before, 1,300 after (spread 264), measured on S-347 before its last fixes; the repeat on the
final code ran beside other work and is no evidence (2,190 and 2,007, spread 1,198). In the web export at 4x throttle the
new code is 21 to 106 ms slower with 1,000 log rows (review, a busy Mac). One tick, Node, storage in memory: 300 cases 2.2
to 0.7 ms, 1,000 cases 5.9 to 1.9 ms. A real phone is not measured.

**Bytes per tick,** counted as the text passed to `setItem`: at most 15 kB for a logged page of 24 items, at any number
of cases (calculated: 12.9 kB with its receipt, 14.7 kB with a deleted copy too). A longer plan can pass it. Not in the
count: the first edit of each case adds a key, so iOS rewrites its manifest once (up to 60 kB at 1,000 cases).

**Space:** 1,000 cases with page and row need up to 26.3 million characters by day 30, then 13.3 (today 13.1). A web
preview that is too full stays on the old stores (§5.3). Android has 6 MB by default: set `AsyncStorage_db_size_in_MB`
to at least 40 before an Android build.

## 13. Rules and the tests that guard them

File names are in `expo/tests/`. Today's tests use plain stores or none. S-347 runs the starred ones, which use
stores, over the views as well, in `case-records.test.ts`. No test guards the older build (§7).

| Rule | Guarded by |
|---|---|
| D-13: only a read of the resident's ACGME list sets `filed`: from submitted, from held (S-238), or for a case taken over from that list (`importRow`, called by no screen today); never from byWord | `filing-status`: "filed is reached only by a list read that finds a submitted case"; "the full table of transitions". `filing-held-s238`: "S-238: every state and event; a held case leaves only by a list read or its own Not on ACGME" |
| D-13: the receipt is saved before Submit is pressed; a refused save sends nothing | `filing-attempt`*: "D-31f: neither a refused write nor leaving before dispatch can send" |
| D-13: one tap, one submission, also after a restart | `filing-attempt`*: "D-31f: one durable tap across two callers, restart, missing reply and later edit"; `e2e/filing-safety`: "D-31g: lose the Submit reply, restart, confirm from the list without another submission"; `e2e/filing-restart`: "S-254: submitted, killed, reopened, signed in again: the list read files it and ACGME has one submission" |
| D-13: only the same attempt can be reopened (§11) | `filing-attempt`*: "D-31f: a confirmed refusal can reopen only its own attempt" |
| D-13: a sent case keeps its logged state and receipt when deleted or restored | `log-integrity-s4x2`*: "S-175 (D-13, ADR-001): a sent or filed case keeps its logged state and its filing record"; "S-208 to S-210 (D-13, ADR-001): a filed or sent case's filing record and page are untouched in every path" |
| D-13: a sent row takes nothing from a page that was not marked logged | `log-truth-s376`*: "S-456: a submitted row never changes from a page that was not marked logged"; "S-456: a filed row takes only the field that was edited on its page, and none when nothing was" |
| ADR-001: an edited filed case reads changed and never returns to Ready to file or Submit all | `batch`: "U3.3 (ADR-001): changing a filed case from the log sheet marks it changed; it leaves Ready to file and Submit all"; `current-filings`: "D-31c: form edits change the display after restart without changing the receipt or inviting resubmission"; `log-trash-links`*: "S-227 (ADR-001): a filed case edited after its delete is restored as changed since filing, never ready" |
| D-13: while receipts cannot be read, every case counts as sent | **`maybeSent` itself is not guarded today:** the tests pass a constant, and others only match its name in source text. To be written in `case-records`: true while the filing view loads, while the old filing store or the whole record store cannot be read, and for a known label of an unreadable case. What follows from it: `log-trash-links`*: "S-227: deleted while the filing record is not known, the restored row still matches its page"; `log-truth-s376`*: "S-456: while the filing record cannot be read, a deleted page still leaves its row owing what nobody gave" |
| S-238: a restored or reset case is held, never ready | `filing-held-s238`*: "S-238 close test: file 3, back up, restore on an empty phone: 3 filed, 0 ready, in both formats and either order"; "S-238: Reset ACGME filing status, and Restore previous, leave 0 ready"; "S-238: a stop between the receipts and the cases never leaves a ready case, and a retry finishes" |
| D-13: an entry that may be a hidden or removed case is held (§6.4) | To be written in `case-records`: the D-13 list below |
| S-351, D-119: byWord never becomes submitted or filed, and counts only when complete | To be written in S-351: `filing-by-word` |
| S-163: a case dated after today is not offered for filing | `not-yet-fileable-s163`: "S-163: Weekly review's Ready to file counts the cases Submit all offers; a case dated tomorrow counts as Can be filed later" |
| D-88: only a fileable case counts; copies from the older log keep counting | Through the move: the count before and after, to be written in `case-records-migrate`. The rule: `progress-fileable`: "D-88: a finished case counts; one without a site or an attending does not"; "D-88: finishing the case brings it into the count"; "D-88: a copy carried over from the older log keeps counting until it is confirmed" |
| S-083: the sample never counts, files, or is backed up | `sample-case`: "U3.7 Progress: the sample never counts, and is not in the 'doesn't count yet' line (D-88 unchanged)"; "U3.7 Ready to file: never the sample"; "U3.7 Submit all: the sample is never queued"; "U3.7 export: CSV, JSON backup and the printable summary leave the sample out"; "U3.7 backup: the workspace backup leaves the sample's case record out" |
| S-083: the first real case removes the sample everywhere | `sample-case`*: "U3.7 removal: the first real log takes the sample out of both stores; Dismiss sample does too"; "U3.7 review fix, removal: the first real log also removes a sample that was built and never logged" |
| D-14: Trash keeps 30 days; Restore never makes a second copy | `trash`: "trash keeps items for 30 days, then purges them"; "unknown IDs change nothing; restoring never duplicates a case"; `trash`*: "D-14a: conflicting copies survive either action and stale Undo never touches a later deletion" |
| D-07: only de-identified text is kept | `case-workspace`: "W-03: a case name, a board line or an attending starts a case with its checklists; identifiers are dropped"; "W-05: personal items are de-identified, kept under My items and removable"; `deid-golden`: "E-03b held-out set (labelled before the rules): every identifier caught, no clinical word flagged" |
| Erase leaves no Gas key | `account-delete`: "C-08: erasing the phone empties every store and removes only Gas keys (with their copies) and calendar links"; over real records: to be written in `case-records` |
| A backup never overwrites a case on the phone | `workspace-backup`: "a plans-and-checklists backup round-trips and merges without overwriting" |

**New tests, `case-records-migrate.test.ts`:** kill and refuse at every storage step, twice in a row, with two
relaunches after the move; no room; two pages with one label, or with one id; one label live and deleted, identical and
different; receipts with no case; every filing state; an unreadable old store, then a new case and a relaunch; a
missing key with a `:previous`; the sample; Progress, Ready to file and the badge before and after; the removal on day
30 killed at each step, and after an older build's change. **The refused marker:** `done` refused, another store's
write, `old` refused 0, 1 and 2 times, a kill at every step of the clean-up, then a new case: every case there, none
named.

**New tests, `case-records.test.ts`:**

- Writes: no stored text of 1,024 or fewer; the same objects after a write; order after append, prepend and Restore; a
  removal and a purge killed at each step; manifest writes of a batch of 1,000; a group of 100 refused at the 1st,
  61st and 100th, killed at every step of the take-back, then the same rows added again; a log write and a filing
  change at the same time; a log entry beside its receipt with two pages of one label and after a new label, with each
  record hidden in turn.
- Unreadable: one record, another store's write during the load, a relaunch and a new case; one failed read, then
  three clean launches; the key list unreadable once; 41 unreadable: another store's write is refused, Remove one
  opens the store; 45 unreadable, Remove all, killed at each step: each text is in the record or the copy, and no
  sound case changes; five removals, all five copies there, three after 30 days; Restore previous killed at each step.
- A moved record whose file is gone with no read error, changed since or not: named, held when added again, old stores
  still there on day 30. A removal cut short twice, and a take-back cut short after the last moved case was deleted:
  nothing named. Remove cut short after its empty `:previous`: no Restore offered. A refused `unread` write: the load
  ends. A purge leaves no deleted case in `:previous`; a Restore from Trash keeps its `:previous`.
- No read after the load (§7): random saves, removals, restores and raw exports, 0 reads of a case key counted at the
  storage. The raw export while each key in turn cannot be read, on a filed case that has not changed since the move
  and on one that has; then a new case, or another store's write, and a relaunch: every case there and in the file,
  none named, none ready. The raw export with a marker of an unknown state and one failed read: every write refused,
  every case there for a build that knows the marker. A damaged previous copy is in the export and in the copy Remove
  saves.
- D-13: submitted, record damaged, Restore previous: 0 ready. A hidden sent case with no known label, with a known
  label, and after Remove: a second page with its label, a CSV row, an older-log row, a Trash restore and a new label
  are each held, in one record write.
- **Imported rows (§6.4, rules 3 and 4):** a sent case with a known label is unreadable, then removed. Its row from the
  resident's own case list, and from a Gas CSV without a Gas ID, both through `readCaseList`, gets `held` and is not in
  `readyToFile` after To finish.
- The day (§6.4): 0 sent cases ready with the clock right and moved by time zones; the day after a removal is held, the
  day after that is not; a second and third removal, one with a known label, one with the clock back.
- The S-252 repair on the old stores: the load ends, the page is marked, and another store's write is saved.
- Erase: killed at each step; refused, then a new case, a new checklist and a typed note; a write, or a store's first
  read, under way when Erase starts. **Erase killed at each step, relaunch with all stores loading at mount (before,
  just after and well after the case load starts), then one edit in each store and in the note slot:** nothing from
  before the erase reaches a listener or the phone, and each edit is saved. The same with that launch killed or
  refused at each step, and with the key list unreadable at its first calls. Preferences load without waiting for the
  records.
- The demo scene on a phone that has moved.

## 14. Who reads and writes the stores

Searched at 2112ead9 with S-238's patch applied (it lands first): 53 files name a store, 51 in code, 2 in comments
(`content/acgme/trash.ts`, `content/caseWorkspace.ts`). Six services use one through a parameter. P = pages, L = log,
T = Trash, F = filing. Small letters: read only. Lines are in the inventory, §2.

| Group | Files |
|---|---|
| **Paired writes, moved to one write in S-348** (18) | `app/(tabs)/plan/index` PLT f · `app/(tabs)/today/about` PLF t · `app/_layout` P l · `app/board` PL and board · `features/CaseImport` PL tf · `features/CaseList` PLT f · `features/LogFlow` PLT · `features/LogNotices` PL f · `features/case/AskChoice` PL f · `features/case/BoardAsks` PL f · `features/case/CaseHistory` PLT f · `features/case/FinishCase` PLT (f through `useCurrentFilings`) · `features/log/LogTodayButton` PL f · `features/log/WrapUp` PL f · `features/log/quickLogState` PL tf · `features/review/FinishChips` PL · `services/data` PL (sample) f, and defines all four · `app/file/[id]` F pl |
| **Write one part; one record already in S-347** (12) | `app/(tabs)/log/new-case` L · `app/(tabs)/today/index` L pf · `app/case-plan` P l · `app/paste-plan` P l · `features/SiriInbox` L · `features/capture/CaptureSheet` P l · `features/case/AddToCase` P · `features/case/CasePage` P l · `features/case/DoseToNotes` P l · `features/case/saveCase` P · `features/log/OlderLog` L · `services/caseBuild` P |
| **Recovery** (1) | `features/Recovery` F plt by name, and all stores through `allStores` |
| **Read only; no change** (20) | Listed in the evidence file |
| **Through a parameter** (6) | `services/workspaceLog` PLT · `services/logTrash` PLT · `services/boardTransfer` PL and board · `services/filingAttempt` F · `services/filingRestore` F plt · `services/buildQueue` P |
| **Through `allStores` or a raw key** (change in S-347) | `features/StoreHealth` · `features/dev/SeedLoader` · `app/account` · `services/account` · `content/devScenes` |

`app/case/[id]`, `app/(tabs)/or/index` and `app/weekly-review` also read the log and receipts, and `features/LogFlow`
receipts, through `useCurrentFilings`. Three more files reach a store only through another file:
`features/case/CaseNotes` (`saveCase`), `features/case/SampleRow` (`removeSamples`), `features/PendingBuilds`
(`retryPendingBuilds`).

## 15. Rejected

| Alternative | Why not |
|---|---|
| Keep four stores, write `:previous` once a minute (S-321's fallback) | Fewer bytes; page and log can still part |
| SQLite | Real transactions across cases, but a new native dependency and a second storage engine; not compared by a prototype |
| The label or the page id as the key | Labels change and can repeat; a log-only case has no page id |
| An index key with the order | One more write for every new case, and one key that can lose all of them |
| `multiSet` as a commit across cases, or a batch journal | `multiSet` is not atomic on iOS or the web; every batch can already be run again (§10) |
| Write new cases to the old stores too, for an older build | Two truths, and the cost S-347 removes |

The others are in the evidence file.

## 16. Other rows and documents

**S-459, the ways a page and its log row can still disagree:** (2), closed between the row's write and the page's, is
closed by S-348; a pair already apart stays so until S-356. (6), filing record unreadable, now affects one case, whose
page cannot be read either. Two need a line of code in S-348: (1) the restore of a log backup skips a label that is in
Trash and says so, as the CSV import does (`caseImport.ts:523`); (4) a Trash entry keeps its own label when it takes
the page's edits (`withPageEdits`). (3) and (5) are about values and wording, not storage.

**For the lead to change:**

- `ops/THREAT-MODEL.md` T18: the store is one key per case (`gas:case:v1:`) with a previous copy. New exposure: old
  stores stay 30 days and can hold a deleted case for up to 60, or without limit in the two cases of §8; the text of a
  removed unreadable case stays at least 30 days; a deleted page, or a purged copy whose label is in the log again, can
  stay in `:previous` without limit (§4.1). Erase removes them at once. T20: a restore writes whole cases; a file cut
  short can be restored again; receipts travel with the case (S-238).
- `ops/design/CASE-WORKSPACE.md`: where a case is stored. C-09: its key list is `gas:case:v1:*`; pad after encrypting.
- S-321 closes with S-347. S-256 stays as it is for the other stores; for cases the limits are in §4.2. S-252 is done.
- S-238: once a phone has moved, its merge for Restore previous filing status is not reached (§2.1); it stays for the
  old stores.
- S-345: `scripts/case-storage.js` reads the records only when the marker's `state` is `done`; `old` means the old
  keys.
- S-097 (backup as a file) starts after S-347: it exports from the views, with S-238's receipts, and its close test
  (1,000 cases out and in twice, identical hashes) runs on the records.
- S-346: its note slot is built on `gasStorage`, or moved to it in S-347 if it lands first.

## 17. Open points

Items 1 to 5 stay as written if nothing is decided.

1. **Going back a build can cause a double filing, in both directions (§7).** The approved default is a line in the
   build notes. Should the tester message also say it before the update?
2. **Restore previous no longer undoes a change to a healthy case** (approved default). A page deleted by mistake and
   never logged is gone after the Undo window, from the raw export too (§7).
3. **A deleted case can stay up to 60 days in the old Trash,** and without limit in two cases (§8).
4. **The load budget can fail (§12).** S-347 then stops before S-348 and reports the numbers.
5. **Sent cases the hold can miss,** all rare: the limit of §6.4; a hidden case with a known label that is typed in
   again by hand; a case above `moved` that has a receipt but no `:previous` (after a purge, restored receipts alone, or
   receipts left by Remove) and whose file is lost with no read error; a case whose record and `:previous` are both lost
   that way, which looks like a removal (§4.1); the marker lost, no `:previous` or recovery copy listed, and every record
   saved since the move unreadable, so that the old stores are moved again; a stale lesser copy of a receipt, left by a
   close between two writes, when the record with the better copy later becomes unreadable (2 of 144 pairs of kill points,
   with four faults needed in a row).
6. **Not measured:** load and write time on a phone or simulator; a real kill inside a `multiSet`; a real full disk;
   power loss (the storage source has no `fsync`); what the launch check costs the first frame. S-347 and S-349
   measure the first two and the last on the simulator.

## 18. Build order for S-347 and S-348

Paths are in `expo/` unless they start with `scripts/`. S-238, S-345 and S-346 are in the branch first. Each step ends
with `npm run check` green. The rules are run in `ops/adr/ADR-007-model.ts`; its scenarios are
the first draft of the tests.

### S-347

**Step 1. The number before.** `scripts/perf-check.js`: seeds of §12 (log rows, receipts, pages) and the marker check.
Record 7 launches of the old code on the web and on the simulator before anything else changes.

**Step 2. `services/store.ts`, `services/recoveryCopies.ts` (new).** `KeyValue` stays as it is.

```ts
export interface StoreView<T> {
  readonly key: string; recoveries: number;
  snapshot(): Snapshot<T>; subscribe(listener: () => void): () => void; load(): Promise<void>;
  update(change: (current: T) => T): Promise<void>;
  updateAfter(change: (current: T) => T | Promise<T>): Promise<void>; // S-348 removes this line
  raw(): Promise<string | null>; previousRaw(): Promise<string | null>; reads(text: string): boolean;
  recoverWith(next: T): Promise<void>; startFresh(): Promise<void>; recoverPrevious(): Promise<void>;
  forget(): Promise<void>;
}
/** What a read gave: a text, nothing, or an error. The move never hands on `text: null` for a listed key (§6.1). */
export type Read = { text: string | null } | { error: string };
// On Store: `implements StoreView<T>`, and
forget(): Promise<void>;           // §2.1; then valid, loaded, data = initial, recoveries + 1, no error
loadFrom(read: Read): Promise<void>; // becomes this store's one load; getItem is not called

// recoveryCopies.ts: keepCopy, copyTimes, removeOldCopies, content and reads, moved out of Store unchanged
export class RecoveryCopies<T> {
  constructor(kv: KeyValue, key: string, initial: T, validate: (v: unknown) => v is T, launchFields: readonly string[]);
  keep(old: string): Promise<number[]>;
  removeOld(copies: number[], old: string | null, saved: () => Promise<boolean>): Promise<void>;
}
```

`reads` is on the interface because S-238's `previousOf` calls it; `Store` has it already. `saved` is "the new value
reads back": for `Store` the key, for a view the writer's own result. `recovery-copies-s256` passes unedited after this
step. Change `Store<…>` to `StoreView<…>` in the parameters of `useStore`, `useStoreSelect`, `removeSamples`,
`watchSamples` and the six services of §14; the board's type stays `Store`.

**Step 3. `services/gasStorage.ts` (new),** the object of §7.2.

```ts
export interface RawStorage extends KeyValue {
  removeItem(key: string): Promise<void>; getAllKeys(): Promise<readonly string[]>;
  multiGet(keys: readonly string[], done?: (errors?: readonly (Error | null)[] | null) => void): Promise<readonly (readonly [string, string | null])[]>;
  multiSet(pairs: [string, string][]): Promise<void>; multiRemove(keys: string[]): Promise<void>; clear(): Promise<void>;
}
export class GasStorage implements RawStorage {
  constructor(readonly inner: RawStorage);
  lock: "open" | "running" | "erasing" | "many";
    /**
   * The launch check (§7.2), on `inner`. Every method and caseLoad wait for it before they look at the lock. Calls share
   * one run. It resolves when the erase was refused, and rejects when the marker cannot be read; the next call tries again.
   */
  ready(): Promise<void>;
    /** Set once by data.ts. Every write waits for it; it uses `inner`, so it never waits for itself. */
  caseLoad: () => Promise<void>;
  /** Set once by data.ts: steps 1, 3 and 4 of §7.1. Calls that come together share one run. */
  finishErase: () => Promise<void>;
}
// Every method but getAllKeys and clear throws for a record key or a previous key (§7). getAllKeys lists them.
/**
 * multiGet in groups; a rejected group's error keys are errors, its other keys are read one by one (§6.3), each with
 * multiGet([key]): the JS getItem turns an empty text into null, and an empty text is a damaged record, not a missing one.
 */
export function readMany(raw: RawStorage, keys: readonly string[], group?: number): Promise<Map<string, Read>>;
```

**Step 4. `content/storedCase.ts` (new, pure):** §3, §4 and §2.1's matching. The old `apply`, `home`, `pair` and
`views` of the model are its first draft.

```ts
export type Part = "pages" | "log" | "trash" | "filing";
export type CaseLists = { pages: GasCase[]; log: AcgmeCase[]; trash: Trashed[]; filing: Record<string, FilingState> };
export type Records = ReadonlyMap<number, StoredCase>;
export type Marker = {
  version: 1; state: "done" | "old" | "erasing"; movedAt?: string; moved?: number; old?: Record<Part, string | null>;
    unread?: number[]; removed?: { day: string; all?: true }; // day: YYYY-MM-DD, local
};
/** `text`, `previous`: as read at launch, also when damaged. `restorable`: `previous` passes the check and is not empty. */
export type Unread = { n: number; text: string | null; previous: string | null; restorable: boolean; labels: string[] | null; receipts: Record<string, FilingState> };
export const MARKER = "gas:case-store:v1"; export const UNREAD_LIMIT = 40;
export const recordKey: (n: number) => string; export const previousKey: (n: number) => string;
export function recordNumber(key: string): { n: number; previous: boolean } | null;
export const pack: (value: unknown) => string;                     // padded to 1,200
export function isStoredCase(v: unknown): v is StoredCase;
export function isMarker(v: unknown): v is Marker;
export function labelsOf(r: StoredCase): string[];
export function pairLists(lists: CaseLists): Map<number, StoredCase>;  // the move, §5.1 step 3
/** `before`: a list in which nothing changed is returned as the same array. `twice`: §6.3, two live entries of one label. */
export function listsOf(records: Records, before?: CaseLists): { lists: CaseLists; twice: number[] };
/**
 * The next records and the order to write them (§10). `free`: the next number. `held`: the receipt for a new entry, or
 * none. `purged`: the records in `order` whose write is a purge (§4.1), so their `:previous` goes first.
 */
export function changeRecords(records: Records, base: CaseLists, next: CaseLists, free: number,
  held: (row: AcgmeCase) => FilingState | undefined): { next: Map<number, StoredCase>; order: number[]; purged: ReadonlySet<number> };
export function mayBeHidden(row: AcgmeCase, unread: readonly Unread[], removed: Marker["removed"]): boolean; // §6.4
/** Sets `removed` (§6.4), never narrower than it was. */
export function afterRemoval(marker: Marker, all: boolean, records: Records, now: Date): Marker;
export function restoredCase(u: Unread, now: Date): StoredCase;   // §7, Restore
export function leftOf(u: Unread, now: Date): StoredCase;         // §7, Remove: receipts, or an empty record
export function unreadNumbers(unread: readonly Unread[]): number[]; // no text first, at most 40
```

**Step 5. `services/caseRecordsMigrate.ts` (new):** §5 and §8.

```ts
export type OldStores = { pages: Store<GasCase[]>; log: Store<AcgmeCase[]>; trash: Store<Trashed[]>; filing: Store<Record<string, FilingState>> };
export type Moved = { to: "records"; marker: Marker | null } | { to: "old"; why: "full" | "unreadable"; owesOld: boolean };
export function moveCases(raw: RawStorage, old: OldStores, keys: readonly string[], marker: Marker | null, now: Date): Promise<Moved>;
/** Saves `old`, then removes the records. False when `old` was refused; then nothing is removed (§5.3). */
export function backToOld(raw: RawStorage): Promise<boolean>;
/** §8. "kept": an older build changed an old store. */
export function removeOldStores(raw: RawStorage, marker: Marker, now: Date): Promise<"early" | "removed" | "kept">;
```

The four old `Store`s get `gasStorage` wrapped so that a write calls `backToOld` first while it is owed.

**Step 6. `services/caseRecords.ts` (new).**

```ts
export class CaseRecords {
  constructor(storage: GasStorage, old: OldStores, now?: () => Date);
  load(): Promise<void>;                                  // storage.ready(), §5.1 step 1, §6; sets the lock to `many`
  view<P extends Part>(part: P): StoreView<CaseLists[P]>; // the same object on every call
  subscribe(listener: () => void): () => void;
  /** For the notice and Recovery; the same object until something changes. */
  problems(): { unread: readonly Unread[]; notComplete: number; tooMany: boolean; notMoved?: "full" | "unreadable"; olderBuild: boolean };
  hides(label: string): boolean;                          // a known label of an unreadable case
  restore(n: number): Promise<void>;                      // §7
  remove(numbers: readonly number[]): Promise<void>;      // §7
    /** For the raw export (§7), by key; empty on the old stores. */
  texts(): Promise<Map<string, Read>>;
}
```

The view class also has the fields `initial`, `validate` and `launchFields` (empty), because `dev-scenes` and
`recovery-copies-s256` read them from every entry of `allStores`. The marker and the key list are read with
`getItem` and `getAllKeys`; with no case key and no old store there is no other call (`recovery-copies-s256` replaces
only four methods).

One private `write(part, base, next)` in the writer queue calls `changeRecords` with `mayBeHidden`, saves in that order
and replaces every view whose list changed before any listener runs.

**Step 7. `services/data.ts`, `services/account.ts`, `app/account.tsx`.** `gasStorage` over AsyncStorage for every
store, and for the read of `anesthesia_case_logs` in `caseStore` (line 61). The four stores become
`caseRecords.view(…)`; `allStores` keeps its names and order. `maybeSent` adds `|| caseRecords.hides(caseId)`. Point
`services/captureNote.ts` at `gasStorage`; its `forget` waits for its own queue too.

```ts
// services/account.ts. erasePhoneData and its tests stay as they are; eraseGas passes `forget` as its startFresh and a
// getAllKeys without the marker, then removes the marker itself (§7.1).
export function eraseGas(storage: GasStorage, stores: { forget(): Promise<void> }[], d: {
  links: { removeItem(key: string): Promise<void> } | null; linkKeys: string[]; notifications: { cancelAll(): Promise<void> } | null }): Promise<number>;
export function finishErase(storage: GasStorage, links: { removeItem(key: string): Promise<void> } | null,
  notifications: { cancelAll(): Promise<void> } | null): Promise<void>; // link names from the raw text of gas:schedule:v1
```

**Step 8. Screens.**

| File | Change |
|---|---|
| `features/Recovery.tsx` | Restore and Remove for each unreadable case, Remove all, words of §7; no Restore previous button for a view on the records; the texts of §5.3 and §8 |
| `features/StoreHealth.tsx`, `content/storeHealth.ts` | `caseText(problems): string \| null`, words of §6.3 |
| `app/_layout.tsx` | `void gasStorage.ready().catch(() => {})` beside `preventAutoHideAsync`, so the check starts before the first render |
| `app/(tabs)/today/about.tsx` | Raw export: `caseRecords.texts()` for the cases, `readMany` through `gasStorage` for every other key; a failed key as "could not be read" |
| `features/ExportCases.tsx`, `features/LogNotices.tsx`, `about.tsx` | After a backup: "N cases could not be read and are not in this backup." |
| `features/LogFlow.tsx` | After `saveToLog`, take the status from `filingStore.snapshot()`, not from the render, for the message and for opening the filing screen |
| `app/file/[id].tsx` | The held card's first sentence gets the third reason: "This case came from a backup, its filing status was reset, or a case on this phone could not be read." |
| `features/dev/SeedLoader.tsx` | `gasStorage` for the v1.0.0 key |

`features/log/WrapUp.tsx` already reads the receipts after its write (S-238). The other paths that add a row say
nothing about filing. No caller writes the held receipt itself.

**Step 9. Tests.** `case-records-migrate.test.ts` and `case-records.test.ts` (new, §13), over one fake,
`tests/helpers/iosStorage.ts` (new): the model's `Disk` and `Kv`, which can be killed or refused at each step. Edited:
`store-health` (23 exported `new Store` and four views), `account-delete` (one test added for `eraseGas`),
`recovery-copies-s256` (the last test matches `AsyncStorage.getAllKeys` in the text of `about.tsx`; it becomes
`gasStorage.getAllKeys`). Both edits of existing lines go in the pinned-test table. Any other test that fails is a
fault.

**Step 10. Close.** Bytes per tick with 300 and 1,000 cases; the number after (§12); e2e; the search of §14 again.

### S-348

**Step 1. `services/caseRecords.ts`, `services/caseChange.ts` (new).** One queue for all four views.

```ts
/** Old stores only: `unreadable` names lists that could not be read. A change to one of them is refused. */
export type CasesNow = CaseLists & { unreadable: ReadonlySet<Part> };
/** `trashLast`: only Restore sets it, for the old stores' order. */
export type Change<R> = { next: CaseLists; result: R; trashLast?: true };
export interface Cases {
  load(): Promise<void>; now(): CasesNow;
  change<R>(fn: (now: CasesNow) => Change<R>): Promise<R>;
}
/** What `change` rejects with when a write is refused; the message is NOT_SAVED. */
export class NotSaved extends Error { saved: number; of: number } // cases
/** The second back end (§10), over four plain stores. Today's tests use it too. */
export function casesOver(stores: { pages: Store<GasCase[]>; log: Store<AcgmeCase[]>; trash?: Store<Trashed[]>; filing?: Store<Record<string, FilingState>> }): Cases;
```

`CaseRecords implements Cases` and hands over to `casesOver(old)` while Gas is on the old stores. `data.ts` exports it
as `cases`.

**Step 2. The helpers,** in this order, each with its tests: `workspaceLog` (first `finishLogged` and
`finishLoggedOnce`, because `addRows` and `addPages` call the first; then `saveToLog`, `editCaseFields`,
`editPages`, `answerLogged`, `confirmLogged`, `addRows`, `addPages`, `fixLoggedYears`), `logTrash` (`deleteLogged`,
`keepOwed`, `trashLogEntry`, `removePage`, `restoreLogged`), `boardTransfer`, `removeSamples`. In each, the leading
store parameters become one `cases: Cases`; every other parameter, `sent` included, the result and the errors stay.
`boardTransfer` keeps `board` first: `board.updateAfter` outside, `cases.change` inside. `changeBoth` goes. "Delete
this case" becomes one helper: `deleteCase(cases: Cases, id: string, now: Date, sent: Sent): Promise<void>`
(`trashLogEntry` and `removePage` in one change). `filingAttempt`, `filingRestore` and `buildQueue` write one list and
stay on the views. `finishLoggedOnce(cases, now?)` stays in `app/_layout.tsx` and runs `finishLogged` once
`cases.load()` has ended; it does nothing when the pages or the log could not be read.

**Step 3. Callers:** the 18 files of the first group in §14 pass `cases`. `addRows` skips a label in Trash and returns
how many (S-459 item 1), and `withPageEdits` keeps the entry's label (item 4).

**Step 4. Take `updateAfter` off `StoreView`.** The type check then finds any helper left behind.

**Step 5. Tests.** New, `case-change.test.ts`: for log, batch log, delete, delete page, restore, new label, edit, Fix
my year, sample and filing receipt, a stop after every storage write, on the records and on the old stores: on the
records each case is wholly before or wholly after; on the old stores the result is today's. One write per case besides
its previous copy; `fn` runs once; a throw changes nothing; "12 of 40 cases saved." Set-up lines only, assertions
unchanged, each in the pinned-test table: `log-truth-s376`, `log-integrity-s4x2`, `log-trash-links`, `trash`,
`board-transfer`, `batch`, `wrap-up`, `filing-restart-s5c`, `shift-recovery`, `case-now`, `bug-bash-log`,
`fix-d51-s189`, `sample-case`, `names-after-age`, `filing-held-s238`, `e2e/filing-safety`. These match the old calls in
source text, and only that text changes: `log-truth-s376`, `data-loss`, `dates-load-u38`, `case-undo-delete`,
`filing-restart-s5c` (the argument of `finishLoggedOnce` in the layout). Then the kill points of
`ops/guides/DEVICE-SMOKE.md` and e2e.
