# Empty, loading, error and offline states (B-20), 11 December 2026

**Method.** `node scripts/states-audit.js expo/dist --json out.json --shots dir` on the web export with the B-20d
changes (Expo SDK 58). Each of 36 routes (every route in `expo/app`, with a real id where one is needed and a missing id
for case, file, plan and checklist pages) is opened twice at 393 × 852: on a clean phone (every store empty) and with
all 24 `gas:*` store keys set to the text `{not json`, which `services/store.ts` must report and never overwrite. The
script records page errors, the empty-state text shown and whether the storage notice (B-20a) is shown.
Synthetic: no case data is written. Screenshots of the damaged state for the screens that read cases or lists:
`ops/audits/shots/b20d/`.

**Result.** 72 page loads, 0 page errors. With damaged storage the notice shows on all 11 screens that read cases or
lists, and none of them says the data is empty or "no longer saved". Before B-20d, 4 screens said "Nothing planned",
"No cases planned yet", "No lists yet" or "No cases recorded yet" over unreadable data, 4 said "This case is no longer
saved", and only Today and Log showed the notice (B-20a).

| Route | Page errors (clean / damaged) | Empty text, clean phone | Empty text, damaged | Storage notice, damaged |
|---|---|---|---|---|
| `/today` | 0 / 0 | belong here | — | yes |
| `/today/about` | 0 / 0 | — | — | — |
| `/plan` | 0 / 0 | — | — | — |
| `/or` | 0 / 0 | — | — | — |
| `/or/tools` | 0 / 0 | — | — | — |
| `/or/block-checklist` | 0 / 0 | — | — | — |
| `/or/crisis/malignant-hyperthermia` | 0 / 0 | — | — | — |
| `/log` | 0 / 0 | No cases recorded yet | — | yes |
| `/log/new-case` | 0 / 0 | — | — | yes |
| `/log/rotations` | 0 / 0 | — | — | — |
| `/library` | 0 / 0 | — | — | — |
| `/library/setup-lap-chole` | 0 / 0 | — | — | — |
| `/library/drug-1` | 0 / 0 | — | — | — |
| `/tool/apfel` | 0 / 0 | — | — | — |
| `/case/new` | 0 / 0 | — | — | — |
| `/case/missing-case` | 0 / 0 | — | — | yes |
| `/file/missing-case` | 0 / 0 | — | — | yes |
| `/case-plan` | 0 / 0 | — | — | yes |
| `/paste-plan` | 0 / 0 | — | — | — |
| `/pre-chart` | 0 / 0 | — | — | — |
| `/board` | 0 / 0 | Nothing planned | — | yes |
| `/weekly-review` | 0 / 0 | No cases planned yet | — | yes |
| `/my-checklists` | 0 / 0 | No lists yet | — | yes |
| `/my-checklists/missing-list` | 0 / 0 | — | — | yes |
| `/account` | 0 / 0 | — | — | — |
| `/airway-assessment` | 0 / 0 | — | — | — |
| `/pediatric-setup` | 0 / 0 | — | — | — |
| `/preflight` | 0 / 0 | — | — | — |
| `/new-case` | 0 / 0 | — | — | yes |
| `/appstore/calculators` | 0 / 0 | — | — | — |
| `/appstore/pediatric` | 0 / 0 | — | — | — |
| `/appstore/airway` | 0 / 0 | — | — | — |
| `/appstore/references` | 0 / 0 | — | — | — |
| `/appstore/crisis` | 0 / 0 | — | — | — |
| `/appstore/crisis/malignant-hyperthermia` | 0 / 0 | — | — | — |
| `/no-such-page` | 0 / 0 | not found | not found | — |

**Loading.** Empty messages wait for their store's `loaded` flag (B-20b, six screens); the four case and checklist
pages already showed "Loading…". The web preview reads storage too fast to show a loading state, so the flash itself
was not seen; TestFlight row 215.

**Offline.** Sign-in says "No connection. Everything on this phone still works" (C-06); the case builder waits on the
case and retries (E-25); the ACGME tab shows plain words and Try again (B-20c, TestFlight row 216). Sync (C-10) is not
built yet. The web preview has no ACGME web view, so its offline state was not seen here.

**Not covered.** The v1 App Store screens (`/appstore/*`) keep their own states (D-12; none reads a Gas 2.0 store);
the reference, library and tool pages read bundled content, not storage, and show no empty state.
