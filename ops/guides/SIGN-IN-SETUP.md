# Sign-in and AI suggestions on your phone (GAS2-34)

Written 9 Dec 2026 (100th run). About 10 minutes, then one EAS build. Gas-dev only; gas-prod comes before App Store
release (L-27).

**Status 18 Dec 2026: Steps 0 and 1 are done.** The custom Gmail sender is saved on gas-dev, and a session wrote the
Magic Link and Confirm signup templates to carry the code (read back: `{{ .Token }}`, no link, 8 digits, 30 emails an
hour). Nothing to rebuild: go straight to Step 4 on the phone. If an email still arrives with a link, it was sent
before 18 Dec; ask for a new code.

## What is already done for you

- The app reads the gas-dev address and its publishable key from `expo/eas.json` (every build profile), so you do not
  need to set EAS variables. The publishable key is meant to ship inside the app; it grants nothing the database's
  row-level security does not allow.
- The case-build function on gas-dev (version 5) checks your sign-in and your monthly allowance ($15, D-21).
- AI suggestions are on in this build (D-57). The first time you paste or dictate a plan, Gas shows what is sent and
  asks once ("Allow suggestions").

## Step 0. Turn on a custom email sender (Supabase dashboard, 10 minutes; GAS2-SMTP-1)

**Why the email still has a link (checked 16 Dec 2026, run 144).** A session read gas-dev's settings through the
Supabase management API. It found:

- No custom SMTP sender is saved: host, port, username and sender are all empty.
- The Magic Link and Confirm signup templates are still Supabase's defaults, which send a link.
- The email limit is 2 an hour, the built-in sender's limit.
- Codes on gas-dev are 8 digits long, not 6. The app accepts 6 to 10.

The session then tried to write the code templates itself. Supabase refused: "Email template modification is not
available for free tier projects using the default email provider. Please upgrade your plan or configure a custom
SMTP provider." Nothing changed. So the custom sender below is the one step only you can do: it needs a password,
which must not pass through a chat. Once it is saved, a session can do everything else.

### 0a. Make a Google app password (5 minutes)

1. Sign in to Google as **apeironresearch01@gmail.com** (the support address, D-69), not your personal account.
2. Open **myaccount.google.com/security**. Under "How you sign in to Google", turn on **2-Step Verification** if it
   is off. App passwords do not exist without it.
3. Open **myaccount.google.com/apppasswords** directly (the page is not always linked from the menus). If it says
   "The setting you are looking for is not available for your account", 2-Step Verification is not on yet, or the
   account uses Advanced Protection; finish step 2 first.
4. Name it `Supabase gas-dev` and press **Create**. Google shows 16 letters in four groups. Copy them **without the
   spaces**. Keep the window open until 0b is saved; Google will not show them again.

### 0b. Save the sender in Supabase (3 minutes)

1. Open **supabase.com/dashboard/project/ahcrfvhhxblbvpfqkjov/auth/smtp**. This is gas-dev; check that the project
   name at the top says gas-dev, not gas-prod.
2. Turn on **Enable custom SMTP** and fill in:

   | Field | Value |
   |---|---|
   | Sender email address | apeironresearch01@gmail.com |
   | Sender name | Gas |
   | Host | smtp.gmail.com |
   | Port number | 465 |
   | Minimum interval per user | 60 seconds (the default) |
   | Username | apeironresearch01@gmail.com |
   | Password | the 16 letters from 0a, no spaces |

3. Press **Save changes** at the bottom of the page and wait for the green "Successfully updated" notice. Leaving the
   page without it saves nothing, which is the most likely reason the run-144 check found the sender empty.
4. **Check it took:** reload the page. Enable custom SMTP should still be on, with Host showing smtp.gmail.com.

If Save fails with an authentication error, the password has a space or a typo, or 2-Step Verification was turned on
after the app password was made; make a new app password and try again. If Gmail is refused at port 465, try port 587.

### 0c. Tell the session

Write "SMTP saved" in the next session, or in this one. Run 144 has the template text and a token that can change the
auth settings, so the session will:

- write the Magic Link and Confirm signup templates as in Step 1, so you do not need to do Step 1;
- raise the email limit from 2 to 30 an hour;
- read the settings back and tell you what it saw.

If you would rather do it yourself, do Step 1 in the dashboard after 0b.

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
5. Optional: **Authentication → Sign In / Providers → Email**: check that Email is enabled. "Email OTP Length" is 8 on
   gas-dev (read 16 Dec 2026); Gas accepts 6 to 10 digits, so leave it.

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

1. **Today → Preferences (About) → Account**: type your address, tap Email me a code, enter the code from the email (8 digits on gas-dev).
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
| The email has a link, no code | No custom sender saved (Step 0), so the templates cannot be changed; or Step 1 not saved | Step 0b, then 0c or Step 1. Check the SMTP page still shows smtp.gmail.com after a reload |
| No email at all | Default sender restriction or rate limit | Use your Supabase account email; wait; C-32 fixes this for testers |
| "Sign in to get suggestions" on the paste screen | Not signed in on this phone | Step 4.1 |
| No "Suggested from the plan" after a minute | Offline, server error or the monthly cap | The case keeps what the phone read; the case history line says why when it is the cap or sign-in |
