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

**1. Anthropic Console** (GAS2-20, already in progress)
1. Go to https://console.anthropic.com and sign in with the account you want to own Gas's API use.
2. Create (or confirm) an organization for Gas; turn on two-factor authentication.
3. Create two workspaces: **gas-dev** (testing) and **gas-prod** (real users).
4. Set spend limits per workspace: gas-dev $50 a month; gas-prod sized to D-21 ($5–15 per active user a month; start
   at $100 a month and raise it as users arrive).
5. Billing: add a payment method and buy starting credit.
6. Ask Anthropic (support or sales) for **zero data retention** on gas-prod, saying it is a clinical tool that sends
   only de-identified text. If it is not available to you, record the standard retention terms in C-16; the design
   does not depend on it.
7. Create one API key in **each** workspace. Copy each once into your password manager. Do not paste keys into a
   chat, an email, a file in the repository or the app.

**2. Supabase** (C-02; D-15)
1. Go to https://supabase.com, sign in, turn on two-factor authentication.
2. Create two projects: **gas-dev** and **gas-prod** (region close to your users, for example US East).
3. In each project, Settings → API: note the **Project URL** and the **anon public key** (these two are meant to be
   public and go into the app). Never copy the **service_role** key anywhere outside Supabase.
4. Authentication → Providers: turn on Email (one-time code). Sign in with Apple comes with C-05.

**3. Supabase command line on your Mac**

```bash
brew install supabase/tap/supabase
```

```bash
supabase login
```

## Part 2. Store the key where only the proxy can read it (you; 5 minutes)

From the repository folder on your Mac (after a session has added `supabase/` to the repo, row C-14):

```bash
cd ~/Developer/Gas_Anesthesia_Assist_VP
```

```bash
supabase link --project-ref <your gas-dev project ref>
```

```bash
supabase secrets set ANTHROPIC_API_KEY=<paste the gas-dev key here, in your own terminal only>
```

Repeat with the gas-prod project and the gas-prod key when you are ready for real users. (Alternative: in the cloud
session, a session can ask for the key through its secure credential form; it never sees the value.)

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

1. Deploy the proxy (after C-14 lands on `main`):

```bash
supabase functions deploy llm --project-ref <gas-dev ref>
```

2. Give the app the project's public URL and anon key through EAS (public values, not secrets):

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value <gas-dev Project URL> --environment development --visibility plaintext
```

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <gas-dev anon key> --environment development --visibility plaintext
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

- [ ] Anthropic: organization, 2FA, gas-dev and gas-prod workspaces, spend limits, keys in your password manager,
      zero-data-retention request sent (GAS2-20)
- [ ] Supabase: gas-dev and gas-prod projects, 2FA, Email sign-in on (C-02)
- [ ] Supabase CLI installed and logged in
- [ ] `ANTHROPIC_API_KEY` set as a Supabase secret in gas-dev (after C-14)
- [ ] Proxy deployed; EAS environment variables set; a build signed in and tested with a synthetic plan
