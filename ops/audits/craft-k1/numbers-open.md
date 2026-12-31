# K1 unit 1, numbers (ages and weights): where it stands

31 December 2026. Built, read twice, **not passed and not in `main`**. It cures most wrong ages and weights and makes some lines worse, and a wrong age is severity 4.
Next step: mend the list below, then a third read by somebody else with lines of their own. Every line here is invented. Line numbers are of the unit's own code.

## The second reader's list, to mend before it goes in

- 1. MADE WORSE, severity 4 (S-819, S-752, ruling 2): in a transplant the donor's age becomes the patient's. 'kidney txp 60y 80 kg, donor 66y': old 720 months, 12 to <65; new 792 months on typed, note and voice, and >=65 on typed, note, board and voice; Siri and case build go from blank to >=65. 'kidney txp 12y 40 kg, living donor 38 yo' (and 'donor 38y'): old 144 months, new 456. 'kidney transplant 60y 80 kg, donor 38 yo F': 720 -> 456. 'heart tx 58y 90 kg donor 30 yo male': 696 -> 360. 'donor nephrectomy 38y 70 kg, recipient 60 yo': 456 -> 720. 'liver transplant 11 mo 9 kg, donor 28 yo': old 9 kg and no age; new no weight, 336 months, 12 to <65. Right to blank: 'kidney transplant 60y 80 kg, donor 24 yo' (also 'living donor 38 yo', 'LRD 38 yo'): 720 months to none, band to none on all six doors. Cause: whoseAges knows relatives and staff but not donor or recipient, so notTheAge puts both ages in one pool; there an age 'told' as 'yo' beats a bare 'y' (parsePlan.ts:777), and of two bare ages the longest wins. The fixture has no line with a donor's age. Ruling 2 says the one with its sex wins, else blank and asked.
- 2. MADE WORSE, severity 4 (S-816, S-819), on all six doors: a child whose age is written '7y' or '11 mo' gets the age of a named staff member. 'T&A 7y 22 kg, resident Lee 31y': old 84 months, 3 to <12; new 372 months, 12 to <65. 'T&A 7y 22 kg, resident Lee 31 yo': months blank -> 372, board band 3 to <12 -> 12 to <65. The same for 'CRNA Kim 31 yo', 'SRNA Ruth 29 yo', 'attending Okafor 61 yo' (732) and 'w/ Dr. Okafor 61 yo'. 'tubes 11 mo 9 kg, CRNA Kim 44 yo': months and band blank -> 528, 12 to <65. 'nurse Ruth 29 yo' and 'resident Lee, 31 yo' are right, because only NAMED_STAFF may carry a name without a comma. By the same rule grandparents and parents in words the list lacks: 'T&A 7y 22 kg, MGM 60 yo here' blank -> 720 (board band right -> wrong), 'gma 60 yo here', 'PGF 66 yo', 'godmother 40 yo', 'parents 40 yo and 42 yo' (504). Not closed, old and new alike, Siri and case build only: 'TKA 72M 80 kg, resident Lee 31 yo' gives 12 to <65 while the typed line asks (ruling 6).
- 3. MADE WORSE, severity 4 (ruling 2; same cause as 1 and 2, parsePlan.ts:777): any later 'N yo' takes the place of the patient's own 'NNy'. 'T&A 4y 17 kg, 5 yo mask size': old 48 months, new 60. 'T&A 7y 30 kg, looks 10 yo': old 84, new 120. Right to blank on every door: 'strabismus 7y 22 kg, tubes 3 yo' and 'strabismus 7y 22 kg, T&A 3 yo' (84 months, 3 to <12 -> none), 'T&A 7y, 22 kg, size of 5 yo'. 'dental 34y 85 kg down syndrome, functions like 4 yo': 85 kg -> none.
- 4. MADE WORSE, severity 2 (S-816), on all six doors: staff who stand first, with a comma, make the patient's age blank as soon as a relative with an age is on the line, even an age with its sex. 'SRNA, 7 yo T&A 22 kg, mom 34 yo here': old 22 kg, 84 months, 3 to <12; new nothing at all. The same for 'resident Lee, 7 yo T&A 22 kg, mom 34 yo here' and 'circulator Ruth, 7y T&A 22 kg, mom 34 yo here'. 'CRNA, 55 yo F lap chole 80 kg, daughter 30 yo here', 'CRNA Kim, 55F craniotomy, son 30M at bedside' and '0730 w/ CRNA Kim, 55 yo F craniotomy 80 kg, wife 50 yo here': 660 months, 12 to <65 -> none. Without the relative they are right. Cause: STAFFS_NEXT (line 826) marks the age after 'SRNA,' as staff's, although the operation stands right after it, and patientsAges picks the staff's age last.
- 5. MADE WORSE, severity 4 (S-819, S-696, ruling 8): the ideal weight or a drug's maximum on a child's line makes the child's bare age a duration, and a sibling's age is taken. 'tubes 11 mo, IBW 60 kg, sibling 5 yo healthy': old 11 months, 3 months to <3 years; new 60 months on typed, note and voice, 3 to <12 on all six doors. Right to blank: 'T&A 4y, max adult 80 kg, mom 28 yo here' (48 months, 3 to <12 -> none), 'tubes 11 mo, ancef max 70 kg, mom 28 yo here' (11 -> none), 'T&A 4y, table 200 kg max, OSA 2 yrs, mom 28 yo' (48 -> none). Cause: `heavy` in agesFound (parsePlan.ts:755) counts every weight on the line; PATIENTS_KG (line 761) leaves out only those after >, <, if, over, under, above and below, not IBW, max or a limit that ownWeight itself calls a rule.
- 6. NOT CLOSED, severity 4 (S-752, S-757), and partly made worse: family history before the patient's age. 'fam hx MH in father 58 yo M lap chole 80 kg, HTN 4 yrs' gives 48 months, 3 to <12 on typed and board, old and new; the note and voice now ask, so the doors disagree (ruling 6), and '58 yo M' has its sex (ruling 2). Right to blank: 'FHx MH in dad, 58 yo M lap chole 80 kg, HTN 4 yrs' and 'family hx MH in uncle, 58 yo M, lap chole, 80 kg, HTN 4 yrs' lose the 80 kg (old 80 kg with a wrong 48 months, new nothing). 'FHx father MH, 58 yo M, lap chole, 80 kg, HTN 4 yrs' is right.
- 7. CLAIMED DONE AND NOT CLOSED, severity 4 (S-696, ruling 8): a comma before the limit still makes a dose rule the patient's weight. 'TKA 61M, ancef 3 g, over 120 kg' and 'TKA 61M, 3 g ancef, over 120 kg' give 120 kg, old and new, on typed, note, board and voice. Without the comma both are right.
- 8. NOT CLOSED, severity 4 (S-816, somebody only there): the list of places holds only 'in room' and 'in waiting room'. 'TKA 72F, wife in PACU 60 kg', 'TKA 72F, wife in the waiting area 60 kg' and 'TKA 72F, wife outside 60 kg' give 60 kg, old and new, on typed, note, board and voice.

## Older faults the reader met (rows, or the next unit)

- Severity 2 (S-809, ruling 4): 'C/S 31F, dad here, 130 kg' gives 130 kg, old and new, on typed, note, board and voice; whose it is the line does not say.
- Severity 4 (rule text, older): 'T&A 4y, ped cutoff 40 kg, OSA 2 yrs' gives 40 kg, old and new; 'cutoff' is not in the list of rules.
- Severity 4 (board only, older): on a list with line breaks a duration beats the age. 'afib on eliquis 4 yrs / 56 year old thyroidectomy / MAC / lap band 9 yrs ago', one per line, gives 48 months on the board; the typed line and the note now read 672. 'asthma 3 yrs', next line '12 mo M, T&A' gives 36 on the board and 12 elsewhere.
- Severity 4 (board only, older): a chest tube's size is an age. 'chest tube 28F', next line 'inguinal hernia, 6yo M', next line 'grandma 60 yo here' gives 336 months, 12 to <65.
- Severity 4 (older; band only): '90Y radioembolization 62M 80 kg' (the isotope) gives >=65 on typed, note, voice, Siri and case build; the board is right.
- Severity 4 (S-760, next unit): 'lap chole 45y 80 kg, then hernia 52y 90 kg' and 'hernia 5y' with 'TKA 71y' on the next line are read as one patient, old and new. The band chosen moved from the first patient's to the second's (3 to <12 -> >=65 for the second text).
- Severity 2: a teenager with a very low or very high weight loses it. 'PSF 15y CP 19 kg, mom 40 yo here': old 19 kg, 180 months, 12 to <65; new nothing. 'gastric sleeve 16y 190 kg, HTN 2 yrs': old 192 months, new none. 'T&A 9y 105 kg': old 105 kg, new none.
- Severity 1: a later note 'father MI at 50, 88 kg' on 'TKA 72 yo M' gives no weight any more (old 88). The report names only the form with a dash. A blank can be defended here.
- Severity 1: the two speed tests in tests/age-numbers-k1.test.ts measure clock time (performance.now, 100 ms, best of three). On a loaded Mac they can fail for no fault; the repository's newer speed tests measure the processor's time (S-821, S-826).
- Severity 2, upkeep: this part of parsePlan.ts grew by about 500 lines, with five age forms, four 'whose' levels, three 'lasts' levels and six flags. Items 1 to 5 come from two places in it (a 'told' age beats a bare one; `heavy`). Follow ruling 2 there and ask, rather than add more words to lists.

## Counts (right / blank / wrong, old code then new), as the builder reports them

```text
Kit, final code. Each field is right / blank / wrong, old then new.

ROWS (459 lines, 153 changed)
kg 159/30/63 -> 239/7/6
months 142/58/38 -> 232/6/0
band 77/38/25 -> 137/3/0
asa, tech, access, emergency, category, site, title: unchanged
The 6 wrong kg are S-760 and S-812 lines (edit, and undo on an older case), which are the next unit.

OPEN (4,200 lines, 585 changed)
kg 3897/218/85 -> 4176/24/0
months 3873/301/26 -> 4196/4/0
band 3975/208/17 -> 4196/4/0
asa 895/123/0 -> 902/116/0
tech 3339/66/84 -> 3357/47/85
access 1221/2/28 -> 1222/0/29
emergency 2712/2/94 -> 2712/1/95
Name words kept 16 -> 7 of 1,231. Clinical words lost 29 -> 29 of 8,775.

THE TWO READERS' LINES (107 lines, six doors)
kg 281/55/52 -> 383/5/0
months 293/72/63 -> 391/37/0
band 416/178/48 -> 618/24/0
I worked with these lines in view, so they are not an independent score.

MY OWN GENERATOR (also seen while tuning)
Seed 1, normal punctuation, 2,500 lines: kg 4335/608/57 -> 4984/16/0; months 2995/1741/264 -> 4944/56/0; band 5205/1918/377 -> 7490/10/0.
Seed 101, almost no punctuation, 1,500 lines: kg 2498/460/42 -> 2881/110/9; months 2220/522/258 -> 2937/63/0; band 3122/1172/206 -> 4426/74/0.
Seed 103, the same kind: kg 2433/533/34 -> 2865/126/9; months 2194/577/229 -> 2938/60/2; band 3077/1204/219 -> 4425/72/3.

TWO PATIENTS ON ONE TEXT (3,000 invented texts, all with two patients)
Seen as two: old 1,215, new 1,447. 238 newly seen, 6 lost.

The held-out set was not run.
```

## What the builder says is worse

```text
KIT, rows: no line worse.

KIT, open: 3 lines worse, none in kg, months or band. In each a relative's age used to stop or change the reading of the line; it no longer does, and an older mistake shows:
- access right -> wrong, 1 (o3111, voice): 'CVL in place' gives a central line.
- tech blank -> wrong, 1 (o3262, typed): 'converted to GETA from MAC' gives General and MAC.
- emergency right -> wrong, 1 (o3677, note): 'stat CXR done' gives emergency.

READERS' LINES: band right -> blank, 7 answers on 2 lines.
- 'nineteen year old man TKA, aunt with difficult airway, 38 yo', all six doors. The old code had the right band only from the aunt's 38.
- 'fifty one year old woman lap appy, CRNA, 44 yo', board only.

LATER NOTE: kg right -> blank, 1 case. '72 yo M TKA' plus a later note 'father MI at 50 - 88 kg' now asks for the weight. Written on one line it still reads 88 kg.

MY GENERATOR
- Seed 1: 1 line; kg right -> blank 1 (board).
- Seed 6: 4 lines; kg right -> blank 4, band right -> blank 2.
- Seed 101 (almost no punctuation): 12 lines; kg right -> blank 13, kg right -> wrong 1, months right -> blank 5, band right -> blank 4. The wrong one is a voice text, 'L4-5 fusion 62 yo / nurse 50 kg / mother had MH ...', which now takes the nurse's 50 kg.
- Seed 103 (the same kind): 10 lines; kg right -> blank 7, months right -> blank 3, band right -> blank 9.

TWO PATIENTS: 6 of 1,215 texts that were seen as two now read as one. All 6 have a relative or an illness's years beside the ages, for example 'strabismus repair 62 yo MAC / TKA age 6, wife 60 yo here' on two lines.
```

## Notes for the next builder

```text
THE 22 REQUESTS. None was refused. Every line of theirs is right or blank, none wrong.
1.1 staff age after a comma: made. The board asks on the spoken 'fifty one' line.
1.2 spoken child age: band right on typed, note, voice, Siri and case-build; exact age asked; board asks both. The 'nineteen ... aunt' line asks everywhere, because the de-identifier masks 'nineteen' (other lane).
1.3 two spaces: made, and tested with two and three.
1.4, 1.5, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13: made, all their lines right.
1.6 dash, slash and bar as clause ends: made. On three board lines the band is right and the calculators' exact age is asked.
1.14 and 2.8 speed: made.
2.1, 2.2, 2.7: made, all right.
2.3 no commas: made. Three board lines ask the exact age.
2.4 relative as the patient beside a duration: made. One board line asks the exact age.
2.5 made, except 'TKA 58 yo 80 kg daughter drove, chemo 4 yrs', which asks for the age on every door.
2.6 made, except 'TURP 74y 80 kg, LMA 4, M 3', which asks for the age (and the weight on note and board).

OTHER LANE'S FILES, touched: maskNames.ts imports and calls agesOver89, so that a relative's age over 89 is masked however it is written. board.ts holds agesOver89 and the age and weight readers; one line also takes the patient's age out of the case's name when the age cut out first was a relative's. The merge with the names lane needs a look at both.

CASE-BUILD: neither utils/deidentify.ts nor utils/setupWords.ts is in the patch, so I did not run gen:case-build. No clinical value, dose or unit changed. No v1 file is touched. S-760, S-812, S-461, S-433, S-468, S-695 and S-639 were not built.

KNOWN LIMITS
- Text with almost no punctuation is where wrong numbers remain: 9 weights in each 1,500-line seed, nearly all a staff weight with no comma.
- Two patients still read as one, as before, on '8mo tubes, mom here, 58F TKA', 'hip fx 80y; T&A 4y' and 'TKA 71y' under 'hernia 5y'. This belongs with S-760. A two-patient set in the kit would have caught my regression.
```
