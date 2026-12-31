# K1, names: where it stands

31 December 2026. Built and mended twice after two readers each time. The last read of the final version was not finished when this was written: its result is added here if it came in time.
The code is on `claude/craft-k1`, on top of the ages and weights. Not in `main`. Every line and name here is invented.

## The two units joined

Both changed `content/acgme/parsePlan.ts`; the join is made there. Two tests are red on the joined code:
- `age-numbers-k1.test.ts`, S-755: "T&A 4yo, grandma 70F 66 kg" now gives 48 months where the unit alone had to ask. That is the right answer: correct the fixture.
- `names-k1-n1.test.ts`, S-817: "TKA 91yr stepdaughter Maria" gives no age band; the names unit reads 91 as the patient's. The numbers unit lets an age right before a relative be hers. "TKA 70yo, stepson Darnell 40M"
  must stay 70. Settle it in `whoseAges` when the numbers unit is mended.

## Rows

- S-771: done. Left: Surnames that are also words of the case stay when glued: 88 of 811 in capitals, 149 of 811 in small letters (Block, Bone, Drain, Finger).
- S-817: done. Left: Nothing known.
- S-769: done. Left: The 94 are surnames that are words of the case.
- S-779: done. Left: The rest are surnames that are words of the case, in capitals or small letters.
- S-780: done. Left: 97 surnames that are words of the case stay.
- S-613: done. Left: Nothing known.
- S-426: part. Left: '62M example lap chole' stays: 'example' is an everyday word in Gas's lists. Pena, Ray, Warren, Wells and Winter stay before GETA (see notes).
- S-427: done. Left: 10 setup titles that are surnames alone or nearly so still go before the age, as on the base (Bentall, Cushing, Graves, Mumford, Von Langenbeck).
- S-460: done. Left: 77 of 811 word surnames in small letters stay beside a listed first name (Mary stone, Mary block).
- S-709: done. Left: Nothing known.

## Counts, old code then new, as the builder reports them

```text
OPEN SET (4,200 lines, 2,488 with a name, 24,994 clinical words), old to new.
Lines that keep part of a name: sheet, own note and Siri 546 to 335; form and case notes 595 to 376; message 614 to 371; paste 1465 to 1386; label 285 to 198; board 546 to 335; kept 15 to 15.
Clinical words lost per 1,000: sheet, own and Siri 17.28 to 6.00; form and notes 5.88 to 0.20; message 22.17 to 15.92; paste 6.36 to 2.04; label 18.63 to 18.63; board 0 to 0. No reader loses more, so the 1.0 limit holds.
Attending named as his: sheet 1655 to 1665 of 1703 right, board row 1454 to 1464. None may be given: 976 and 984 of 1097, unchanged.
Age band: sheet 2481 to 2497 of 2800 right (blank 303 to 287, wrong 16 to 16); board row 2057 to 2073 (wrong 0).
Second pass changes nothing: 700 of 700. Server refuses the cleaned sheet: 0.

ROW SET (535 lines, 231 with a name, 1,236 clinical words), old to new.
Lines that keep part of a name: sheet, own and Siri 162 to 33; form and notes 164 to 33; message 166 to 33; paste 203 to 174; label 146 to 24; board 150 to 24; kept 19 to 12.
Words lost per 1,000: sheet 59.87 to 11.33; form 71.20 to 19.42; message 65.53 to 24.27; label 46.20 to 6.60.
Most lines still wrong belong to the next units.

eval:deid: 252 of 252, 0 missed, 0 false positives. The held-out set was not opened or run.
```

## Worse, as the builder reports it

```text
OPEN SET: 0 lines worse of 549 changed (434 better, 115 to read).

ROW SET: 1 line worse of 225 changed. S-460.8 'OR 10 0730 45 yo M Smith': the kit scores the row's age 'blank to none'. The name is now gone, and with no case on the line there is no row left to carry an age. The sheet's age goes from blank to the right band.

MY OWN SWEEPS, outside the kit:
- Words that are the case and also a rare surname now stay where the old code took them. '{Word} 45F GETA': 7 of 811 in form and notes (Colon, Finger, Hands, Pain, Peel, Staples or Spikes among them), 2 of 811 in sheet and message. The same 7 in '{Word} J | 45F', 'TKA with {Word} 62M' and 'daughter {Word} at bedside'. This follows ruling 1.
- '{NAME} IDDM TKA': 3 of 811 newly kept, 73 to 18 in all. '{Name}, Mary 62F TKA': 2 of 811 (Pain, Peel).
- Of the 346 words in the old CASE_SURNAME and NAME_TOO lists, 39 are newly taken before the age by sheet, message and label (228 at the last review). All are surnames, such as Bland, Meek, Osler, Goldberg, Macintosh.
- With no age on the line a word that is also a common surname now goes in its own part: 'TKA, Short', 'lap chole, Park', 'lap chole, West', 'TAVR, Edwards' (the valve maker).

SPEED: see checks.
```

## Checks and speed

```text
Full checks through heavy.sh, last run on the code in the patch: typecheck 0, lint 0, content:check 0, tests 4914 of 4914, e2e 208 of 208. Logs: scratch/ultracode/k1/logs/k1-n1-*.log. I ran them three times, not once: the first had 4 failures and the second 1. I fixed two in the code and changed two tests (see tests).

compare.sh on rows and open: run again after the last product change. eval:deid the same. The patch applies cleanly to 95956b0e in a separate index; it is staged, not committed.

hang.ts, limit 100 ms, does NOT pass, and did not on the base. 10,000 characters, base and new run one after the other, ms:
- findIdentifiers: at or under 111 in most runs in both; 'Aa ' was 102 base, 75 new, and 176 in a later busy run.
- cleanText: 'Aa ' 225 and 334; real words 184 and 150.
- own note: one long word 236 and 670; 'smith, j ' 327 and 1169; real words 394 and 1163.
- readCapture: commas 17770 and 17406; 'is ' 3776 and 3896; 'smith, j ' 900 and 3681; real words 792 and 2620.
2,000 spaces: 15 or less everywhere.
So own note and readCapture are about 3 times slower than the base on some texts in this script. In a separate process the same own-note calls take 235 and 250. A profile puts most of the time in withoutPast (parseCaseText.ts), which builds a large pattern on every call; my best explanation, not proven, is that the engine keeps that pattern in its slow form once more patterns are in use. The commas case is parsePlan.ts. Both belong to the other lane, so I left them. I shortened the text four of my own rules read.
```

## Notes and open questions for the next builder

```text
REQUESTS. All 8 of the first reader and all 12 of the second are built, with these limits:
- First 5 and second 3 (CASE_SURNAME): the edit was not refused this time. The list is split as ruling 1 asks.
- Second 4: Pena, Ray, Warren, Wells and Winter still stay in '62M Pena GETA'. The base test 'no operation or short form is lost in any of five places' pins them as operations, and I did not weaken it. They go before an epidural, in labor and before an operation. Crawford and Ng go before GETA too.
- Second 7: ROSS-62M-TKA is mended. 'Ross-8M-GETA' still becomes '[NAME] - 8M GETA'. I kept that because the base already takes Ross from 'Ross 8M GETA', so the joined form now agrees with the spaced one.
- First 7: glued names under three letters stay (62MXU).
- McGrath before an age now stays in every reader, as the laryngoscope.

FOR THE OWNER: utils/deidentify.ts and the word lists changed and npm run gen:case-build was run, so the edge functions have to be redeployed.

SERVER COPY: deidentify alone still leaves 'K Kaur' in 'Patient: John K Kaur, TKA', and most single surnames, as on the base. The app cleans the text before it is sent.

OTHER LANE: parsePlan.ts is touched (KIN_NAME and agesOf, for step-son and step-daughter), from the earlier round. Nothing in parseCaseText.ts or planRead.ts.

NEXT UNITS, not built. Cured by the shared rules: S-783 (0 of 2 own lines fail) and S-782 (0 of 7; 'GETA with Foley' and 'GETA with Swan' among the lines like them still lose the device). Own lines still failing: S-777 6 of 6, S-778 5 of 6, S-776 12 of 13, S-781 3 of 3, S-784 2 of 7, S-770 5 of 7, S-775 3 of 4, S-711 7 of 7, S-785 2 of 2.

Stored cases are not rewritten. No clinical value changed. All names and lines are invented.

Pena, Ray, Warren, Wells and Winter before GETA alone: keep them as operations, as the base test pins, or read them as the patient as ruling 3 says for Jones? If nothing is decided they stay, so a patient with one of those names stays on such a line.
withoutPast in parseCaseText.ts builds its pattern on every call and takes most of the time on long text. May the other lane build it once and keep it? If not, 10,000 characters stay well over the 100 ms limit, as on the base.
```
