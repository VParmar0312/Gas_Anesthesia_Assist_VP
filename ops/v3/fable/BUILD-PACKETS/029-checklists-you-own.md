# Packet 029 · Checklists you own: create, edit, save versions, use them on a case

| | |
|---|---|
| **Phase** | 2.0 core (rows S-046 to S-048, default of GAS2-CL-1); 2.x and 3.0 extras (K-44, K-08) |
| **Size** | M (2 sessions) for the core |
| **Recommended model tier** | Sonnet-class; Opus-class for the version merge in §2 |
| **Ledger rows** | S-046, S-047, S-048 (2.0); K-44 (2.x); K-08 sharing (3.0-3, exists) |

## Goal
A resident treats checklists like their own notes: start one from nothing or from a setup page, rename it, reorder and
collapse its phases, tick through it on a case, change it on the case and choose whether that change was "this case
only" or "my version from now on", and keep versions per setup and per attending.

## Why
Owner feedback on the TestFlight build, run 136 (13 Dec 2026): "there isn't really a way for me to save, edit my
checklists, create my own, and overall interact with them in a more useful way with collapsing, creating templates."
What exists today (M-13, M-14, W-03): copy a setup checklist into My checklists, import pasted text, tick, add and
remove items, untick all, delete; a case can add one of your lists. Missing: a blank new list, rename, reorder,
collapse, duplicate, saving a case's edited checklist back, versions, and a way to find all of it (My checklists sits
under Plan, behind a subtle button since S-006).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md, ops/v3/fable/04-DESIGN-SYSTEM.md §3 (roles), §5 (sheets, sections)
- expo/content/myChecklists.ts, expo/app/my-checklists/index.tsx, expo/app/my-checklists/[id].tsx
- expo/content/caseWorkspace.ts (`addMyChecklist`, case checklist items), expo/features/case/* (case page sections)
- expo/tests/my-checklists.test.ts, expo/content/workspaceBackup.ts (backups carry My checklists, W-16)

## Spec

### 1. Own lists (S-046)
- **New checklist** (blank): title, then add items by typing one per line; phases optional ("Before", "Induction", …).
- **Rename**, **duplicate**, **delete with Undo** (toast), **reorder** items and phases (drag on the phone; Move up /
  Move down buttons for VoiceOver and the web), **collapse** each phase (remembered per list), **untick all**.
- Each list shows "Last used on a case <date>" and how many cases used it.
- My checklists becomes one entry everywhere a checklist is chosen: Plan (top row), the case page's checklist section
  ("Use one of mine"), and Library setup pages ("Make it mine" = copy).
- Limits stay: `MAX_ITEMS` 200, `MAX_TEXT` 300; every typed line goes through the de-identifier (as import does).

### 2. Versions (S-047)
- A list made from a setup page remembers its source and the source's content hash. When Gas's setup checklist changes
  in an update, the list shows "Gas updated this setup: see what changed" and a side-by-side diff; the resident takes
  lines one at a time. Never overwrite the resident's text silently.
- **Versions per attending or site**: a list can have named variants ("Dr A", "Main OR"); the case picks the variant
  that matches its attending or site, else the default. Names are staff, not patients; same private-field rules as
  the case.
- **Save as mine** from a case: after editing a case's checklist, one action saves it as a new list or as a new
  version of the list it came from.

### 3. Edit on the case (S-048)
- On the case page, a checklist line can be added, edited, removed or moved in place (long press opens the actions).
- Every edit on a case asks once per case, in one line: "Only this case" (default) or "Also update <list name>".
- Ticks always belong to the case, never to the list (a list is a template; ticking on a case never changes it).

### 4. Later (not 2.0)
- **K-44 (2.x):** suggest a variant from the attending card (packet 015): "Dr A usually adds a TAP block: add it to your
  list?" Proposal only, saved on a tap (F-09a).
- **K-08 (3.0-3):** send a list to a co-resident; no patient facts travel; end-to-end encrypted.

## Files to create or change
- expo/content/myChecklists.ts (rename, duplicate, reorder, collapse state, versions, source hash and diff)
- expo/app/my-checklists/index.tsx, [id].tsx; a new-list sheet; case page checklist section
- expo/tests/my-checklists.test.ts (extend), expo/tests/checklist-versions.test.ts (new)

## Acceptance tests and evidence required
- New list from nothing to first tick in ≤ 4 taps plus typing (flow audit); rename, reorder, collapse, duplicate and
  delete-with-Undo each covered by a unit test and one browser flow.
- A case edit with "Only this case" leaves the list byte-identical (test); "Also update" changes only that list.
- A changed Gas setup produces a diff and never changes the resident's list until they take a line (test).
- Backup and restore keep lists, versions and collapse state (extends the W-16 test).
- Typed text with a synthetic MRN is refused or cleaned (test). No clinical wording in Gas's own setup content changes.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; surface budget for
  `/my-checklists` measured before and after; accessibility and contrast audits on the changed screens.

## Decisions it must respect
- D-07 (no PHI), D-12 (v1 content unchanged), D-52 (Gas's adopted views stay as written),
  D-61 (budgets count the tab bar), D-60 FR4 (categories by icon, not colour)
- No new dependency: drag to reorder uses the gesture handler already installed, else Move up / Move down only

## Issues found
None yet.
