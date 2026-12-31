# Ledger rules

The ledger is the list of all work on Gas, so that another model can go on with no chat history.
`python3 scripts/ledger.py --help` prints every command.

## The files

| File | What it holds | Who writes it |
|---|---|---|
| `ops/LEDGER.md` | Open rows of 2.0 by session, and the Sessions and Builds tables | the script; the two tables by hand |
| `ops/LATER.md` | Open rows of later stages | the script; its Stage table by hand |
| `ops/archive/LEDGER-DONE.md` | Done rows with their evidence, cut rows, old texts | the script only; read it with `show` |
| `ops/CORRECTIONS.md` | Every change to existing clinical wording | by hand; never shortened |
| `ops/ROADMAP.md` | The owner's one table | the script only |

`git fetch` and `ledger.py show <session> --at origin/main` before you start a row: another session may have it.

## A row

`Item | Status | Sev | Where | What is left and why | Close test`

- **Item:** an id and a title that says the fault or the wish. An id is used once and never again. Its letter is the old
  phase; new rows take S, units of a session `T-<unit>`. "Row D-31" and "decision D-31" are two things: say which.
- **Status:** `todo`, `in progress` (somebody has built part of it), `blocked` (the text names the question or the error).
- **Sev:** 4 = a wrong clinical number, a lost or doubled case, or privacy (an identifier kept, shown or sent); 3 = blocks a
  task or misleads; 2 = confusing or slow; 1 = polish; `-` = a unit, or not rated.
- **Where:** the unit that closes it, then others that do part: `C5.2; also C6.1`. Or a person: `owner`, `phone list` (built,
  a look on an iPhone is left), `attending`, `resident`. Or a stage: `2.1`, `2.x`, `3.0-1` to `3.0-4`, `later`.
- **What is left and why:** at most 30 words, no history; the script keeps the old text. `check` refuses a row over 130 words in all.
- **Close test:** at most 40 words, something a reader can check. `none written` until there is one. Never invent a
  clinical criterion.
- No bar character in a cell: the script refuses to write such a row until the line is mended.

Many rows at once: `python3 scripts/ledger.py apply rows.json`, with `{"S-821": {"left": "...", "where": "C5.2"}}`. Keys: `status`, `sev`, `where`, `left`,
`close`. One bad row and nothing is written; the old lines go to the archive.

## Rules

1. Nothing is built without a row. A new wish or fault becomes a row in the same session (`add`).
2. A row is one thing that can be checked alone.
3. A row is done only when its evidence exists: a commit, a test name, `file:line`, a measurement, a URL. `done` moves it to the
   archive. A closed row is not opened again; a new row names it.
4. Blocked is not done. Go on with the other rows.
5. A session or stage is complete only when it has no open row.
6. A unit row (`T-`) names the rows it closes. Each of them closes on its own row by its own close test, in the last unit
   that names it. A check for the phone, the owner or an attending
   is never marked done by a session.
7. A change to existing clinical wording gets a line in `ops/CORRECTIONS.md`: old, new, source, commit
   (`ops/standards/CLINICAL-CONTENT.md`, section 2). An addition does not.
8. Before a paper is deleted or moved, change the rows, papers and scripts that name it: `check` fails on a path that is not
   there, and on a paper that has outgrown its limit (`MOST_WORDS` in the script).
9. Run `python3 scripts/ledger.py` after an edit by hand and `python3 scripts/ledger.py check` before a push; GitHub runs it too.
   Push the ledger before you stop.

10. A question in `ops/FOR-REVIEW.md` ends with **By:** and the session's id in brackets, or "any time". The Sessions table names the same
    numbers under "The owner"; `check` compares them.

No textbook text, patient data, Drive ID, address or secret in a row. A question that blocks no row goes to
`ops/FOR-REVIEW.md`.
