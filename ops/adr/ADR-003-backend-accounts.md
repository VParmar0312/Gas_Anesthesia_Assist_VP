# ADR-003: Backend, accounts and sync

**Status:** proposed (28 November 2026, Phase 0 row 0.5); binding when the owner accepts it (GAS2-06).
**Needs it:** sync and backup (C), the de-identified copy for the program side (D-04, I), the institution knowledge
base (F), the LLM proxy (E), the field-map health signal (ADR-001 §5). **Must hold:** ADR-002 (no PHI on any server;
P2 end-to-end encrypted), offline-first (every clinical feature works with no signal), App Store 4.8 and 5.1.1(v).

## 1. Load to size for ("50 programs")

Assumptions, stated so they can be corrected: 50 programs × 25 residents = 1,250 residents, plus about 100 program
staff; about 1.3 cases per resident per working day (a resident who logs about 1,000 cases over three years);
2 paste-to-plan calls per resident per working day.

| Quantity | Estimate |
|---|---|
| Monthly active users | about 1,350 |
| Case writes | about 1,700 per day, about 37,000 per month (plus sync metadata, ×3 → about 110,000 writes per month) |
| Reads | dominated by the PD dashboard and sync pulls; under 5 million rows per month |
| Storage | under 1 GB for P3 + P4 at 3 years; P2 ciphertext under 2 GB |
| LLM calls | about 2,500 per working day: the main running cost, independent of the backend choice |

## 2. Options

Prices from the vendors' pricing pages, opened 28 November 2026.

| | Supabase (Postgres + RLS + Auth) | Firebase (Firestore + Auth) | Cloudflare Workers + D1 |
|---|---|---|---|
| Data model fit | Relational: residents, programs, cases, categories, minimums; the PD dashboard is SQL aggregates | Documents; aggregates need counters or exports | SQLite per database; relational; 10 GB cap per database (fine) |
| Authorization | Row-level security policies in SQL, versioned in the repo, testable with pgTAP or plain SQL | Security rules language; testable with the emulator | None built in: every check written in Worker code |
| Auth, Sign in with Apple | Built in; native iOS flow supported (docs: "Sign in natively inside iOS … using Apple's Authentication Services") | Built in | Not built in: a third-party provider (for example Clerk) or own code |
| Offline sync | None built in; Gas keeps its own local-first store and a sync queue (needed anyway for E2EE P2), or adds a sync engine later | Built-in offline cache for Firestore | None built in; same as Supabase |
| Free tier | 50,000 MAU, 500 MB database; **free projects pause after 1 week of inactivity** | Auth up to 50K MAU; Firestore 50K reads, 20K writes, 20K deletes per day | Workers Free; D1 5 million rows read per day, 5 GB total |
| Paid at the §1 load | Pro **$25/month** (100,000 MAU and 8 GB disk included) | Blaze pay-as-you-go; the §1 load sits near the daily free quotas: likely **$0–25/month** (not modelled per operation) | Workers Paid **$5/month** (D1 includes 25 billion rows read and 50 million rows written per month) |
| LLM proxy | Edge Function | Cloud Function | Worker (the owner already runs Workers for lag-anesthesia-subi) |
| Agent-friendliness | SQL migrations and policies are plain files; local stack needs Docker (not always available in cloud sessions; plain Postgres works for policy tests) | Emulator suite needs Java; rules are a separate language | `wrangler dev` runs locally with no Docker; the owner's existing skills; but auth and authorization are bespoke code to review |
| Lock-in | Low: standard Postgres | High: proprietary data model | Medium: SQLite is portable, Worker code is not |
| Studio fit | New account to secure | New account to secure | Existing account (lag-anesthesia-subi uses Workers and Durable Objects, **not D1**: `wrangler.jsonc` binds four Durable Objects) |

## 3. Decision (recommended): Supabase

- **Security first.** The program side and the knowledge base are multi-tenant (resident → program → institution).
  Row-level security in Postgres puts every tenancy rule in one reviewable, testable place. Cloudflare would need the
  same rules written by hand in Worker code, which is more code that can be wrong; Firebase rules are workable but the
  aggregate queries the PD dashboard needs are awkward in Firestore.
- **Cost is not the deciding factor:** all three are under $25 per month at 50 programs; LLM calls cost more.
- **Offline-first is Gas's job in any case:** the device's own encrypted store is the source of truth; the backend is
  a sync peer. P2 is ciphertext the server cannot read, so no vendor's offline cache can be used for it.
- **Sign in with Apple** is native; Google and email one-time code are offered beside it (App Store 4.8 is met because
  Sign in with Apple is offered whenever a third-party login is). Account deletion in the app (5.1.1(v)) is one Edge
  Function plus RLS-scoped deletes.
- **Plan:** Pro ($25/month) from the first real user, because free projects pause after a week of inactivity.

**LLM proxy:** a Supabase Edge Function by default (one vendor, one secret store). If its logging cannot be set so
that request bodies are never recorded, use a Cloudflare Worker instead (row C-proxy-logging verifies this first).

## 4. Shape

| Table (Postgres) | Holds | RLS |
|---|---|---|
| `profiles` | opaque user ID, program ID, training year, role | self; PD of the same program reads role and year |
| `programs`, `institutions`, `sites`, `attendings` | program and roster lists (staff names, not patients) | members read; PD writes |
| `cases_deid` (P3) | random case ID, year-month, age band, ASA, techniques, categories, rotation, filed status | owner writes and reads; PD of the same program reads |
| `vault` (P2) | ciphertext blobs + key-wrap metadata | owner only |
| `kb_entries` (P4) | attending preference entries, status, moderation | institution members read; author edits; attending claims |
| `fieldmap_health` | map version, structure hash, pass/fail, date, app build | insert by any device; read by owner role |
| `audit` | who changed what, when (no content) | owner role |

Sync protocol: each device keeps a monotonic change log; push and pull by `updated_at` and a per-row version; last
writer wins for P3 scalar fields, union for tag sets; P2 conflicts resolved on the device after decryption.

## 5. What would change this decision

- The owner prefers one cloud vendor for the whole studio (then Cloudflare, accepting bespoke authorization code and a
  third-party auth provider, with a dedicated authorization test suite before any program data).
- Supabase cannot be configured to keep Edge Function request bodies out of logs (then the proxy moves to a Worker).
- A program requires data residency or a BAA (Gas holds no PHI, so a BAA should not be needed; if a program insists,
  choose the vendor that offers one on the plan the studio can afford).
