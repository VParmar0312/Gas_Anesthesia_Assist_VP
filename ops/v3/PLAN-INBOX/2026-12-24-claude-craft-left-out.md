# Ideas the craft program considered and left out of 2.0: filed by Claude, 24 Dec 2026

Status: new
Read before writing: `ops/prompts/CRAFT-PROGRAM.md` (approved, D-123), its 33 review reports in
`ops/audits/2026-12-24-craft-review/`, DECISIONS through D-123.

**What this is.** The craft program's §2 ends with a paragraph "Considered and left out". Session C0a files each idea
here with its reason, as the plan asks, so the next planning session (2.1 or 3.0) starts from them. Nothing here is
approved and nothing here is a ledger row. The reason is the one written in the plan, a review report or a recorded
decision; where none is written, the table says so and gives no guess. A read-only agent found the places; the lead
checked the plan lines.

Report names below are files in `ops/audits/2026-12-24-craft-review/`; "plan" is `ops/prompts/CRAFT-PROGRAM.md`.

## Themes (each one a candidate for a later plan)

### T1. Crisis pages beyond speed and layout

- Problem: the reviews proposed more for crisis pages than the owner's answer allows ("Speed and layout", plan §1).
- Outcome, items and size: not planned. Each item needs an owner decision, and most need an attending first.

| Idea | Proposed in | Why it is not in 2.0 | Where the reason is written |
|---|---|---|---|
| One confirmed weight per crisis event with computed doses; any stored helper value on a crisis page | `audit-or-crisis-tools.md:509`, `research-anesthesia-apps.md:181` | `ops/REGULATORY.md:55` keeps patient-specific doses off crisis screens, and D-108 keeps patient values in memory only and never on a crisis page | plan line 131 and unit C9.5; `verify-or-crisis-tools.md:81`; D-108 |
| A crisis summary written into a case's notes | `verify-or-crisis-tools.md:120` | No reason is written in the plan, the reports or the decisions. The plan only says the summary offered after End is held in memory (unit C9.5) | none found |
| Cautions moved beside crisis steps; a worded "Next" marker | `research-clinical-human-factors.md:143` and `:161` | Changed ordering of clinical statements is a correction and out of scope; both are asked at the Build A pause after an attending's look, default neither | plan line 132, §3.5 item 4, §9 pause list |
| A crisis Live Activity, reader view, practice mode, read-aloud | `audit-or-crisis-tools.md:517`, `research-clinical-human-factors.md:151` and `:204`, `native-system.md:228` | A protocol name on the Lock Screen needs its own threat-model row and an owner answer; reader view and practice mode are new features outside the short list; read-aloud risks a mispronounced dose | `verify-or-crisis-tools.md:83`, `native-system.md:241`; plan §1 (crisis answer) |
| Any alerting clock | `cross-features.md:272`, `native-widgets.md:367`, `native-system.md:517` | D-05: no directive output on a time-critical screen. The plan's clocks are silent and never a prompt | D-05; plan units C5.4 and C11 |
| Emergency procedure cards beside the crisis list (K-17) | `cross-features.md:270` | Row K-17 was moved to 3.0-2 by D-59; the report builds it only on the owner's yes, default no change | D-59; `cross-features.md:383` |

### T2. Features outside the short list

| Idea | Proposed in | Why it is not in 2.0 | Where the reason is written |
|---|---|---|---|
| An Anticoagulation chooser by block type | `research-anesthesia-apps.md:204` | Gas holds no interval per block type: the table has hold, restart, lab and notes per agent | plan line 133 and unit C8.7 |
| Siri free-text logging, Repeat-last and count intents (B-29d, e, g) | `cross-features.md:246`, `native-system.md:82` | D-39 stays for 2.1 with the storage rules of `ops/design/SIRI.md`; the 2.0 shortcuts carry an intent name and an id, never text | plan line 134, §4 (`expo-app-intents` row), unit C11.3 |
| Feature tips beyond the one Scan Text tip | `native-system.md:448`, `research-award-level-craft.md:115` | Row Y-19 (first-use tips) was cut by D-59: a screen that needs a tip is redesigned or given an empty state | D-59; `verify-today-capture.md:52` |
| A case arc on setup pages | `cross-content-visuals.md:300` | Written only for its pictogram half: original art waits on artwork and a clinician's look. No reason is written for the five-stop strip itself; unit C8.5 adds nothing above the fold of a setup page | `cross-content-visuals.md:358`; plan unit C8.5 |
| Learned templates | `cross-features.md:266` | No reason is written in the plan, the reports or the decisions; the plan leaves it off the short list | none found |
| "From this case" | `cross-features.md:267` | Row K-22 was moved to 3.0-2 by D-59; the report keeps it out unless the owner names it | D-59; `cross-features.md:382` |
| A class comparison page | `cross-content-visuals.md:173` (proposal 4) | The report's own default: build the table component for existing pages and hold the Compare page until it is named as a feature. Note: the plan's C8.3 spec pointer reads "cross-content-visuals 1 to 4"; proposal 4's page is not built (row T-C8.3 says so) | `cross-content-visuals.md:402`; plan §2 |
| A coverage map drawn by Gas | `cross-content-visuals.md:254` (proposal 12) | It needs original artwork and a clinician's look at the body outline. Note: the plan's C8.4 spec pointer reads "cross-content-visuals 6, 12"; proposal 12 is not built (row T-C8.4 says so) | `cross-content-visuals.md:358` and `:400`; plan §2 |
| Any streak | no report proposes one; raised as a thing to avoid | A streak punishes vacation, ICU months and post-call days; design rule 16: words about progress never punish | plan §3.6 rule 16, unit C10.6; `research-logging-progress-ux.md:208` |
| Accounts and sync | `cross-features.md:256` | Waits on what a build session cannot produce: an email provider set up by the owner and an independent review of key recovery | `cross-features.md:306` |
| Reconciliation against the ACGME list | `cross-features.md:255` | Needs the live ACGME form verified first (D-31) and a consenting resident (D-73) | `cross-features.md:306` |

### T3. Platform reach

| Idea | Proposed in | Why it is not in 2.0 | Where the reason is written |
|---|---|---|---|
| Control Center controls | `native-widgets.md:416`, `research-apple-platform-design.md:397` | No library offers them: hand-written Swift in a second extension with its own App ID, for little gain over App Shortcuts | `native-widgets.md:416`; `native-verify-widgets.md:69` |
| An Apple Watch app | `native-system.md:507` | A separate watch target in SwiftUI whose EAS signing is little tested; the Live Activity already reaches a paired Watch | `native-system.md:509` |
| iPad as a listed device | `native-system.md:503` | A listing decision that needs a two-column layout and iPad screenshots and is hard to withdraw (the report marks this not verified) | `native-system.md:503` |
| Skia, Lottie, Rive | `native-materials.md:301`, `native-motion.md:170` | SVG with the motion kit covers 2.0 and the Skia package is mid-rename; Lottie and Rive need authored files and tend to loop | plan §4 "Not adopted" |
| Background calendar refresh | `native-system.md:398` | D-63: it needs a background-task module, approved for 3.0-1 with the rest of the feed (row K-41) | D-63 |
| Complete Data Protection | `native-system.md:335` | A launch while the phone is locked (a notification action, a widget) could fail to read the case store, and a Lock Screen widget would go blank | plan line 139 and the C11 rule; `native-verify-system.md:87` |

## Not doing, and why

Everything above, for 2.0. The craft program's stop lines also send any unit that is not built by the end of feature
work to 2.1 with its row; those are ledger rows (Phase T), not entries here.

## Questions for the owner

None new. Two of the ideas already have a question waiting at the Build A pause (cautions beside steps and a worded
"Next" marker; plan §9), with the default "neither".
