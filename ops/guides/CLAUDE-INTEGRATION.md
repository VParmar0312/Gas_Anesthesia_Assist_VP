# Adding Claude to Gas: step by step

**For:** the owner. **Written:** 7 December 2026 (74th run). **Rows:** C-02, C-14–C-16, C-22–C-25, C-27, C-28, E-10
onward. **Decisions:** D-07 (de-identify on the phone first), D-15 (Supabase), D-16 (Claude), D-21 (budgets), D-51
(how the AI appears to users). **Design:** `ops/adr/ADR-005-ai-features-budget.md`.

## How it fits together

```
iPhone (Gas)                       Supabase (your backend)                  Anthropic
-----------------------------      -----------------------------------      ---------------
text pasted or dictated            Edge Function "llm" (the proxy):         Claude models
  → de-identified ON the phone  →    checks the user is signed in       →   (Haiku, Sonnet,
  → app asks for a TASK              re-checks for identifiers              Opus 5.5)
    ("structure this plan")          picks the model for the task
                                     adds Gas's instructions + content
  ← fields, checklist, to-do    ←    validates the answer's shape       ←
                                     counts tokens and dollars per user
```

- **The key never touches the phone or the repository.** It lives only in Supabase's secret store; the app talks to
  your proxy, and only the proxy talks to Anthropic.
- **The app asks for tasks, not models.** The proxy's table (C-23) decides which model does each task, so you can
  switch models or prompts without an App Store release.
- **Nothing identifying leaves the phone** (D-07): the on-device de-identifier runs first, and the proxy checks again.

## Part 1. Accounts (you, once; about 45 minutes)

Checked against Anthropic's and Supabase's documentation on 9 December 2026 (94th run). Screens move; if a menu name
differs, the page addresses below still work.

**1. Claude Console (Anthropic; GAS2-20, C-24)**
1. Go to https://platform.claude.com (the Console's address in Anthropic's current documentation) and sign in
   with the account that will own Gas's API use. Turn on two-factor authentication.
2. **Organization.** One Console organization holds Gas. Zero data retention (step 7) is switched on for a whole
   organization, not a workspace, so keep unrelated projects in a different organization.
3. **Workspaces** (Settings → Workspaces, platform.claude.com/settings/workspaces → Create workspace): two, named
   **gas-dev** (sessions' tests and the golden sets) and **gas-prod** (real users). If you already made one "Gas"
   workspace, rename it to gas-prod or gas-dev and create the other.
4. **Money.** Settings → Billing: add a card and buy prepaid credit. $25–50 is plenty to start (the dev budget is $50 a
   month); turn on auto-reload only when users arrive. A new organization starts in the Start tier, whose monthly cap
   is $500; it rises as you spend.
5. **Spend limits** (Spend limits, platform.claude.com/spending/spend-limits → Workspace limits → pick the workspace →
   Set limit): gas-dev $50 a month; gas-prod $100 a month to start (D-21: $5–15 per active user a month; raise it as
   users arrive). Add an email notification at 80% for each.
6. **API keys** (API keys page, with the workspace selected): create one key in gas-dev named `gas-dev-proxy` and, when
   you go live, one in gas-prod named `gas-prod-proxy`. A key is shown once: put it in your password manager. Never
   paste a key into a chat, an email, a GitHub issue, a file in the repository or the app.
7. **Zero data retention:** contact Anthropic's sales team (from the Console's help menu or the sales page) and ask
   for ZDR on the Gas organization: a free clinical education and case-logging app that sends only text
   de-identified on the device. A HIPAA business associate agreement is not needed, because no PHI is sent (D-07);
   mention that you may want one later. If ZDR is not offered, write the standard terms into C-16; the design works
   either way.

**2. Supabase (C-02; D-15)**
1. Go to https://supabase.com/dashboard, sign in, turn on two-factor authentication (Account → Security).
2. **Organization:** one free organization named Gas is enough for now.
3. **Projects:** New project → **gas-dev**, then **gas-prod**. Region: East US (North Virginia). Generate a strong
   database password and keep it in your password manager (sessions do not need it).
4. **Keys:** each project's Connect dialog (or Project Settings → API Keys) shows a **publishable key**
   (`sb_publishable_…`) and a **secret key** (`sb_secret_…`). Use these, not the older `anon` and `service_role` keys,
   which Supabase is retiring in early 2027. The publishable key and the Project URL are public: they go into the app.
   The secret key never leaves Supabase.
5. **Sign-in:** Authentication → Sign In / Providers → Email: on, with email one-time codes. Sign in with Apple comes
   with C-05.
6. **The Anthropic key, inside Supabase:** Edge Functions → Secrets (in gas-dev): Name `ANTHROPIC_API_KEY`, Value the
   gas-dev key → Save. Later, the same in gas-prod with the gas-prod key. The proxy (C-14) reads it there; nothing else
   ever sees it.

## Part 2. What to send to a session (you; 5 minutes)

**In chat (these are not secrets):**
- "Anthropic done": the workspace names, the spend limits you set, and whether ZDR was requested or granted.
- For each Supabase project: the **project ref** (the word in its URL, `https://<ref>.supabase.co`), the **Project
  URL** and the **publishable key**.

**Through the session's secure credential form (never in chat):** ask the session to open it; you paste the value
into the form, and the session never sees it.
- **Anthropic gas-dev key, for host `api.anthropic.com`.** Lets sessions run the golden test sets and measure accuracy
  and cost (E-26, E-31) before any AI feature is on. Never the gas-prod key.
- **Supabase personal access token, for host `api.supabase.com`** (Account → Access Tokens → Generate new token, named
  `claude-sessions`). Lets sessions create tables, deploy the proxy and check logs on gas-dev. It reaches every project
  in your Supabase account, so revoke it any time on that page; if you would rather keep prod changes to yourself,
  deploy to gas-prod from your Mac (Part 4).

The form stores each value on the cloud environment, which sends it only to that host. Both keys can be revoked and
replaced at any time without a code change.

**Optional, on your Mac** (only if you deploy yourself): `brew install supabase/tap/supabase`, then `supabase login`.

## Part 3. What sessions build (no action from you)

In this order, each with tests (ledger rows):

| Row | What |
|---|---|
| C-14 | `supabase/functions/llm/`: the proxy. Signed-in users only; size and rate limits; identifier re-check (refuses if one slips through); calls the Messages API with structured outputs; never logs request text (C-15) |
| C-23 | Task → model table on the server (ADR-005 §3: Haiku 5.5 for short extraction, Sonnet 5.5 for plans and checklists, Opus 5.5 when a check fails twice) |
| C-25 | Prompt caching for Gas's shared instructions and content, measured |
| C-22 | Per-user monthly meter: tokens and dollars; at the ceiling the app keeps working with its on-device rules |
| E-10 onward | Each feature as a task: structure a pasted plan, clean a dictation, build the case to-do, plan note, attending-preference update, clarifying questions; each with a golden test set and measured accuracy before it is switched on (D-09) |
| C-27, C-28 | This guide; how the AI appears in the app (below) |

The app side is one small client (`services/ai.ts`) that sends a task and de-identified text to the proxy, and falls
back to the on-device rules offline or when the proxy is unavailable.

## Part 4. Deploy and connect the app (you; 15 minutes)

1. Deploy the proxy (after C-14 lands on `main`). A session with the access token from Part 2 does this for gas-dev;
   from your Mac:

```bash
supabase functions deploy llm --project-ref <gas-dev ref>
```

2. Give the app the project's public URL and publishable key through EAS (public values, not secrets):

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value <gas-dev Project URL> --environment development --visibility plaintext
```

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value <gas-dev publishable key> --environment development --visibility plaintext
```

   Repeat for `preview` and `production` with the gas-prod values when you go live.
3. Build a development or TestFlight build (`ops/guides/TESTFLIGHT-LOOP.md`), sign in with your email code, and try
   Plan → Paste a plan with a synthetic plan.
4. A session then runs the golden sets through the proxy and records accuracy and cost per plan (E-26, E-31) before
   any AI feature is on for users.

## Part 5. How the AI appears to users (D-51)

Your aim: users feel the app is smart — nudges, cleaned dictations, plans turned into checklists — without the
interface being about a model. That is how it is built:

- **No model or vendor names in the everyday screens.** Results look like Gas's own: a filled field, a new checklist
  item, a suggestion chip. Each AI-made item carries a small, consistent **"Suggested"** marker until the resident
  accepts or edits it.
- **Still honest, because the rules require it.** Apple's App Review Guidelines (5.1.2) require apps to disclose when
  personal data goes to a third party, and Anthropic's usage policy asks that users of AI in high-risk areas such as
  healthcare know AI is involved and that a qualified person reviews outputs. So: the one-time consent screen for each
  AI feature (already built: `content/aiConsent.ts`) says in plain words that Gas uses an AI service to do the task
  and that only de-identified text is sent; the privacy policy names Anthropic as the processor (C-19); the "About this
  result" sheet (E-23) is one tap away for anyone who wants the details. Check the current text of both policies
  before launch; they change.
- **The resident stays in charge:** nothing AI-made is saved, logged or filed until the resident accepts it (D-13,
  E-27).

## Costs to expect

ADR-005 §4 estimates the per-user cost; the server meter (C-22) enforces D-21. Prompt caching (C-25) cuts most of the
repeated input cost. The Console's usage page and the spend limits are your safety net.

## Checklist

- [ ] Anthropic: organization, 2FA, gas-dev and gas-prod workspaces, credit bought, spend limits, keys in your
      password manager, zero-data-retention request sent (GAS2-20)
- [ ] Supabase: gas-dev and gas-prod projects, 2FA, Email one-time codes on (C-02)
- [ ] `ANTHROPIC_API_KEY` saved in gas-dev's Edge Function secrets
- [ ] Sent in chat: workspace names, limits, ZDR status; each project's ref, URL and publishable key
- [ ] Through the credential form: the gas-dev Anthropic key (api.anthropic.com) and a Supabase access token
      (api.supabase.com)
- [ ] Proxy deployed; EAS environment variables set; a build signed in and tested with a synthetic plan
