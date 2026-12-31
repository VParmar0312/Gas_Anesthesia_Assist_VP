# Two models in turn (Claude, Codex, Gemini)

The owner switches models when one meets its rate limit. The repository is the only shared memory: `AGENTS.md` (the rules),
`ops/LEDGER.md` (the work), `ops/DECISIONS.md` (the owner's decisions) and `ops/BATON.md` (where the last model stopped). A tool's
own memory or chat is not a record. Every tool keeps the same rules.

## Before a switch

If the tool warns that the limit is near, paste:

```text
Hand over now. Stop at the nearest clean point: finish or revert the change in progress, run npm run check in expo/
if code changed, commit, update ops/BATON.md (row in hand, next step, uncommitted intentions), push, and reply with
the commit hash only.
```

If it stops without warning: a cloud session keeps what was pushed; on the Mac uncommitted changes stay in the folder and
`scripts/pickup.py` lists them. The next model keeps them, finds out whose they are and finishes what is in scope.

## Picking up

Start the tool in the repository's root folder and paste:

```text
You are picking up Gas (repo VParmar0312/Gas_Anesthesia_Assist_VP) from another model that hit its rate limit.
1. Read AGENTS.md in full, then ops/BATON.md. Fetch origin and check git status and branch tips.
   Continue an unfinished branch or start from current main after a full run. Pull tracked work with --ff-only.
   Preserve local edits. Run python3 scripts/pickup.py.
2. Review the commits it lists since "Last reviewed commit": read the code and content diff, check every review
   flag, and run cd expo && npm run check. Every problem you find becomes a ledger row (or a fix, one commit each).
   Then set "Last reviewed commit" in ops/BATON.md to the current head.
3. Continue the baton's "Next step", or the next row in the order of ops/ROADMAP.md. Commit per unit of work, update
   ops/BATON.md in the same commit, push after each.
4. When you stop, or when I say "hand over": commit, update the baton, push.
At the end of a full run, do AGENTS.md Part 2 §3 (checks, rows, the owner's page, handoff, baton; fast-forward main
unless the baton says the branch is not to go into main).
```

## Running a session

For the next planned session, in a new chat. This replaces the prompts in section 13 of `ops/prompts/CRAFT-PROGRAM.md`, which is frozen (D-123)
and still names old papers:

```text
ultracode

Run the one session ops/BATON.md names, in this repository. Start as AGENTS.md Part 2 section 1 says, then as
ops/prompts/ULTRACODE-PROGRAM.md section 4.2 says. If the session is part-done, finish only that session from the
round it names, then stop. My answers and notes follow this line; anything I do not mention takes its written
default. Turn each note into a row before building.
```

**What is not in the craft program:**
- **L1 (the look)** is specified by its rows (`python3 scripts/ledger.py show L1`) and decision D-161. It changes no product code. C4 waits for the owner's pick.
- **C4.5 (Arrange Today)** is specified by rows T-C4.5 and S-937 and decision D-162. The program's "Rounds" line of C4 stops at C4.4: C4.5 is a round of its own
  after it, because it edits the same file as C4.2 and C4.3 (`today/index.tsx`).
- **C5.8 (a better plan from a stronger model):** rows T-C5.8, S-941, S-942 and S-947, decisions D-160 and D-162.

## Set-up and who can do what

| Tool | Where it runs | Reads |
|---|---|---|
| Claude Code | claude.ai/code, or `claude` on the Mac | `CLAUDE.md`, which points to `AGENTS.md` |
| Codex | `codex` on the Mac, or Codex cloud linked to GitHub | `AGENTS.md` |
| Gemini CLI | `gemini` on the Mac | `GEMINI.md`, which imports `AGENTS.md`; if that fails, tell it to read the file |

| Work | Needs | Who |
|---|---|---|
| Live AI evaluation (`npm run eval:ai`) | The gas-dev evaluation token | Claude cloud, or a session where the owner saved the key; replays (`--replay`) are free and run anywhere |
| Textbook reading | The Google Drive connector, or chapters in a folder outside the repository | Claude, or any tool given the files |
| PubMed | The connector or web access | Claude; others through the web |
| gas-dev migrations and deploys | The Supabase connector, or `supabase login` | Claude, or any tool on the Mac |
| iOS builds, Simulator | Xcode | Any tool on the Mac |

Never paste a key into a chat.

## Dividing the work

1. **One lead holds the baton.** Stop the last tool first. After a full run, start from the newest `main`; in the middle of a run, continue the
   baton's branch. Look at both tips and at local edits before pulling. A divergent branch gets a review; nobody's work is thrown away.
2. **Several chats at once:** one lead and at most two lanes, each on its own branch `claude/lane-<name>` with its own files. The rule is in
   `AGENTS.md` Part 1 (D-158, which supersedes "one writer at a time" in D-58).
3. **Plans for later stages** go to `ops/v3/PLAN-INBOX/` by the prompts in `ops/v3/README.md`, never straight into the ledger.
4. **Every pick-up begins with a review** of the other model's commits. That is the main gain of having two.
