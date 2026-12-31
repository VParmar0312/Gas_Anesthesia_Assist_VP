# K1 kit, numbers half: the old code (95956b0e) on each set

Measured on 31 Dec 2026. All lines and names are invented.

## Run

    cd /Users/viren/Developer/Gas-TestFlight/scratch/ultracode/k1/kit/numbers
    ./compare.sh <new checkout>            # rows and open: only the changed lines, counts by kind; 23 s measured
    ./compare.sh <new checkout> held       # once, at the end, by the reader. Never tune on it
    TSX=../../../wt/k1-old/expo/node_modules/.bin/tsx
    $TSX rows-report.ts out/rows.<checkout name>.jsonl            # each row, line by line
    $TSX report.ts sets/open.json out/open.<checkout name>.jsonl --shapes
    $TSX report.ts sets/open.json out/open.<checkout name>.jsonl --lines kg      # or months band asa tech access emergency names lost
    $TSX hang.ts <checkout>                # ms of each reader on long text
    $TSX make-rows.ts ; $TSX make-sets.ts  # write the sets again (seeds 101 and 90210; the same bytes each time)

## What a grade means

- right: the value is the truth, or the field is blank where the line does not say. blank: the line says it, nothing was read. wrong: another value.
- months and kg are what the case page gives its calculators (caseMeasures); band is the case's age band, null while it is asked.
- tech: an extra technique is wrong, a missing one blank. A board has no ASA class, emergency or lines of its own: not scored there.
- names: a patient's or relative's name anywhere on the kept page. Staff names ("nurse Ruth") are not counted.
- "lost": a word of the operation, the anesthetic or the labs that is not in the cleaned text (on a board: in the case's name).
- The truth of the open and held sets follows from how a line is built. Many lines carry something meant to mislead, more
  than real typing does, so the rates compare old with new; they are not an error rate in use.

## rows.json: 459 lines, 22 rows

| field | lines | right | blank | wrong |
|---|---:|---:|---:|---:|
| kg | 252 | 159 (63.1%) | 30 (11.9%) | 63 (25.0%) |
| kg on add | 12 | 4 (33.3%) | 0 (0.0%) | 8 (66.7%) |
| kg on board | 56 | 37 (66.1%) | 9 (16.1%) | 10 (17.9%) |
| kg on edit | 6 | 4 (66.7%) | 0 (0.0%) | 2 (33.3%) |
| kg on note | 79 | 48 (60.8%) | 12 (15.2%) | 19 (24.1%) |
| kg on olderadd | 4 | 4 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| kg on olderundo | 6 | 2 (33.3%) | 0 (0.0%) | 4 (66.7%) |
| kg on own | 6 | 2 (33.3%) | 0 (0.0%) | 4 (66.7%) |
| kg on planform | 7 | 3 (42.9%) | 0 (0.0%) | 4 (57.1%) |
| kg on remove | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| kg on typed | 73 | 52 (71.2%) | 9 (12.3%) | 12 (16.4%) |
| kg on undo | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| months | 238 | 142 (59.7%) | 58 (24.4%) | 38 (16.0%) |
| months on add | 12 | 8 (66.7%) | 0 (0.0%) | 4 (33.3%) |
| months on board | 49 | 28 (57.1%) | 19 (38.8%) | 2 (4.1%) |
| months on edit | 7 | 7 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| months on note | 79 | 46 (58.2%) | 20 (25.3%) | 13 (16.5%) |
| months on olderadd | 4 | 4 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| months on olderundo | 6 | 6 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| months on own | 6 | 2 (33.3%) | 0 (0.0%) | 4 (66.7%) |
| months on planform | 6 | 2 (33.3%) | 0 (0.0%) | 4 (66.7%) |
| months on remove | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| months on typed | 66 | 36 (54.5%) | 19 (28.8%) | 11 (16.7%) |
| months on undo | 2 | 2 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| band | 140 | 77 (55.0%) | 38 (27.1%) | 25 (17.9%) |
| band on add | 6 | 4 (66.7%) | 2 (33.3%) | 0 (0.0%) |
| band on board | 29 | 11 (37.9%) | 13 (44.8%) | 5 (17.2%) |
| band on csv | 8 | 8 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| band on note | 45 | 24 (53.3%) | 10 (22.2%) | 11 (24.4%) |
| band on own | 6 | 4 (66.7%) | 2 (33.3%) | 0 (0.0%) |
| band on planform | 6 | 4 (66.7%) | 2 (33.3%) | 0 (0.0%) |
| band on typed | 40 | 22 (55.0%) | 9 (22.5%) | 9 (22.5%) |
| asa | 18 | 14 (77.8%) | 4 (22.2%) | 0 (0.0%) |
| asa on note | 9 | 7 (77.8%) | 2 (22.2%) | 0 (0.0%) |
| asa on typed | 9 | 7 (77.8%) | 2 (22.2%) | 0 (0.0%) |
| tech | 90 | 70 (77.8%) | 6 (6.7%) | 14 (15.6%) |
| tech on board | 44 | 34 (77.3%) | 3 (6.8%) | 7 (15.9%) |
| tech on note | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) |
| tech on typed | 45 | 35 (77.8%) | 3 (6.7%) | 7 (15.6%) |
| access | 20 | 12 (60.0%) | 0 (0.0%) | 8 (40.0%) |
| access on note | 10 | 6 (60.0%) | 0 (0.0%) | 4 (40.0%) |
| access on typed | 10 | 6 (60.0%) | 0 (0.0%) | 4 (40.0%) |
| emergency | 16 | 8 (50.0%) | 2 (12.5%) | 6 (37.5%) |
| emergency on note | 8 | 4 (50.0%) | 1 (12.5%) | 3 (37.5%) |
| emergency on typed | 8 | 4 (50.0%) | 1 (12.5%) | 3 (37.5%) |
| category | 6 | 2 (33.3%) | 4 (66.7%) | 0 (0.0%) |
| category on note | 3 | 1 (33.3%) | 2 (66.7%) | 0 (0.0%) |
| category on typed | 3 | 1 (33.3%) | 2 (66.7%) | 0 (0.0%) |
| site | 17 | 14 (82.4%) | 3 (17.6%) | 0 (0.0%) |
| site on csv | 17 | 14 (82.4%) | 3 (17.6%) | 0 (0.0%) |
| title | 2 | 1 (50.0%) | 0 (0.0%) | 1 (50.0%) |
| title on board | 1 | 0 (0.0%) | 0 (0.0%) | 1 (100.0%) |
| title on typed | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) |
Lines 459, errors 0.

| row | lines | wrong | blank | must stay | of those not right |
|---|---:|---:|---:|---:|---:|
| S-819 | 23 | 16 | 3 | 11 | 0 |
| S-820 | 9 | 9 | 0 | 3 | 0 |
| S-751 | 16 | 6 | 10 | 5 | 0 |
| S-752 | 7 | 6 | 0 | 2 | 0 |
| S-757 | 6 | 0 | 6 | 2 | 0 |
| S-753 | 6 | 1 | 5 | 5 | 0 |
| S-816 | 42 | 36 | 0 | 13 | 1 |
| S-428 | 9 | 6 | 0 | 6 | 0 |
| S-754 | 6 | 0 | 6 | 6 | 0 |
| S-755 | 9 | 0 | 9 | 6 | 3 |
| S-756 | 9 | 0 | 9 | 5 | 0 |
| S-758 | 6 | 0 | 6 | 3 | 0 |
| S-809 | 4 | 4 | 0 | 4 | 0 |
| S-654 | 27 | 0 | 7 | 3 | 0 |
| S-696 | 10 | 8 | 0 | 3 | 0 |
| S-760 | 8 | 2 | 0 | 4 | 0 |
| S-812 | 4 | 4 | 0 | 4 | 0 |
| S-461 | 60 | 12 | 10 | 18 | 0 |
| S-433 | 22 | 10 | 2 | 6 | 0 |
| S-468 | 28 | 6 | 4 | 10 | 0 |
| S-695 | 8 | 1 | 0 | 4 | 0 |
| S-639 | 8 | 0 | 3 | 9 | 0 |

Line by line: out/rows-baseline.txt. The four "must stay" lines that are blank today are the age of "T&A 4yo, grandma 70F 66 kg" (three doors)
and of "C/S, mom 31F 82 kg" on a board; they may get better, not wrong.

## open.json: 4,200 lines, seed 101

| field | lines | right | blank | wrong |
|---|---:|---:|---:|---:|
| kg | 4200 | 3897 (92.8%) | 218 (5.2%) | 85 (2.0%) |
| kg on board | 681 | 653 (95.9%) | 22 (3.2%) | 6 (0.9%) |
| kg on note | 1058 | 940 (88.8%) | 75 (7.1%) | 43 (4.1%) |
| kg on own | 348 | 321 (92.2%) | 19 (5.5%) | 8 (2.3%) |
| kg on planform | 363 | 331 (91.2%) | 23 (6.3%) | 9 (2.5%) |
| kg on typed | 1410 | 1343 (95.2%) | 53 (3.8%) | 14 (1.0%) |
| kg on voice | 340 | 309 (90.9%) | 26 (7.6%) | 5 (1.5%) |
| months | 4200 | 3873 (92.2%) | 301 (7.2%) | 26 (0.6%) |
| months on board | 681 | 595 (87.4%) | 85 (12.5%) | 1 (0.1%) |
| months on note | 1058 | 981 (92.7%) | 67 (6.3%) | 10 (0.9%) |
| months on own | 348 | 332 (95.4%) | 16 (4.6%) | 0 (0.0%) |
| months on planform | 363 | 351 (96.7%) | 10 (2.8%) | 2 (0.6%) |
| months on typed | 1410 | 1291 (91.6%) | 107 (7.6%) | 12 (0.9%) |
| months on voice | 340 | 323 (95.0%) | 16 (4.7%) | 1 (0.3%) |
| band | 4200 | 3975 (94.6%) | 208 (5.0%) | 17 (0.4%) |
| band on board | 681 | 630 (92.5%) | 51 (7.5%) | 0 (0.0%) |
| band on note | 1058 | 1004 (94.9%) | 49 (4.6%) | 5 (0.5%) |
| band on own | 348 | 334 (96.0%) | 13 (3.7%) | 1 (0.3%) |
| band on planform | 363 | 356 (98.1%) | 7 (1.9%) | 0 (0.0%) |
| band on typed | 1410 | 1324 (93.9%) | 76 (5.4%) | 10 (0.7%) |
| band on voice | 340 | 327 (96.2%) | 12 (3.5%) | 1 (0.3%) |
| asa | 1018 | 895 (87.9%) | 123 (12.1%) | 0 (0.0%) |
| asa on note | 381 | 327 (85.8%) | 54 (14.2%) | 0 (0.0%) |
| asa on typed | 519 | 464 (89.4%) | 55 (10.6%) | 0 (0.0%) |
| asa on voice | 118 | 104 (88.1%) | 14 (11.9%) | 0 (0.0%) |
| tech | 3489 | 3339 (95.7%) | 66 (1.9%) | 84 (2.4%) |
| tech on board | 681 | 656 (96.3%) | 13 (1.9%) | 12 (1.8%) |
| tech on note | 1058 | 1004 (94.9%) | 22 (2.1%) | 32 (3.0%) |
| tech on typed | 1410 | 1352 (95.9%) | 25 (1.8%) | 33 (2.3%) |
| tech on voice | 340 | 327 (96.2%) | 6 (1.8%) | 7 (2.1%) |
| access | 1251 | 1221 (97.6%) | 2 (0.2%) | 28 (2.2%) |
| access on note | 470 | 459 (97.7%) | 0 (0.0%) | 11 (2.3%) |
| access on typed | 621 | 606 (97.6%) | 0 (0.0%) | 15 (2.4%) |
| access on voice | 160 | 156 (97.5%) | 2 (1.3%) | 2 (1.3%) |
| emergency | 2808 | 2712 (96.6%) | 2 (0.1%) | 94 (3.3%) |
| emergency on note | 1058 | 1016 (96.0%) | 0 (0.0%) | 42 (4.0%) |
| emergency on typed | 1410 | 1365 (96.8%) | 1 (0.1%) | 44 (3.1%) |
| emergency on voice | 340 | 331 (97.4%) | 1 (0.3%) | 8 (2.4%) |

Names: 16 of 1231 name words kept, on 16 of 1001 lines with a name.
Clinical words lost: 29 of 8775, 3.30 per 1,000.
Lines 4200, errors 0.

## held.json: 4,200 lines, seed 90210, other words. Never tune on it; only these totals were looked at

| field | lines | right | blank | wrong |
|---|---:|---:|---:|---:|
| kg | 4200 | 3961 (94.3%) | 175 (4.2%) | 64 (1.5%) |
| kg on board | 678 | 663 (97.8%) | 11 (1.6%) | 4 (0.6%) |
| kg on note | 1059 | 930 (87.8%) | 88 (8.3%) | 41 (3.9%) |
| kg on own | 318 | 292 (91.8%) | 23 (7.2%) | 3 (0.9%) |
| kg on planform | 343 | 314 (91.5%) | 24 (7.0%) | 5 (1.5%) |
| kg on typed | 1453 | 1419 (97.7%) | 25 (1.7%) | 9 (0.6%) |
| kg on voice | 349 | 343 (98.3%) | 4 (1.1%) | 2 (0.6%) |
| months | 4200 | 3853 (91.7%) | 312 (7.4%) | 35 (0.8%) |
| months on board | 678 | 606 (89.4%) | 72 (10.6%) | 0 (0.0%) |
| months on note | 1059 | 961 (90.7%) | 89 (8.4%) | 9 (0.8%) |
| months on own | 318 | 301 (94.7%) | 16 (5.0%) | 1 (0.3%) |
| months on planform | 343 | 325 (94.8%) | 18 (5.2%) | 0 (0.0%) |
| months on typed | 1453 | 1330 (91.5%) | 99 (6.8%) | 24 (1.7%) |
| months on voice | 349 | 330 (94.6%) | 18 (5.2%) | 1 (0.3%) |
| band | 4200 | 3956 (94.2%) | 230 (5.5%) | 14 (0.3%) |
| band on board | 678 | 624 (92.0%) | 54 (8.0%) | 0 (0.0%) |
| band on note | 1059 | 983 (92.8%) | 73 (6.9%) | 3 (0.3%) |
| band on own | 318 | 308 (96.9%) | 9 (2.8%) | 1 (0.3%) |
| band on planform | 343 | 332 (96.8%) | 9 (2.6%) | 2 (0.6%) |
| band on typed | 1453 | 1371 (94.4%) | 76 (5.2%) | 6 (0.4%) |
| band on voice | 349 | 338 (96.8%) | 9 (2.6%) | 2 (0.6%) |
| asa | 1005 | 891 (88.7%) | 114 (11.3%) | 0 (0.0%) |
| asa on note | 380 | 342 (90.0%) | 38 (10.0%) | 0 (0.0%) |
| asa on typed | 498 | 436 (87.6%) | 62 (12.4%) | 0 (0.0%) |
| asa on voice | 127 | 113 (89.0%) | 14 (11.0%) | 0 (0.0%) |
| tech | 3539 | 3453 (97.6%) | 38 (1.1%) | 48 (1.4%) |
| tech on board | 678 | 672 (99.1%) | 3 (0.4%) | 3 (0.4%) |
| tech on note | 1059 | 1023 (96.6%) | 17 (1.6%) | 19 (1.8%) |
| tech on typed | 1453 | 1414 (97.3%) | 15 (1.0%) | 24 (1.7%) |
| tech on voice | 349 | 344 (98.6%) | 3 (0.9%) | 2 (0.6%) |
| access | 1229 | 1192 (97.0%) | 3 (0.2%) | 34 (2.8%) |
| access on note | 458 | 443 (96.7%) | 0 (0.0%) | 15 (3.3%) |
| access on typed | 615 | 597 (97.1%) | 3 (0.5%) | 15 (2.4%) |
| access on voice | 156 | 152 (97.4%) | 0 (0.0%) | 4 (2.6%) |
| emergency | 2861 | 2808 (98.1%) | 2 (0.1%) | 51 (1.8%) |
| emergency on note | 1059 | 1040 (98.2%) | 0 (0.0%) | 19 (1.8%) |
| emergency on typed | 1453 | 1424 (98.0%) | 2 (0.1%) | 27 (1.9%) |
| emergency on voice | 349 | 344 (98.6%) | 0 (0.0%) | 5 (1.4%) |

Names: 18 of 1229 name words kept, on 18 of 1020 lines with a name.
Clinical words lost: 13 of 11951, 1.09 per 1,000.
Lines 4200, errors 0.

Clinical words lost on typed, note and board lines only: open 7 of 7,831 (0.89 per 1,000), held 5 of 10,663 (0.47). The rest are lost by the
dictation door, where the de-identified text of a voice note leaves out "labs sent stat". The rule of the session (at most 1.0 more per 1,000)
is against the totals in the tables.

## Long text, in ms (the rule: under 100)

The old code is already over on several, so compare with these. One run each, on a Mac with other work running (load 19).

text	weightSaid	ageSaid	ownAges	parseCaseText	parseBoardLine	deidentify	readCapture
2,000 spaces	121	129	126	244	3	0	411
2,000 spaces after mom	34	76	73	177	3	0	6
10,000 x	0	1	0	2	161	0	595
10,000 of 'mom '	2	2	1	154	258	1	849
10,000 of '17 kg '	109	2	1	277	23	1	577
10,000 of '4yo '	1	1	1	325	161	121	953
10,000 of 'father MI at '	1	2	1	151	303	1	1036
10,000 of 'no spinal '	1	1	1	516	675	1	2528
10,000 digits	0	1	0	3	1	1	9
a note of 10,000	7	4	4	14	74	4	443
