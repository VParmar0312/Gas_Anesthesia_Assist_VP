# Ledger specification

**Version:** v1, 27 November 2026. **Origin:** the progress ledger of `lag-anesthesia-subi`
(`design/review/PROGRESS-LEDGER.md`), which carried 773 rows across five phases (A–E) to completion between
13 and 27 November 2026 over about twenty-five session stretches, two parallel sessions and roughly ten worker restarts.
This file keeps the rules that made that work finish and drops what was specific to that site.

The tool that enforces the counting rules is `REPO-KIT/scripts/ledger.py` (copied to `scripts/ledger.py` in each repo).

---

## 1. Why a ledger

Large work never fits in one session. Without a countable list, each session re-plans from memory, re-does finished
work or stops early and calls it done. A ledger makes remaining work a number, makes every claim checkable, and lets a
different model resume with no chat history. Sending the same session prompt again continues the work instead of
restarting it.

## 2. Shape of the file

`ops/LEDGER.md`, in this order:

1. **Title** and a **Rules** line pointing to this spec.
2. **`**Last updated:**`** line: date, branch, one sentence of state.
3. **`## Summary`** table, kept current by the script:

   | Phase | Done | Total | State |
   |---|---|---|---|
   | A. Textbook index | 315 | 315 | Complete |

   followed by a **`**Next row:**`** line (the first row in progress, else the first todo; blocked rows are skipped).
4. **`## Corrections to existing clinical content`** (required in any repo with clinical content, even when empty):

   | Page or unit | Old | New | Source | Commit |
   |---|---|---|---|---|

5. **`## Phase tables`**, then one heading per phase: `### Phase A. <name>`. Phase ids are a capital letter, two
   letters, a letter plus digits, or a number (`A`, `AA`, `B2`, `3`). Sub-tables go under deeper headings
   (`#### B1. Drug cards`) and still count toward their phase.
6. Optional notes after the phases. Tables there are not counted.

## 3. Rows

- **One table per phase, one row per unit of work.** A unit is the smallest thing that can be checked on its own: one
  textbook file, one page, one drug card, one scenario, one machine component, one test file.
- **Columns:** `Item | Status | Evidence | Notes`. Other columns may be added (the textbook table had Book, File, Drive
  file ID, PDF pages, Contents); the script finds Status, Evidence, Notes and Item by header name, wherever they sit.
- **Status** is exactly one of `todo`, `in progress`, `done`, `blocked`.
- **Evidence** is something a reader can check without asking: a commit hash or "this commit", a test name, `file:line`,
  a measurement with its script ("site-audit: 127 → 3 page-views with a control under 24 px"), a URL, or for a read
  file "opened: 94 pp, text extracted".
- **Notes** say what was confirmed, corrected or expanded, with sources; for `blocked`, the exact question or error.
- **Item names are unique within a phase** where possible, so `ledger.py done '<prefix>'` finds one row. Where they
  repeat (one book split into many files), the script also matches an exact cell such as a file ID, and `--phase`
  narrows the search.

## 4. Rules

1. **Populate a phase's whole table before starting that phase,** so the remaining work is always countable. If the
   source of the rows is unknown (a folder not yet listed), the first row of the phase is "list it", and the rest of
   the table is written immediately after that row is done.
2. **A row is done only when its evidence exists.** Never from memory, never because the previous session said so.
   The script refuses `done` with empty evidence; `ledger.py check` fails if a done row has none.
3. **Never say a phase is complete** unless every row in its table is done. "Almost", "essentially" and "except for
   polish" are not states.
4. **Blocked is not done.** A blocked row carries its question or error. The session continues with every other row.
5. **Counts follow the code, not the prompt.** If the prompt says 36 drug cards and the file holds 34, the table has 34
   rows and the difference is written in the working notes.
6. **Corrections table.** Every change to existing clinical wording gets a row: old | new | source | commit. Additions
   do not; changes do, however small (see `CLINICAL-CONTENT.md` §2).
7. **Commit and push the ledger** at the end of every phase and before stopping for any reason. The last thing a session
   does is update and push the ledger and say which row is next.
8. **Parallel sessions.** Before starting a row, `git fetch` and read the remote ledger. If two sessions are working,
   agree in the ledger (a note on the row: "taken by session on branch X") which rows each takes. In lag-anesthesia-subi
   two sessions fixed the same engine item on the same day because neither checked.
9. **New work from the owner** becomes new rows (or a new phase) before it is built. Nothing is built off-ledger.

## 5. The summary and the next row

- Run `python3 scripts/ledger.py` after any edit: it recounts every phase, rewrites the Summary's Done, Total and State
  cells, appends missing phases, and rewrites the Next row line. A State cell that already starts with the computed
  word is kept, so "Complete: 314 Drive files listed, 313 PDFs opened" survives a recount.
- Run `python3 scripts/ledger.py check` in CI or before pushing: it fails when the summary is stale or evidence is
  missing.
- At the start of each session print `python3 scripts/ledger.py summary` and say which row you start from.

## 6. HANDOFF.md

`ops/HANDOFF.md` must let a **different model** continue with **no chat history**. Required sections:

1. **Prompt to paste** into the next session (a short version of `ops/NEXT-SESSION-PROMPT.md` with the current branch).
2. **State:** phase table with done/total and one line per phase; the next row; what the last session left behind.
3. **Starting checks with expected numbers:** the exact commands and what they print today (for example "189 pages,
   274 of 274 tests, 0 link failures (9,273 refs), clean type-check"), plus known one-time fixes ("if tsc reports
   `Property 'env' does not exist`, run `npx astro sync` first").
4. **Ground rules and owner decisions** that bind this repository (or a pointer to `ops/DECISIONS.md`).
5. **Method that worked,** per kind of row (read source → compare → change → check → record → commit).
6. **Lessons learned:** environment traps and their fixes, dated. These saved the most time in lag-anesthesia-subi:
   restarts lose nothing if every row is pushed; the Drive listing costs about 600 tokens per file, so use saved IDs;
   a full-page screenshot needs reduced motion or it is blank below the fold; a new branch may start at `main` without
   the previous run's work.
7. **Open questions** (or a pointer to `ops/OWNER-REVIEW.md`).

Keep HANDOFF current rather than long: when a section is superseded, replace it and keep one line saying what changed.

## 7. What not to put in a ledger

- Textbook text, patient data, secrets, or anything else barred by `CLINICAL-CONTENT.md` or `PRIVACY-SECURITY.md`.
- Questions for the owner that do not block a row (they go in `ops/OWNER-REVIEW.md`).
- Plans and rationale longer than a sentence (they go in `ops/PLAN.md`).
