# Information architecture: a resident's day

**Row:** B-07. **Written:** 29 November 2026. **Feeds:** B-16 (navigation shell), B-17 (Today), B-27 (re-skin), D, E,
H, M. **Must hold:** D-12 (every v1.0.0 output stays reachable), D-13 (background ACGME tab), D-18 (seamless logging,
glove and voice use), iOS tab bars hold at most five items.

## 1. The day this is built around

| When | What the resident is doing | What Gas must make effortless |
|---|---|---|
| Evening before | Gets tomorrow's cases, texts the plan to the attending, reads up | Paste or dictate the plan → ACGME draft, to-do, preparation page, attending preferences (E, F) |
| Morning, before the room | Checks the room, drugs, airway kit | Case checklist (MS MAIDS), pre-filled calculators, case setup (M) |
| In the OR | Gloved hands, interruptions, occasionally a crisis | Crisis protocol in two taps from anywhere, large targets, voice |
| After each case | 10 seconds between tasks | Confirm the drafted log, tap Submit; filed after read-back (D-13) |
| Any time | Reading, studying, looking something up | Library, search, regional atlas, guidelines with evidence levels |
| Weekly | "Am I on pace?" | Progress against the ACGME minimums with pace (D-16) |

## 2. Tabs

Five tabs, ordered by the day. The labels are verbs or times a tired resident reads at a glance.

| Tab | Label | Holds | Replaces (today) |
|---|---|---|---|
| 1 | **Today** | Today's and tomorrow's cases, unfiled count, pace hint, search, "Log a case" | Home |
| 2 | **Plan** | Paste or dictate a plan, OR-board import, a preparation page per case, attending and institution profiles | Prepare |
| 3 | **OR** | Crisis protocols first, then the current case's preparation page, calculators (pre-filled when a case is open), airway and pediatric sizing | Crisis, Tools |
| 4 | **Log** | Cases (drafts, ready, filed), the background ACGME tab and filing, reconciliation, progress against minimums, export | Cases (hidden today) |
| 5 | **Library** | Drugs (all 67 v1 monographs plus reconciled cards), case setups, regional atlas, guidelines, references, labs | Library |

Crisis keeps two-tap reach from anywhere (OR tab → protocol), the same count as the v1.0.0 Crisis tab, and adds a
voice command ("open malignant hyperthermia") and a search hit at the top for any crisis name.

## 3. Cross-cutting

| Element | Where | Rule |
|---|---|---|
| Search (B-30) | Top of Today and Library; pull down on any tab | Drugs, tools, cases, setups, blocks, crisis; typo-tolerant; voice |
| Voice (B-29) | A microphone button in the tab bar's trailing edge of OR and Log | On-device speech; commands map to routes and fields |
| Glove mode (B-28) | Settings, and a quick switch on OR | Targets ≥ 60 pt, steppers instead of sliders |
| Updated badge (B-32) and evidence level (N-08) | Every entry and list row | Word, icon and colour together |
| Settings (B-19) | Avatar button on Today | Appearance, units, input style, lock, data and privacy, sources, about |

## 4. Tap budgets (measured in L-04)

| Task | From | Budget |
|---|---|---|
| Open a crisis protocol | Any screen | 2 taps, or one voice command |
| Log a routine case from one of the resident's own templates or the last case | Today | 2 taps, ≤ 10 s |
| Log a routine case from a built-in starter (D-121: it asks for the ASA class and age) | Today | 5 taps |
| File a drafted case on ACGME | Log | 2 taps (open, Submit) after the match card shows "All N match" |
| Open the preparation page for the next case | Today | 1 tap |
| Pediatric sizing for a weight | Any screen | 2 taps (OR → Pediatric) plus the weight |

## 5. Route map (B-16 implements; old routes redirect)

| Current route | New home | Note |
|---|---|---|
| `/(tabs)/home` | `/(tabs)/today` | Redirect |
| `/(tabs)/prepare` | `/(tabs)/plan` | Redirect |
| `/(tabs)/tools`, `/tool/[id]` | `/(tabs)/or/tools`, `/tool/[id]` | `tool/[id]` stays as the deep link |
| `/(tabs)/crisis`, `/(tabs)/crisis/[protocolId]` | `/(tabs)/or/crisis/…` | Redirect; protocol IDs unchanged |
| `/(tabs)/cases`, `/new-case` | `/(tabs)/log`, `/(tabs)/log/new` | Redirect |
| `/(tabs)/library`, `/library/[id]` | `/(tabs)/library`, `/library/[id]` | Unchanged |
| `/appstore/*` (v1.0.0 screens) | Reached from OR (calculators, pediatric, airway, crisis) and Library (references) | Routes kept as they are until B-27 re-skins each one |
| `/pediatric-setup`, `/airway-assessment`, `/preflight` | OR → current case | Redirect |
| `gas-anesthesia://` and `rork-app://` links | Same targets | Both schemes kept (ADR-004 §5) |

## 6. What is not decided here

- The exact Today layout (B-17) and the preparation page layout (E-30) get their own rows and screenshots (B-21).
- Program-director screens (Phase I) are a separate web dashboard, not tabs in the resident app.
- Whether students on rotation see Log (no ACGME account) is settled in onboarding (B-18): Log shows a personal log only.
