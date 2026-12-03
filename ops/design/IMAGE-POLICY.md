# Image licence policy (H-02, D-10)

**Rule (owner decision D-10):** Gas ships only images that are openly licensed or original, with a licence record for
each one. This file says what that means in practice. The record list is `expo/content/imageCredits.ts`; the test is
`expo/tests/image-licences.test.ts`; credits are shown in the app under Today → Preferences & data → Image credits.

## Allowed

| Licence | Conditions Gas must meet |
|---|---|
| Original (Gas) | Made for Gas: drawn, rendered or scanned by the owner or a commissioned person, with their written agreement that Gas may use it. Ultrasound images only from scans the subject consented to, with no identifiers on the image (D-07, H-35) |
| CC0 1.0, public domain | Record the source; credit is optional but given |
| CC BY 3.0 / 4.0 | Credit title, author, source and licence (TASL); say what was changed |
| CC BY-SA 3.0 / 4.0 | As CC BY, and the changed image is itself released under the same licence; keep the original file and the change list |
| CC BY-NC 4.0, The POCUS Atlas only (D-40) | As CC BY, and only while Gas is free with no ads or paid features (D-03); replace these images before any commercial use |

## Not allowed

- Any image without a licence that permits reuse in a free app: "free to view" or "for education" is not a licence.
- NoDerivatives (ND) licences (labels and crops are derivatives), and NonCommercial (NC) licences from any source other
  than The POCUS Atlas (D-40): Gas may later have paid features (OWNER-REVIEW §E).
- Copyrighted atlases and textbooks: NYSORA, textbook figures (the studio library is for reading and citing only),
  publisher sites, AHA algorithm figures without written permission (GAS2-19). The test bars the hosts in
  `BARRED_SOURCES`.
- Images of real patients that could identify them, or any image with a name, date, MRN or institution burned in.

## One record per image

`file`, `title`, `author`, `sourceUrl`, `licence`, `changes` (cropped, labels added, colours; or "none") and `usedIn`.
Gas's own app icons are listed in `APP_ICON_FILES` and need no record.

## Workflow for a new image

1. Find or make it (H-03 sourcing, H-35 original production).
2. Check the licence on the source page itself, not a search engine summary; save the page URL.
3. Add the file under `expo/assets/images/` and its record to `imageCredits.ts` in the same commit.
4. `npm test` must pass (`tests/image-licences.test.ts`).
5. Note the image in `ops/TESTFLIGHT-REVIEW.md` if it shows anatomy that a clinician should check.
