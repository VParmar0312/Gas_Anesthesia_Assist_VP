# Working with two models in turn (Claude, Codex, Gemini)

**For:** the owner. **Written:** 11 Dec 2026 (120th run, rows X-02–X-05). **Why:** from Gas 3.0 on, the owner works with
two strong coding models and switches when one service hits its rate limit. Each model plans or builds whatever it
suits. This guide makes a switch take minutes and keeps the two from undoing each other's work.

---

## The idea in one paragraph

The repository is the only shared memory. Neither model can read the other's chat, so everything that matters is
written into files that every tool reads:

- `AGENTS.md`: the rules. Codex and Cursor read it themselves; `CLAUDE.md` and `GEMINI.md` point Claude and Gemini to it.
- `ops/LEDGER.md`: the work.
- `ops/DECISIONS.md`: your decisions.
- `ops/BATON.md`: the live edge, meaning what the last model was doing when it stopped.

A model hands over by committing, updating the baton and pushing. The next model picks up by pulling and running
`python3 scripts/pickup.py`. Before building anything, it reviews what the other model did since the last review.

## Before you switch (if you get a warning)

If the tool warns you that the limit is close, paste this into the current model:

```text
Hand over now. Stop at the nearest clean point: finish or revert the change in progress, run npm run check in expo/
if code changed, commit, update ops/BATON.md (row in hand, next step, uncommitted intentions), push, and reply with
the commit hash only.
```

If the limit cuts it off without warning, that is fine:
- **Cloud session:** only pushed work survives. Sessions push after every unit of work, so at most one unit is lost.
- **Mac session:** uncommitted changes stay in the folder. The next tool sees them as uncommitted files, and
  `pickup.py` lists them under "uncommitted". The next model preserves them, checks who owns them and finishes the work in scope; it must not
  ignore them.

## Picking up (paste into the new model)

The same prompt works in Claude Code, Codex and Gemini CLI. Start the tool in the repository's root folder:

```text
You are picking up Gas (repo VParmar0312/Gas_Anesthesia_Assist_VP) from another model that hit its rate limit.
1. Read AGENTS.md in full, then ops/BATON.md. Fetch origin and check git status and branch tips.
   Continue an unfinished branch or start from current main after a full run. Pull tracked work with --ff-only.
   Preserve local edits. Run python3 scripts/pickup.py.
2. Review the commits it lists since "Last reviewed commit": read the code and content diff, check every review
   flag, and run cd expo && npm run check. Every problem you find becomes a ledger row (or a fix, one commit each).
   Then set "Last reviewed commit" in ops/BATON.md to the current head.
3. Continue the baton's "Next step", or the next ledger row in ops/PLAN.md §5 order. Commit per unit of work, update
   ops/BATON.md in the same commit, push after each.
4. When you stop, or when I say "hand over": commit, update the baton, push.
At the end of a full run, do AGENTS.md Part 2 §3 (checks, handoff, owner review, fast-forward main).
```

For a long, planned run, paste the full run prompt in `ops/NEXT-SESSION-PROMPT.md` instead. It works in every tool.

## Each tool's set-up (once)

| Tool | Where it runs | Reads | Notes |
|---|---|---|---|
| Claude Code | Cloud (claude.ai/code) or the Mac (`claude` in the repo folder) | `CLAUDE.md` → `AGENTS.md` | Cloud sessions have the Supabase and Drive connectors, PubMed and the gas-dev evaluation token; Mac sessions have Xcode |
| Codex | Codex CLI on the Mac (`codex` in the repo folder) or Codex cloud linked to GitHub | `AGENTS.md` directly | Check connectors per session. This run had GitHub, Drive and PubMed. Supabase CLI authentication stays on the Mac. |
| Gemini CLI | The Mac (`gemini` in the repo folder) | `GEMINI.md` → `AGENTS.md` | `GEMINI.md` imports `AGENTS.md`; if the import does not load, it tells Gemini to read the file |

**What only some tools can do.** Give each model work it can finish:

| Work | Needs | Who can do it |
|---|---|---|
| Live AI evaluation (`npm run eval:ai`) | The gas-dev evaluation token (a Claude cloud network secret) | Claude cloud only. Replays (`--replay`) are free and run anywhere |
| Textbook reading | Google Drive connector, or chapters you download | Claude cloud, or any tool once you put a chapter in a folder outside the repository |
| PubMed citations | PubMed connector or web access | Claude cloud; others through the web if their tool allows |
| Supabase migrations and function deploys on gas-dev | Supabase connector or CLI login | Claude cloud (connector), or any tool on the Mac with `supabase login` |
| Native iOS (Siri, widgets) | Xcode | Any tool running on the Mac |
| Planning, code, tests, web checks | Node and Python | Every tool |

Never paste a key into a tool's chat. Keys stay in the Supabase dashboard and in the cloud environment's secret store
(AGENTS.md §6).

## Several chats at once

One chat leads and at most two others ("lanes") help, each on its own branch `claude/lane-<name>` with its own files. The
rule is in `AGENTS.md` Part 1, "Several chats at once" (D-158). A lane hands over one file, `ops/lanes/<name>.md`; the lead
has it reviewed, merges it and writes the shared files. "Two models in turn" still holds for the lead's baton.

## Dividing the work

Let the models divide it, within three rules:

1. **One writer at a time (D-58).** Stop the previous tool first. If it finished a full run, fetch and
   branch from the latest main. For a mid-run switch, continue the branch in the baton. Check both tips and local
   edits before pulling with `--ff-only`. A divergent branch needs review. Never discard a previous tool's work.
2. **Plans go through the inbox.** A planning model writes its plan to `ops/v3/PLAN-INBOX/` (format in
   `ops/v3/README.md`). It does not edit the ledger directly. The intake prompt (`ops/prompts/V3-INTAKE.md`) turns
   accepted plan items into ledger rows. Read the existing plans first and avoid duplicate rows.
3. **Every pick-up starts with a review** of the other model's commits (step 2 of the prompt above). A second model
   catching the first model's mistakes is the main reason two models beat one. Findings become rows.

**A sensible default split:** the model you trust more for long reasoning drafts the 3.0 roadmap and reviews. The
other builds the ledger rows in order. Swap when either hits its limit. Ask the incoming model "what would you take
from the ledger, and why?" if you want it to choose.

## What never changes between tools

- The same rules bind every tool: `AGENTS.md`, `ops/DECISIONS.md` (never re-ask), no patient data anywhere, no
  secrets in the repository, never touch gas-prod or the bundle ID, never add apps.acgme.org to a network list.
- Clinical content stays additive unless the change cites a source and has a Corrections row.
- Rows are marked done only with evidence. No test is ever weakened.
- A tool's own memory feature (Claude memory, Gemini `/memory`, Codex notes) is not a record. Anything the next
  model needs goes into the repository.

## How long a switch takes

| Step | Before (119th run) | Now |
|---|---|---|
| Read the state | `ops/HANDOFF.md`, 644 lines | `ops/BATON.md` (1 screen) plus `pickup.py` output; the handoff (395 lines) only at a full run start |
| Find what changed | Read the ledger and the git log by hand | `pickup.py` lists commits, files, removed test lines, clinical files changed, rows set done |
