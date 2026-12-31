@./AGENTS.md

## Gemini-only notes

Every rule is in `AGENTS.md` (imported above; if the import does not load, open and read it in full before anything
else). It wins if the two disagree. This file holds only Gemini CLI mechanics.

- After a model switch, read `ops/BATON.md` first, then follow `ops/guides/MULTI-MODEL.md` "Picking up".
- Commit messages: say what changed and why; never put a model identifier in a commit message, code comment or
  document. Add an attribution trailer only if the owner asks for one.
- Do not save project rules or state in Gemini's own memory (`/memory add`): the next model cannot read it. Write
  them into `ops/HANDOFF.md`, `ops/LEDGER.md` or `ops/DECISIONS.md`.
- Textbook chapters: the Drive file IDs are in a private list (`ops/knowledge/anesthesia/scripts/fetch.md`); download only the
  chapter a row needs into a scratch folder outside the repository, never commit them.
