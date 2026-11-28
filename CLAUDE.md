@AGENTS.md

## Claude-only notes

Tool mechanics only; every rule is in `AGENTS.md`, which wins if the two disagree.

- Do not start subagents unless the owner asks. A subagent's report is not a record: copy what the next session needs
  into `ops/HANDOFF.md` or `ops/LEDGER.md`.
- Claude's account memory is not a place for project rules or state; a Cursor or Codex session cannot read it.
- Research hosts (capnolog.com, acgme.org, apps.apple.com, fda.gov and others) are reachable only in the cloud
  environment "Anesthesia studio (research access)"; the web-fetch agent may still fail where `curl` works.
- Textbook chapters: download by Drive file ID only (`studio-hq/knowledge/anesthesia/scripts/fetch.md`).
