# Setting up gas-prod, the server of the App Store version

Rows L-27, L-25b, C-24; question 21 of `ops/FOR-REVIEW.md`. gas-prod is a Supabase project with none of Gas's tables, functions or keys yet.
The production build profile already points at it (D-68), so sign-in, suggestions and Delete account fail in a production build until
this is done. gas-dev, the test server, is set up and works the same way. **No session touches gas-prod without the owner's yes.**

How it hangs together: Gas removes names on the phone, sends the task to the function `case-build` on Supabase, and only that function talks to
Anthropic. The Anthropic key lives in Supabase and nowhere else.

## The owner

1. **Anthropic Console** (https://platform.claude.com), workspace gas-prod: spend limit $100 a month to start (D-21), an email at 80%, some prepaid
   credit. Make one key named `gas-prod-proxy` and keep it in your password manager. A key is shown once.
2. **Zero data retention** covers the whole organization, not one workspace. It was confirmed by phone on 14 December 2026; ask for it in writing and
   record it with D-67. Keep unrelated projects out of this organization.
3. **Supabase**, project gas-prod, Edge Functions, Secrets: name `ANTHROPIC_API_KEY`, value that key. Never put a key in a chat, an email, an issue, the
   repository or the app. Never set `GAS_EVAL_TOKEN` or `GAS_ALLOW_EVAL_TOKEN` here.
4. **Email sender.** gas-prod, Authentication, SMTP: turn on custom SMTP. Without it Supabase delivers only to members of its own organization,
   about 2 an hour, and the templates cannot be changed.

   | Field | Value |
   |---|---|
   | Sender and username | the support address on `docs/support.html` |
   | Sender name | Gas |
   | Host, port | smtp.gmail.com, 465 (587 if refused) |
   | Interval per user | 60 seconds |
   | Password | a Google app password: turn on 2-Step Verification for that account, then https://myaccount.google.com/apppasswords; the 16 letters without spaces |

   Save, reload the page, and see that it is still on. An error at saving means a space or a typo in the password, or 2-Step Verification
   that came after it: make a new one. A sender on your own domain delivers better; it can come later (C-32).
5. **Limits** (Authentication, Rate limits): read out or choose the hourly limits for sign-ups and email codes on both projects. Deleting an account and
   signing up again gives a fresh monthly allowance, so these and the daily ceiling are what holds the cost (L-25b).
6. On **both** projects turn off "write audit logs to the database" (Authentication, Audit Logs; row S-550).

## A session, after the owner's yes

1. Apply the ten files of `supabase/migrations/` in order. Check that the daily job `gas-purge-delinked-usage` exists (00:15 UTC; it needs pg_cron).
2. Deploy `case-build` and `delete-account` from the release commit.
3. Authentication: Email on with one-time codes. Write the Magic Link and Confirm signup templates with `{{ .Token }}` and no link, subject "Your Gas
   sign-in code"; email limit 30 an hour (as on gas-dev). Gas accepts codes of 6 to 10 digits. Read the settings back.
4. Run Supabase's security and performance advisors and write down what they say. gas-dev had one security warning, the leaked-password check; Gas has no
   passwords.
5. Try it with a production-profile build and invented data: one sign-in by code, one suggestion with its `ai_usage` rows, one Delete account with a
   throwaway address. Requests without a sign-in must be refused.

Body of both templates:

```html
<h2>Your Gas sign-in code</h2>
<p>Enter this code in Gas: <strong>{{ .Token }}</strong></p>
<p>It works once and expires in one hour. If you did not ask for it, ignore this email.</p>
```

## Keys a session may use, gas-dev only

Through the session's secure credential form, never in chat: the Anthropic gas-dev key for host `api.anthropic.com` (paid tests, on the owner's yes), and
a Supabase access token for host `api.supabase.com`. The token reaches every project of the account, gas-prod too, so revoke it when it is not
needed (Account, Access Tokens).

## If sign-in fails

| You see | Do |
|---|---|
| The email has a link and no code | The sender or the templates are not saved: step 4, then the session's step 3 |
| No email | Look in spam; wait a few minutes; at most two tries in an hour; then check the sender |
| "Sign-in is not set up in this build" | Build again from `main` |
| No suggestion after a minute | Offline, a server error or the month's limit; the case's history says which |
