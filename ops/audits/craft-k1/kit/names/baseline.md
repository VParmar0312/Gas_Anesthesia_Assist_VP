# Names kit, session K1: the old code's score (95956b0e, wt/k1-old), 31 Dec 2026

All lines are invented. `sets/heldout.json` was scored once here by count; never read it line by line and never tune on it.

- `./compare.sh <new checkout>`: rows and open set, old against new, only what changed, counts by kind; 24 to 38 s measured with 6 parts (--heldout 45 s). `--all` prints every line. `--heldout` adds that set, counts only.
- `rowtable.ts new S-771` (after compare): the lines of one row that still fail. `why.ts new open form lost`: where words go.
- `parts.ts <checkout> <staff,staff> < lines`: what each rule finds by itself. `joins.ts` is S-783, `oldform.ts` the fifth part of S-775, `hang.ts` the time on long input.
- `rows.ts` and `gen.ts` (seeds 71 and 9203) write the sets. Run each from this folder with `../../../wt/k1-old/expo/node_modules/.bin/tsx`.
- `~` in an id is a line like the row's, written for this kit; without it the line is the row's own.

What the readers are: sheet = readCapture's clean text (typed line, paste); label = the started case's operation; board = the rows' labels; note = setCaseNotes; form = setNote (each section of the plan form is checked by the same call); message = cleanMessage with an age band; own = cleanPrivateFields (the log's own note); siri = toInboxItems; paste = the older detailed Paste a plan screen (applyReview with no taps, then parsePlanText; plain deidentify, so it keeps most names, but the resident checks the text there first, so `paste` is in the tables and not in a row's pass or fail); kept = the note kept in the background.

Read the tables with these in mind:
- The `rows` set is made of the faults, so its rates are high by design. The sets' phrases repeat (one phrase such as "Compazine, Zofran" weighs much), so compare old with new on one set; do not quote a rate as what a resident would see.
- The limit of 1.0 more word lost per 1,000 is about 25 words on open and about 25 on heldout. compare.sh prints that rate for the form reader; `summary.ts new open` gives it for each reader.
- A blank board-row attending in a note of several lines is the reader's design (the name stands on another line).
- "label" loses "lobectomy" of "VATS lobectomy" 42 times on open: Gas's own title is VATS, no fault.
- The message reader drops the age by design; "Foley is 16 F" and "Drain is 19 F" losing the size there is a fault.


### rows: 535 lines, 231 with a name, 1236 clinical words

| Reader | Lines that keep a part of a name | Clinical words lost | Lost per 1,000 |
|---|---|---|---|
| sheet | 162 of 231 (70.1%) | 74 of 1236 | 59.87 |
| note | 164 of 231 (71.0%) | 88 of 1236 | 71.20 |
| form | 164 of 231 (71.0%) | 88 of 1236 | 71.20 |
| message | 166 of 231 (71.9%) | 81 of 1236 | 65.53 |
| own | 162 of 231 (70.1%) | 74 of 1236 | 59.87 |
| siri | 162 of 231 (70.1%) | 74 of 1236 | 59.87 |
| paste | 203 of 231 (87.9%) | 65 of 1236 | 52.59 |
| label | 146 of 231 (63.2%) | 14 of 303 | 46.20 |
| board | 150 of 231 (64.9%) | 14 of 303 | 46.20 |
| kept | 19 of 231 (8.2%) | not scored | - |

| Field | Right | Blank | Wrong |
|---|---|---|---|
| attending, a doctor is named as his (sheet) | 23 of 30 | 7 | 0 |
| attending, a doctor is named as his (board row) | 21 of 28 | 7 | 0 |
| attending, none may be given (sheet) | 11 of 55 | 0 | 44 |
| attending, none may be given (board row) | 11 of 54 | 0 | 43 |
| age band (sheet) | 200 of 219 | 17 | 2 |
| age band (board row) | 195 of 216 | 19 | 2 |
| import cell | 7 of 17 | 8 | 2 |
| a room gone from form, case notes and message | 1 of 20 | - | 19 |
| a second pass changes nothing | 4 of 4 | - | 0 |
| the server copy refuses the cleaned sheet | - | - | 0 of 518 |

### open: 4200 lines, 2488 with a name, 24994 clinical words

| Reader | Lines that keep a part of a name | Clinical words lost | Lost per 1,000 |
|---|---|---|---|
| sheet | 546 of 2488 (21.9%) | 432 of 24994 | 17.28 |
| note | 595 of 2488 (23.9%) | 147 of 24994 | 5.88 |
| form | 595 of 2488 (23.9%) | 147 of 24994 | 5.88 |
| message | 614 of 2488 (24.7%) | 554 of 24994 | 22.17 |
| own | 546 of 2488 (21.9%) | 432 of 24994 | 17.28 |
| siri | 546 of 2488 (21.9%) | 432 of 24994 | 17.28 |
| paste | 1465 of 2488 (58.9%) | 159 of 24994 | 6.36 |
| label | 285 of 2488 (11.5%) | 42 of 2254 | 18.63 |
| board | 546 of 2488 (21.9%) | 0 of 2254 | 0.00 |
| kept | 15 of 2488 (0.6%) | not scored | - |

| Field | Right | Blank | Wrong |
|---|---|---|---|
| attending, a doctor is named as his (sheet) | 1655 of 1703 | 48 | 0 |
| attending, a doctor is named as his (board row) | 1454 of 1703 | 249 | 0 |
| attending, none may be given (sheet) | 976 of 1097 | 0 | 121 |
| attending, none may be given (board row) | 984 of 1097 | 0 | 113 |
| age band (sheet) | 2481 of 2800 | 303 | 16 |
| age band (board row) | 2057 of 2800 | 743 | 0 |
| a room gone from form, case notes and message | 97 of 232 | - | 135 |
| a second pass changes nothing | 700 of 700 | - | 0 |
| the server copy refuses the cleaned sheet | - | - | 0 of 4200 |

| Shape | Lines with a name | Keep a part (sheet) | Keep a part (form) | Words lost per 1,000 (sheet) | (form) |
|---|---|---|---|---|---|
| typed | 448 | 86 | 86 | 0.00 | 0.00 |
| board | 505 | 108 | 110 | 20.57 | 0.00 |
| note | 425 | 8 | 24 | 0.00 | 0.00 |
| plan | 381 | 128 | 159 | 64.97 | 31.56 |
| own | 347 | 158 | 158 | 15.69 | 3.16 |
| voice | 382 | 58 | 58 | 0.00 | 0.00 |

### heldout: 4200 lines, 2474 with a name, 25604 clinical words

| Reader | Lines that keep a part of a name | Clinical words lost | Lost per 1,000 |
|---|---|---|---|
| sheet | 546 of 2474 (22.1%) | 554 of 25604 | 21.64 |
| note | 582 of 2474 (23.5%) | 168 of 25604 | 6.56 |
| form | 582 of 2474 (23.5%) | 168 of 25604 | 6.56 |
| message | 604 of 2474 (24.4%) | 537 of 25604 | 20.97 |
| own | 546 of 2474 (22.1%) | 554 of 25604 | 21.64 |
| siri | 546 of 2474 (22.1%) | 554 of 25604 | 21.64 |
| paste | 1470 of 2474 (59.4%) | 323 of 25604 | 12.62 |
| label | 345 of 2474 (13.9%) | 0 of 2296 | 0.00 |
| board | 546 of 2474 (22.1%) | 0 of 2296 | 0.00 |
| kept | 22 of 2474 (0.9%) | not scored | - |

| Field | Right | Blank | Wrong |
|---|---|---|---|
| attending, a doctor is named as his (sheet) | 1609 of 1661 | 52 | 0 |
| attending, a doctor is named as his (board row) | 1394 of 1661 | 267 | 0 |
| attending, none may be given (sheet) | 976 of 1139 | 0 | 163 |
| attending, none may be given (board row) | 976 of 1139 | 0 | 163 |
| age band (sheet) | 2515 of 2800 | 269 | 16 |
| age band (board row) | 2111 of 2800 | 689 | 0 |
| a room gone from form, case notes and message | 102 of 247 | - | 145 |
| a second pass changes nothing | 700 of 700 | - | 0 |
| the server copy refuses the cleaned sheet | - | - | 0 of 4200 |

| Shape | Lines with a name | Keep a part (sheet) | Keep a part (form) | Words lost per 1,000 (sheet) | (form) |
|---|---|---|---|---|---|
| typed | 448 | 67 | 67 | 2.81 | 2.81 |
| board | 529 | 119 | 120 | 25.51 | 1.30 |
| note | 426 | 18 | 36 | 0.00 | 0.00 |
| plan | 358 | 139 | 156 | 64.18 | 10.06 |
| own | 349 | 139 | 139 | 28.66 | 13.70 |
| voice | 364 | 64 | 64 | 0.00 | 0.00 |

## S-783, joins.ts, 6,000 joins, seed 5

own: 53 of 6000 change on a second pass
notes: 60 of 6000 change on a second pass
form: 60 of 6000 change on a second pass

## S-775, fifth part, oldform.ts

items after the form is saved again: [["Patient: John Zebra, difficult airway",true],["Patient: [NAME], difficult airway",false]]
form holds the name: false | plan note: false | old ticked item keeps the name: true

## Time on long input, hang.ts, ms (the Mac was busy)

    text | findIdentifiers | cleanText | own | readCapture
    2,000 spaces | 0 | 2 | 1 | 9
    10,000 letters | 0 | 6 | 238 | 890
    10,000 of 'Aa ' | 96 | 203 | 279 | 329
    10,000 of 'is ' | 1 | 86 | 330 | 3616
    10,000 of '3, ' | 1 | 2 | 4 | 615
    10,000 of 'smith, j ' | 1 | 146 | 304 | 799
    10,000 of commas | 1 | 2 | 1233 | 68477
    10,000 of real words | 10 | 426 | 1097 | 1656

## Rows: how many lines fail on the old code

- S-771: 4 of 6 of the row's own lines fail, 40 of 62 like them
- S-769: 3 of 6 of the row's own lines fail, 24 of 38 like them
- S-779: 2 of 3 of the row's own lines fail, 12 of 17 like them
- S-780: 3 of 4 of the row's own lines fail, 6 of 26 like them
- S-613: 2 of 7 of the row's own lines fail, 0 of 2 like them
- S-426: 25 of 34 of the row's own lines fail, 0 of 0 like them
- S-427: 3 of 3 of the row's own lines fail, 6 of 18 like them
- S-460: 6 of 13 of the row's own lines fail, 8 of 11 like them
- S-817: 2 of 2 of the row's own lines fail, 6 of 6 like them
- S-777: 6 of 6 of the row's own lines fail, 10 of 10 like them
- S-778: 5 of 6 of the row's own lines fail, 16 of 27 like them
- S-776: 12 of 13 of the row's own lines fail, 15 of 23 like them
- S-781: 3 of 3 of the row's own lines fail, 6 of 8 like them
- S-784: 2 of 7 of the row's own lines fail, 1 of 8 like them
- S-770: 5 of 7 of the row's own lines fail, 14 of 26 like them
- S-782: 6 of 7 of the row's own lines fail, 17 of 29 like them
- S-775: 4 of 4 of the row's own lines fail, 4 of 11 like them
- S-709: 1 of 17 of the row's own lines fail, 23 of 40 like them
- S-711: 7 of 7 of the row's own lines fail, 3 of 10 like them
- S-785: 2 of 2 of the row's own lines fail, 3 of 4 like them
- S-783: 0 of 2 of the row's own lines fail, 0 of 0 like them

Each failing line: out/rows.old.txt
