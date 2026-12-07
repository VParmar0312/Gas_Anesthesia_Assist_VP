# Plugin audit: the prompt (Phase P)

**Rows:** P-02 (this run) and P-03–P-09 (its findings). **Written:** 7 December 2026 at the owner's request.
**Run it** once, as a plan session, after the owner has added the studio's plugins on claude.ai (P-01, studio-hq
HQ-11). It changes no app code. Its output is measured findings and new ledger rows, which the ordinary build prompt
(`ops/NEXT-SESSION-PROMPT.md`) then works through.

## Session set-up

- **Repositories:** `VParmar0312/Gas_Anesthesia_Assist_VP` and `VParmar0312/studio-hq` (the second holds the
  standards, the plugin list and the owner queue).
- **Environment:** "Anesthesia studio (research access)" if a row needs Apple or Expo documentation hosts; the
  Default environment is enough otherwise.
- **Model and effort:** a normal build-session setting is enough; this is reading and measuring, not a large build.
- **Mac:** not needed. P-05 is a design check; Swift is written in B-29c on a Mac or with the Mac attached.

## The prompt

```text
You are running the one-time plugin audit for Gas 2.0 ("Gas: Anesthesia Companion"), the Expo / React Native
anesthesia app in VParmar0312/Gas_Anesthesia_Assist_VP (app in expo/). studio-hq is attached too. This is a PLAN
session (studio rules §8): measure, read and write findings and ledger rows; do not change app code.

0. START
Follow AGENTS.md Part 2 §1 (read AGENTS.md, ops/HANDOFF.md, ops/LEDGER.md, ops/DECISIONS.md; sync; branch from main
per D-33; run the HANDOFF §3 starting checks; print the ledger summary). Read studio-hq standards/CLAUDE-PLUGINS.md.
Then check P-01: list your available skills. You should see, among others: expo's skills (expo-upgrade,
eas-workflows, expo-dev-client), react-native-best-practices, react-navigation, upgrading-react-native,
app-intents, widgets, swiftui-pro, swift-concurrency-pro, supabase-postgres-best-practices, deepeval, and the
Security Guidance hooks. Mark P-01 done with the list as evidence, or, if they are missing, say so in one line,
leave P-01 blocked, and still do every row whose skill is present. Do not install plugins yourself.

1. RULES FOR USING SKILLS
- A skill is expert advice, not a source and not an owner decision. If a skill's advice conflicts with
  ops/DECISIONS.md (for example D-12 nothing withheld, D-13 ACGME filing, D-07 no PHI, D-03 free), the decision wins;
  note the conflict in the row.
- Clinical content is out of scope for this audit. No skill changes a dose, threshold or clinical statement.
- Measure before you recommend. Every performance claim has a number from this repo (bundle bytes, test counts,
  seconds), taken with a command you show.
- Skills with MCP servers (expo, supabase, Cloudflare, context7) reach outside services: send them nothing from the
  app's data, fixtures or screenshots that is not synthetic, and never connect a live Supabase project (C-02 is the
  owner's).

2. WORK THE ROWS (ops/LEDGER.md Phase P), in this order
P-03 Expo: with the expo plugin's upgrade and EAS skills, write the SDK 54 -> current upgrade path for B-06a (one SDK
     step per commit; list the breaking changes that touch expo/app, expo-router 6, our config plugins and the
     25 npm audit findings), and the EAS workflow for B-03b. Add the steps as B-06a sub-rows.
P-04 Performance: record a baseline first (npx expo export --platform web and ios bundle sizes; heaviest modules;
     the Plan and Log tabs' list rendering; anything else the Callstack skill says to measure that runs in this
     container). Then list fixes with expected gain. Each fix becomes a B row whose notes hold the before number.
P-05 Siri native design: check ops/design/SIRI.md and row B-29c against the app-intents, swift-concurrency-pro and
     swiftui-pro skills (intent and parameter shape, AppShortcutsProvider phrases, App Group hand-off, Swift 6
     concurrency, AppIntentsTesting). Edit SIRI.md where the design should change; split B-29c into sub-rows.
P-06 Widgets: with the widgets skill, write a short memo per idea for K-01 (today's cases widget; nothing that could
     identify a patient on the lock screen, D-07) and K-03 (case timer Live Activity): what it shows, effort, privacy,
     ICE score. Rank them in Phase K.
P-07 Security: let the Security Guidance hooks run on this session's edits, and review by hand the de-identifier
     (E-02, E-03), the ACGME web view and read-back (D-13, D-50), local storage keys, and the planned Claude proxy
     (phase C, ops/guides/CLAUDE-INTEGRATION.md) against ops/THREAT-MODEL.md. Each finding becomes an L row with a
     severity. Fix nothing in this session; a critical finding is reported first in the final message.
P-08 Supabase: with the supabase plugin's Postgres best-practices skill, review the schema in ops/adr/ADR-003 §4:
     row-level security on every table, policies per role (resident, program director), indexes, migration order.
     Write the corrections into ADR-003 (marked as review notes) and C-03 sub-rows.
P-09 LLM evaluation: compare npm run eval:plans and the spoken-case and plan golden sets with what the deepeval
     skills offer (metrics, datasets, regression gates). Write ops/adr/ADR-00N-llm-eval.md: adopt, adapt or keep,
     with the reason. D-09 stands either way.
Every new idea becomes a row the same session (D-19). Mark each P row done with its evidence (file, commit,
measurement) via python3 scripts/ledger.py done.

3. END (AGENTS.md Part 2 §3)
Run the HANDOFF §3 checks (they must still pass: no app code changed); update the ledger, ops/HANDOFF.md (add a
"Plugins" line to §2 naming which skills helped and which did not), ops/OWNER-REVIEW.md; commit and push; update
studio-hq PORTFOLIO.md and OWNER-QUEUE.md. Final message: ledger totals per phase; the findings by row with their
numbers; rows added, by phase; anything critical from P-07; skills that were missing or unhelpful (so the owner can
remove them from the account); build advice (D-45: none needed, no app change); the next row.
```

## After the audit

The rows it adds are worked by the ordinary build prompt. If a skill proved useless for Gas, the owner can turn it
off on claude.ai; record that in studio-hq `standards/CLAUDE-PLUGINS.md` §3.
