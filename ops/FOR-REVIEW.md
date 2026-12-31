# For you to review

**How to answer:** write the number and the letter in any chat, for example `4a 10b`, and add words where you like.
If you say nothing, the default holds. Where a question says **Needs your yes**, no session may do it without you.
**What leaves this page:** answered items move to [FEEDBACK-LOG.md](FEEDBACK-LOG.md) with what was done. The small
print names our records; you can skip it. The code after a session's name (C5) is its line in [ROADMAP.md](ROADMAP.md).

Written 31 December 2026. This is the only page you need after a session. What a physician should check is kept
apart, in [CLINICAL-REVIEW.md](CLINICAL-REVIEW.md), for the end. To start the next session, paste the prompt under
"Running a session" in [MULTI-MODEL.md](guides/MULTI-MODEL.md) and put your answers below it.

**Also decided for you: 84 small choices,** numbered in [part 2 of the feedback log](FEEDBACK-LOG.md#2-decided-for-you-say-if-you-disagree).
Write the number there, for example `log 1 no`, to change one. The five you are most likely to change:
- log 1: at its first start Gas may ask for Face ID before there is any case.
- log 16: in the room a ticked line leaves the list at once.
- log 33: when two copies of a case differ, the one that was sent to ACGME stays.
- log 43: you can erase everything only while you delete an account; without one you delete the app.
- log 67: feature work does not stop after C7 or C10 unless you say so.

## Part 1. Before the next session

**1. Tell me now, in one line:** which version was on your phone when you wrote your notes on 31 December, which
iPhone you have, and which iOS version. In Gas: Today, Preferences, "About Gas: version and image credits" (older
versions: "About this build"). The last upload on record is from 18 December, so some of your notes may be about
screens that have changed since.
- **Default:** we take your notes as they stand and check each against the present code. **By:** now, in typed text
  and privacy (K1).

<sub>OL-2, OL-9, M-09</sub>

**2. When Build A is ready: install it and look for 15 minutes.** Build A is the next test version for your phone.
It is made when the present session (K1) ends; you then get the exact commands, and a reminder to save a backup
first.
- Look at: Crisis pressed just after Save; Face ID (cancel once, then pass); the app switcher; sheets with the
  keyboard up; one case and one crisis page with VoiceOver; the page colors in light and dark; whether the thin bar
  at the foot of the screen shows on Today; and whether the page jumps when you tick the last line of a checklist
  section (a known fault).
- One choice while you look. While a sheet slides, iOS ignores touches for about half a second, so a press on Crisis
  is lost and you press again. (a) keep the slide, as other iPhone apps do; (b) sheets come and go at once, without
  a slide.
- **Default:** (a). The rebuilding of Today waits until you have looked. **By:** the look session (L1).

<sub>OL-2, OL-12, P5, GAS2-C1-8, S-899, S-851, S-929, T-C3.P</sub>

**3. The look of Gas: send examples.** The next design session shows you three complete looks as pictures, plus one
page you can click through. You pick one or mix parts. Before it starts:
- Which 2 to 4 apps, websites or screenshots do you like the look of? They need not be medical. One line on why
  helps.
- Which do you dislike?
- Small color and icon choices we once asked about one by one (a pale or a solid Crisis button, red number on the
  Log tab, tab icons, green results, rounded dose digits) will be in the pictures, so you choose by eye. Red stays
  for crisis and delete.
- **Default:** the session proposes three looks without your examples. Nothing is rebuilt until you pick one.
  **By:** the look session (L1).

<sub>L1, S-960, D-161, P1, P2, P8, P13, GAS2-C1-8, GAS2-C2-1, GAS2-C2-3, GAS2-S2-3, GAS2-S2-9, GAS2-S2-11, S-141</sub>

**4. Needs your yes: staying signed in to Expo on this Mac.** Expo is the service that builds Gas and sends updates.
While you are signed in, any program on this Mac could send code to test phones.
- (a) you sign out after each build and each update (recommended); (b) you add a rule in Claude Code that blocks the
  update command; (c) we rely on the written rule alone.
- **Default:** (c). Updates also stay unsigned; signing would let a phone refuse a false one, but it needs a paid
  Expo plan whose price we have not looked up. **By:** Build A (K1), and before anyone else gets a build.

<sub>OL-10, P19, P20, GAS2-C0A-1, S-825</sub>

**5. Is Rork disconnected?** The first version of Gas was built with Rork. We have no record that its access to your
GitHub and Apple accounts was removed.
- (a) yes, done; (b) not yet: in Rork's project settings disconnect GitHub and the Apple account, and in App Store
  Connect, Users and Access, remove any user or key that Rork made.
- **Default:** we take it as not done and ask again. **By:** Build A (K1).

<sub>Build migration, step 10 (in git at 04f099c)</sub>

**6. Needs your yes: links on single textbook files.** You restricted the Google Drive folder. A file inside it can
still have its own open link.
- (a) a session reads how each file is shared, changes nothing, and sends you only the open ones (recommended); (b)
  no check.
- **Default:** (b). An open file would stay open to anyone who has its link. **By:** any time.

<sub>OL-1, D-149, S-103</sub>

**7. Needs your yes: updating the test server and running small paid tests.** New rules for hiding names, and the new
AI model, must be put on the test server and measured. The real server is not touched.
- (a) yes, always, with the cost named before each paid test (recommended); (b) ask me each time; (c) not now. For
  (a) or (b) you save the test key where the session runs; it tells you how.
- **Default:** (c). The new model then cannot ship, because we do not ship one unmeasured. **By:** the end of the
  present session (K1).

<sub>OL-23, GAS2-S6-5, D-09, E-23a, E-31, P-09d, L-15</sub>

## Part 2. Soon, small

**8. Time two versions of the animation code on your phone.** After Build A a session prepares two updates; you
publish each and note ten launch times and the memory use. About 10 minutes with the phone for each, by
[these steps](guides/MEASURE-ENGINES.md). The newer one ships only if it is nearly as fast.
- (a) yes; (b) not now. **Default:** (b). Gas ships with today's animations, which are complete. **By:** Capture and
  Today (C4); later is possible.

<sub>OL-13, P21, D-133</sub>

**9. What may one case page made by Opus cost?** You asked for the stronger model. Your limit of 5 to 15 dollars a
resident a month stands. The real price per case is measured before anyone gets the new version. An estimate from
November is about 14 cents a case, so 4 dollars a month for 30 cases and 9 dollars for 60. The new page will do
more, so it may cost more.
- (a) up to 25 cents a case, which keeps 60 cases a month inside 15 dollars; (b) up to 10 cents, with a cheaper
  model for part of the work; (c) your own figure. The figure is for all calls of one case together: a failed answer
  is asked again, up to three calls.
- All accounts together stop at 10 dollars a day: about 70 cases at 14 cents, 40 at 25 cents. The session that
  switches the model tells you if that needs to change.
- **Default:** (a), and the daily limit stays. At a limit only the AI suggestions pause. **By:** the case page session
  (C5).

<sub>D-21, D-160, S-941, T-C5.8, L-25a, GAS2-C23-2</sub>

**10. What should a Library search result show?** You asked for short lines that open for detail. Emergency steps,
doses and cautions stay whole; that is not in question. But every way we tried to shorten the summary under a search
result dropped a caution somewhere.
- (a) title and icon only, no summary, like the new Library lists you asked for (recommended); (b) the whole summary,
  as now; (c) each summary written anew, short, with its source, which is slow work.
- **Default:** (b) until the Library is rebuilt, then (a). **By:** the case page session (C5), which sets the rule
  for short lines.

<sub>GAS2-Y05B-1, GAS2-S4-3, S-943, S-953</sub>

**11. One email to a program coordinator.** Without the answers Gas keeps its own rules; Progress could then read
high, and Gas asks you for the category of the operations named below. Ready to send:

> Hello, I am checking how our cases should be entered in the ACGME Case Log. Could you tell me:
> 1. How do our residents log a caudal, and a combined spinal-epidural: as one block or as two?
> 2. Does a nerve block for surgery also count as an acute pain entry?
> 3. Which category do these take: TAVR, MitraClip, PDA closure, coarctation repair, pericardial window, CABG with
>    TAVR, lung transplant on bypass?
> 4. Which category is a labor epidural followed by a repair or by treatment of bleeding?
> 5. Could you share ACGME's Case Log guidelines and its latest national case log report?
>
> Thank you.
- (a) I will send it; (b) keep Gas's own rules. **Default:** (b). **By:** the logbook session (C6).

<sub>OL-24, OL-29, OL-35, GAS2-ACGME-1, GAS2-S7-5, GAS2-13, V-D52i, D-02a, row D-17, R-2026-12b</sub>

**12. Two installs on this Mac.** An iOS 18 simulator (Xcode, Settings, Components; several GB) and Maestro, a phone
test tool: `curl -fsSL "https://get.maestro.mobile.dev" | bash`.
- (a) both; (b) iOS 18 only; (c) neither. **Default:** (c). Gas stays untested on iOS 18. **By:** the filing test
  session (C7).

<sub>OL-18, GAS2-C2-5, S-840, S-014</sub>

**13. Nerve block pictures: when could you send the first ones,** and may we use a picture with only written
permission from its owner? The list of what to find is at the foot of this page.
- Name a date. For the second part: (a) no, open licence or own work only; (b) yes, with the letter on file.
- **Default:** (a), and the pages show what they have, without the switch between plain and labeled. **By:** the
  Library session (C8).

<sub>GAS2-27, OL-35, H-39, S-956, S-957, D-10, D-40, D-41, D-162</sub>

**14. How many digits should a calculator show?** BMI shows as 24.2215 today.
- (a) keep all digits; (b) round what is shown, not the calculation; (c) a rule for each tool, set with an
  attending. **Default:** (a). **By:** the calculators session (C9).

<sub>OL-22, P7, GAS2-S4-2, S-194, T-C9.7</sub>

**15. The other phone checks, in parts.** The list is [PHONE-PACK.md](guides/PHONE-PACK.md), about 80 minutes in
all. For Build A only its steps 1a to 5 matter; question 2 covers the rest. Next, steps 10 to 12: get a sign-in code
by email (expect 8 digits; the sender is set up) and sign in, make a case from an invented plan, delete a throwaway
account. Nobody has recorded doing this from start to end, and Apple requires deletion to work.
- **Default:** features that wait for a check stay off (menus on private rows; widgets, sharing and the voice phrase
  on a locked phone, which need an iPhone 14 Pro or later). **By:** the last test round (C14).

<sub>OL-11, OL-20, OL-26, GAS2-34, GAS2-C06A-1, GAS-02, C-22c, S-924</sub>

**16. Two minutes in Supabase, test server only.** Open the project gas-dev, Authentication, Audit Logs, and turn off
"write audit logs to the database". Otherwise email addresses may stay after an account is deleted.
- **Default:** it stays on, and we do not know what is kept. **By:** any time.

<sub>GAS2-S8-2, S-550</sub>

## Part 3. Sometime

**17. An attending, and three to five residents.** Who can look at the crisis pages while they are rebuilt, and
later do one final read of doses, crisis steps and children's values? Who could try Gas near the end? Tell me
"found" or "still looking"; names stay out of the repository until launch.
- **Default:** every clinical line stays as written. **By:** the crisis session (C9) for the attending; the last test
  build (C14) for the residents.

<sub>OL-25, OL-31, GAS2-14, GAS-01, L-08, E-08, D-25, D-93, Y-14, Y-21</sub>

**18. One resident who agrees to help with ACGME,** and whose program allows a test entry. Before the supervised
filing, may they only sign in and let Gas fill the form, stopping before Submit? They could also tell us, without
names, how their case list looks: what an empty one says, whether it shows a total or a filter, and the address
where they sign in.
- (a) yes, an early look; (b) wait for the supervised filing. **Default:** (b). Until then filing is proved on a
  mock site only. **By:** the filing test session (C7).

<sub>OL-16, GAS2-K2-1, GAS2-S9-15, row D-31, D-145, S-657, S-666</sub>

**19. The app icon.** Make 8 to 12 pictures with the text in [PROMPTS.md](design/icon/PROMPTS.md), pick one, and
keep the tool's licence terms. Best done after you pick the look.
- **Default:** the icon and the launch picture wait. Version 2.0 is meant to ship with the new icon. **By:** the
  settings session (C10).

<sub>OL-17, D-64, D-65, GAS2-C2-2, T-C10.4</sub>

**20. Needs your yes: the real server.** The App Store version needs its own server, which is still empty. May a
session install it just before launch? You then add the Anthropic key, read out the settings for sign-up limits and
backups, and turn off its audit log as in question 16.
- (a) yes (recommended); (b) I do it by hand. **Default:** nothing is done, and sign-in would fail in the store
  version. **By:** launch (C15).

<sub>OL-27, GAS2-PROD-2, GAS2-20, GAS2-S8-2, S-550, L-25b, L-27, C-21, C-24</sub>

**21. Anthropic's promise in writing.** They told you by phone on 14 December that they keep no data. Please get it
as an email. Until then, should Apple's privacy label list the cleaned plan text as collected?
- (a) yes, safe either way; (b) leave it out, only once the email is here. **Default:** (a). **By:** launch (C15).

<sub>OL-21, GAS2-37, D-67, C-24</sub>

**22. One sitting in App Store Connect at launch.** With a checklist: the new privacy label (it says "Data Not
Collected" today), privacy page, support address, a mailbox for Apple's reviewer, the build, and whether "© Medical
Design Collective Inc." is the right owner.
- **Default:** without it, 2.0 cannot be submitted. **By:** launch (C15).

<sub>OL-28, GAS2-37, L-13, L-14, B-23, L-34</sub>

**23. Tell a session when you have them:** the answers from ASRA and MHAUS; and the American Heart Association's
2025 guideline Part 10 as the publisher's PDF, which would settle the line on calcium in cardiac arrest.
- **Default:** the pages stay with their citations, and the calcium line stays. **By:** launch (C15).

<sub>OL-6, OL-35, S-362, D-156, V-D52y</sub>

**24. The old studio-hq repository.** Five early decisions, a guide and a search script exist only there. A session
copies them, then you may delete it. Before that, in claude.ai, Customize, Plugins, replace the
`VParmar0312/studio-hq` marketplace with `VParmar0312/Gas_Anesthesia_Assist_VP`.
- (a) copy, then I delete it; (b) keep it, unused. **Default:** (b). Please do not delete it before the copy.
  **By:** any time.

<sub>OL-34, GAS2-HQ-1, HQ-11, S-104, P-01, D-94</sub>

## Pictures to find for the nerve blocks

The list you asked for. A full set is five pictures: (1) plain scan, (2) the same scan labeled, (3) probe on the
skin, (4) how the whole patient lies, (5) a simple anatomy drawing. No page has (4) or (5) today, so every row needs
both unless it says otherwise. This list belongs to question 13. A labeled scan alone is fine for 2.0 (D-41).

**Try these two shortcuts first**
1. Ask the authors of The POCUS Atlas (emails on thepocusatlas.com/about) for the unlabeled originals of adductor
   canal, PENG, TAP, lumbar erector spinae, stellate, clavipectoral, genicular and transgluteal sciatic.
2. The atlas has moving clips for axillary and femoral. A still from one may fill those two gaps. Nobody has checked
   the clips yet.

| Block | What is missing | Priority |
|---|---|---|
| Axillary | Full set (the page has no picture) | High |
| Femoral | Full set (no picture) | High |
| Spinal | Sitting and lateral position, back with landmarks (iliac crest line), midline section with the needle layers, lumbar scan pair | High |
| Epidural and combined | As spinal, plus midline and paramedian needle path, hands at loss of resistance, a thoracic level | High |
| Popliteal sciatic | Scan pair where the tibial and common peroneal nerves join | High |
| Erector spinae, thoracic | Scan pair (the only scan is lumbar, labeled) | High |
| Fascia iliaca, above the inguinal ligament | Scan pair, probe photo | High |
| TAP | Plain scan, or a new pair | High |
| Adductor canal | Plain scan, or a new pair | High |
| Interscalene | A clean plain scan: the present one has a needle line, side tags and marks on the roots | High |
| Supraclavicular, infraclavicular | A clean plain scan for each: a needle line and side tags are drawn in | High |
| iPACK, quadratus lumborum, rectus sheath, paravertebral | Full set for each (no pictures) | Medium |
| Caudal | Drawings of the lateral position and the sacral hiatus first. No photo of a child | Medium |
| Pecs and serratus | A scan pair for each, a probe photo for Pecs | Medium |
| PENG | New scan pair: the present label key is wrong | Medium |
| Ankle | Scan pair of the tibial nerve, pictures of the other four nerves, one cross-section of all five | Medium |
| Superficial cervical plexus | Scan pair | Medium |
| Ilioinguinal | Full set (no picture) | Low |
| Median | A larger probe photo, a clean plain scan | Low |
| Radial | Clean plain scans; check the forearm probe photo, which looks the same as the median one | Low |
| Ulnar, common peroneal | Scan pair for each | Low |
| Subgluteal sciatic, genicular, stellate, clavipectoral | Plain partners for the labeled scans | Low |

**Rules for each picture**
- **File:** PNG, or JPEG at the highest quality; drawings as SVG or PNG. At least 1,200 px wide, measured on the
  scan itself. No enlarging, no photo of a screen, no video.
- **Pair:** the same frozen frame saved twice, once with nothing on it and once labeled. Never erase labels to make
  a plain one. If you have only the plain one, send it; Gas can draw the labels.
- **Privacy:** a consenting volunteer, not a patient. No name, date, record number, hospital, face, tattoo or badge,
  in the picture or the file name. Keep consent forms and originals out of the repository, which is public.
- **Licence:** your own work, public domain, CC0, CC BY or CC BY-SA. **NYSORA and textbook pictures cannot be
  used,** nor anything marked "no derivatives" or "free for education". The POCUS Atlas is the one noncommercial
  source allowed, while Gas is free.
- **Name:** `axillary-scan-plain.png`, `-scan-labeled`, `-probe`, `-position`, `-anatomy`. Beside each, a text file
  of the same name: what it shows, body side, which way is medial or toward the head, needle direction, who made it,
  web page, licence and the date you checked it.
