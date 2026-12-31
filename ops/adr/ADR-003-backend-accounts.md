# ADR-003: Backend, accounts and sync

**Status:** adopted as D-15 (Supabase). Written 28 November 2026, shortened 31 December 2026; the comparison of vendors is in git. Must hold: ADR-002 (no
patient details on any server), every clinical feature works with no signal, account deletion in the app (App Store 5.1.1(v)).

## 1. Load to size for (50 programs)

Assumed: 50 programs of 25 residents, 1,250 residents, about 100 program staff; about 1.3 cases per resident per working day; 2 paste-to-plan calls
per resident per working day.

| Quantity | Estimate |
|---|---|
| Monthly active users | about 1,350 |
| Case writes | about 1,700 a day, 37,000 a month; with sync data about 110,000 writes a month |
| Reads | under 5 million rows a month |
| Storage | under 1 GB for P3 and P4 at 3 years; P2 ciphertext under 2 GB |
| AI calls | about 2,500 per working day: the main running cost |

## 2 and 3. Decision: Supabase

Postgres with row-level security puts every rule about who sees what in one testable place; the program side is relational; lock-in is low. All three
vendors looked at (Supabase, Firebase, Cloudflare) cost under $25 a month at this load, less than the AI calls. The phone's own store is the source
of truth; the server is a peer to sync with. Calls to the AI go through a Supabase Edge Function (`case-build`), which never logs a request's text. Use a
paid plan from the first real user: free projects pause after a week without use.

## 4. Shape

Built: `profiles` and `ai_usage` (`supabase/migrations/`). The rest is the plan for later stages. `expo/tests/supabase-schema.test.ts` holds the rules
that every new table keeps: row-level security on, no grant to anonymous users, functions run as the caller.

| Table | Holds | Who |
|---|---|---|
| `profiles` | opaque user id, program id, training year, role | self; the director of the same program reads role and year |
| `programs`, `institutions`, `sites`, `attendings` | program and roster lists (staff, not patients) | members read; the director writes |
| `cases_deid` (P3) | random case id, year and month, age band, ASA, techniques, categories, rotation, filed status | owner reads and writes; the director of the same program reads |
| `vault` (P2) | ciphertext and key-wrap data | owner only |
| `kb_entries` (P4) | attending preferences, status, moderation | institution reads; author edits; attending claims |
| `fieldmap_health` | map version, structure hash, pass or fail, date, app build | any device inserts; owner role reads |
| `audit` | who changed what, when, without content | owner role |

Sync: each device keeps a change log that only grows; push and pull by `updated_at` and a version per row; the last writer wins for single P3 fields, sets
are joined; P2 conflicts are settled on the device after decryption.

## 5. What would change this

One vendor wanted for all of the owner's projects; Edge Function logs that cannot be kept free of request text; a program that insists on data residency
or a business associate agreement.
