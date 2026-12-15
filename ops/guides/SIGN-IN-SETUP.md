# Sign-in and AI suggestions on your phone (GAS2-34)

Written 9 Dec 2026 (100th run). About 10 minutes, then one EAS build. Gas-dev only; gas-prod comes before App Store
release (L-27).

## What is already done for you

- The app reads the gas-dev address and its publishable key from `expo/eas.json` (every build profile), so you do not
  need to set EAS variables. The publishable key is meant to ship inside the app; it grants nothing the database's
  row-level security does not allow.
- The case-build function on gas-dev (version 5) checks your sign-in and your monthly allowance ($15, D-21).
- AI suggestions are on in this build (D-57). The first time you paste or dictate a plan, Gas shows what is sent and
  asks once ("Allow suggestions").

## Step 0. Turn on a custom email sender (Supabase dashboard, 10 minutes; GAS2-SMTP-1)

Supabase only lets you edit the email templates once a custom SMTP sender is set (dashboard message "Set up custom
SMTP to edit templates", seen 15 Dec 2026). The quickest sender is the support Gmail address (D-69) with a Google app
password. It also lifts Step 2's limit of delivering only to members of your Supabase organization.

1. **Google side** (signed in as apeironresearch01@gmail.com): myaccount.google.com → **Security** → turn on
   **2-Step Verification** if it is off. Then search the account settings for **App passwords**, create one named
   `Supabase gas-dev`, and copy the 16 letters it shows. Do not paste it into a chat or a file in the repository.
2. **Supabase side:** supabase.com/dashboard → **gas-dev** → **Authentication** → **Emails** → **SMTP Settings**
   (or the "Set up SMTP" button on the template page) → **Enable custom SMTP**, then:

   | Field | Value |
   |---|---|
   | Sender email | apeironresearch01@gmail.com |
   | Sender name | Gas |
   | Host | smtp.gmail.com |
   | Port | 465 |
   | Username | apeironresearch01@gmail.com |
   | Password | the 16-letter app password |

   Save. The password stays in Supabase; nothing in the repository changes.
3. Check **Authentication → Rate Limits**: after a custom sender is set, Supabase applies its own hourly email limit
   there; raise it if testers hit it (a few dozen an hour is plenty for the peer test).
4. Go on to Step 1. Once the sender is saved, a session can also write the two templates for you through the Supabase
   management API with the access token saved in the cloud environment; ask for it if you prefer that to Step 1.

Later (C-32): a sender on your own domain (for example Resend) delivers better than Gmail and keeps the personal
inbox out of it. Gmail is enough for close-peer testing.

## Step 1. Make the sign-in email carry a code (Supabase dashboard, 3 minutes)

1. Open supabase.com/dashboard and choose the **gas-dev** project (not gas-prod).
2. Left bar: **Authentication**, then **Emails** (in some dashboard versions: **Email Templates**).
3. Open the **Magic Link** template. Replace its body with:

   ```html
   <h2>Your Gas sign-in code</h2>
   <p>Enter this code in Gas: <strong>{{ .Token }}</strong></p>
   <p>It works once and expires in one hour. If you did not ask for it, ignore this email.</p>
   ```

   Change the subject to `Your Gas sign-in code`. Save.
4. Open the **Confirm signup** template and make the same change. A brand-new address may receive this one the first
   time, and it then needs the code too. Save.
5. Optional: **Authentication → Sign In / Providers → Email**: check that Email is enabled and note "Email OTP Length"
   (6 by default; Gas accepts 6 to 10 digits).

Supabase's documentation (Passwordless email logins, read 9 Dec 2026): to send a code instead of a link, put
`{{ .Token }}` in the Magic Link template.

## Step 2. Use an address the default email sender will deliver to

Skip this step once Step 0 is done. Until a custom email sender is set up, Supabase's built-in sender only delivers to addresses that are members
of your Supabase organization, and about 2 emails an hour. Sign in with the email you use for Supabase. If the code
does not arrive, check spam, wait a few minutes, and do not tap Send again more than twice in an hour.

## Step 3. Build and install

From `expo/` on your Mac:

```bash
eas build --platform ios --profile production
```

Then submit to TestFlight:

```bash
eas submit --platform ios --latest
```

A new build is needed because this version adds a native module (expo-secure-store, which keeps the session in the
iOS Keychain). If you use the development profile instead, `--profile development` works the same way.

## Step 4. Try it on the phone (5 minutes)

1. **Today → Preferences (About) → Account**: type your address, tap Send code, enter the 6 digits from the email.
   It should say "Signed in as …".
2. **OR tab → Paste a plan**: the "Suggestions for this case" card appears once; tap **Allow suggestions**.
3. Paste a synthetic plan, for example:
   `62 yo M, 90 kg, lap chole, ASA 3, GETA, BIS. Dr. Okafor likes dexamethasone after induction.`
   Tap Check for identifiers, accept, then Start a case from this plan.
4. On the case page, within about 10 seconds, "Suggested from the plan" appears: suggested fields, one-tap answers,
   calculators, and checklist items marked "Suggested".
5. Tell the session it worked, or what you saw instead; the session then confirms one `ai_usage` row exists for your
   account (C-22c).

## If something goes wrong

| What you see | Likely cause | Fix |
|---|---|---|
| Account says "Sign-in is not set up in this build" | The build predates this change | Build again from the latest `main` |
| The email has a link, no code | Step 1 not saved, or the other template was used | Put `{{ .Token }}` in both Magic Link and Confirm signup |
| No email at all | Default sender restriction or rate limit | Use your Supabase account email; wait; C-32 fixes this for testers |
| "Sign in to get suggestions" on the paste screen | Not signed in on this phone | Step 4.1 |
| No "Suggested from the plan" after a minute | Offline, server error or the monthly cap | The case keeps what the phone read; the case history line says why when it is the cap or sign-in |
