# What leaves the phone: inventory for the App Store privacy label (L-13), 11 December 2026

Read from the code on this date (`expo/services/`, `expo/content/ai/`, `supabase/migrations/`,
`supabase/functions/`, `expo/package.json`). Apple's definitions: data is **collected** when it is sent off the device
and kept longer than needed to answer the request in real time; **linked** when it is tied to an account; **tracking**
means linking with other companies' data for advertising or sharing with data brokers (App Store Connect help, "App
privacy details"; not re-read this session, so check the wording when filling the form).

## Stays on the phone (not collected)

Cases and the case log, plans, checklists, notes, pediatric sessions, preferences, glove mode, Siri inbox entries,
reminders (local notifications only: no push token is requested, `getExpoPushTokenAsync` is not called), Face ID
(the app gets a yes or no from iOS). Stored in AsyncStorage and SecureStore; included in device backups (L-23).

## Sent off the phone

| What | When | Where it goes | Kept | Linked to the account | Apple category (proposed) |
|---|---|---|---|---|---|
| Email address | The resident signs in with an email code (optional; everything works without an account) | Supabase Auth (gas-dev now, gas-prod at release, L-27) | Until the account is deleted | Yes | Contact Info → Email Address; purpose App Functionality |
| Account ID (UUID) | Sign-in; a `profiles` row holding only the id, a default role and timestamps | Supabase (`public.profiles`) | Until deletion (cascade) | Yes | Identifiers → User ID; App Functionality |
| AI call record: task name, model, token counts, cost, time | Each case-build call | Supabase (`public.ai_usage`), written by the server | Linked until the account is deleted; then kept with no account link (C-08b, migration 20261215120000; no end date yet, C-08c) | Yes, until deletion | Usage Data → Other Usage Data; App Functionality (monthly and daily budget, D-21) |
| De-identified plan or dictation text | Only after the resident allows the feature (consent screen, E-05) and is signed in | case-build Edge Function, then Anthropic's API | Not stored by Gas (the server keeps no copy); Anthropic zero data retention not confirmed (GAS2-ZDR-1, C-24a; corrected 15 Dec 2026, C-19a) | Sent with the account's session, not stored | Probably **not collected** under Apple's real-time rule; if the owner prefers to disclose it: User Content → Other User Content; App Functionality |
| IP address and request metadata | Any call to Supabase | Supabase platform logs | Supabase's log retention | Not used by Gas | Not listed by most apps; mention in the privacy policy (C-19) |

**Not present:** analytics, advertising, crash-reporting SDKs (none in `package.json`), location, contacts, photos,
health data sent off the phone, tracking across apps. Third-party SDKs that send data: `@supabase/supabase-js` only.

## Proposed label for Gas 2.0

- **Data used to track you:** none.
- **Data linked to you:** Contact Info (email address), Identifiers (user ID), Usage Data (other usage data); all for
  App Functionality.
- **Data not linked to you:** none.
- The de-identified plan text: not collected (sent for a real-time answer, not kept), unless the owner chooses to list it.

## What is not known here

The label App Store Connect shows today for id6759681611. v1.0.0 had no account and no network calls, so it may say
"Data Not Collected"; if so it must change before Gas 2.0 with sign-in ships. Owner question GAS2-37.
