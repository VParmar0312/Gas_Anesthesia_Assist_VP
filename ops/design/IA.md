# A resident's day, and what must be close at hand

Section numbers are kept: code comments name them. Which routes exist and where the old ones lead: `expo/content/routes.ts`.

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

Today, Plan, OR, Log, Library: five, in the order of the day, and iOS holds no more. Crisis is two taps from anywhere (OR, then the
protocol), and a crisis name is the first hit in search. Every v1.0.0 output stays reachable (D-12).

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

## 6. Students

A student has no ACGME account, so Log shows a personal log: no filing, no minimums, no pace. The program director's side is a web
page of its own (`ops/LATER.md`, stage 3.0-4), never a tab.

## 7. Who opens Gas (from the case workspace note)

Asked once, changed in Preferences; a choice sets what comes first and hides nothing.

| User | Wants | Comes first |
|---|---|---|
| Logger | cases logged in seconds, on pace | Today |
| Planner | tomorrow's cases ready | Plan |
| Power user | everything | Today; In-depth one tap away |
| Learner | to read and understand | the Library, In-depth |

One case is one record from the first detail to filed. Any input starts it, every later one adds to it, shows what it added and can be undone;
nothing typed or ticked is overwritten, and an ACGME field is asked, never guessed.
