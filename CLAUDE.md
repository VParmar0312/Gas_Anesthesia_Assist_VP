@AGENTS.md

## Claude-only notes

Tool mechanics only; every rule is in `AGENTS.md`, which wins if the two disagree.

- Subagents are allowed where they improve quality, speed or efficiency (AGENTS.md §8, D-85): worktree isolation for
  builds, hard-linked node_modules (`cp -al`), each change re-gated here. A subagent's report is not a record: copy what the next session needs
  into `ops/HANDOFF.md` or `ops/LEDGER.md`.
- Claude's account memory is not a place for project rules or state; a Cursor or Codex session cannot read it.
- Research hosts (capnolog.com, acgme.org, apps.apple.com, fda.gov and others) are reachable only in the cloud
  environment "Anesthesia studio (research access)"; the web-fetch agent may still fail where `curl` works.
- Plugins: expert skills (Expo, Callstack React Native, App Intents, widgets, Swift, Supabase, Security Guidance,
  DeepEval) come from the owner's claude.ai account; list and rules in studio-hq `standards/CLAUDE-PLUGINS.md`, use per
  row in `ops/NEXT-SESSION-PROMPT.md` §3. Skills are advice: `ops/DECISIONS.md` and cited sources win.
- Textbook chapters: download by Drive file ID only (`studio-hq/knowledge/anesthesia/scripts/fetch.md`).
