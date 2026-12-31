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
  than The POCUS Atlas (D-40): Gas may later have paid features (ideas in `ops/FEEDBACK-LOG.md` part 3).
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
5. Note the image in `ops/CLINICAL-REVIEW.md` if it shows anatomy that a clinician should check.

## H-35 original atlas production

1. Start with a block ID and an asset role. Choose area illustration, probe position, acquired still, or a label layer over a still. Record what the image should teach, its cited reference, the orientation and the features a clinician needs to check. For a commissioned illustration get written rights for offline redistribution, modification and attribution. Do not trace textbook figures.
2. For an original ultrasound the owner must have the subject’s consent for the intended use. Keep the permission and original outside this repository. Never send a raw acquisition to a coding session. Work locally from an independently de-identified export. Inspect all edges, overlays, reflections and metadata. Reject anything identifiable, uncertain, or carrying a facility mark. Do not include consent paperwork in the app.
3. Keep the master separate from distribution copies. Draw positioning art on separate layers for equipment, orientation and labels. Mark an illustration as such in its title. For a scan, record marker direction and side from the source. Keep the original pixels and field of view identical between plain and annotated versions. Never manufacture a plain frame by erasing existing labels. If orientation or registration is uncertain, withhold the new pairing and document the gap.
4. At phone size and zoomed in, compare both frames against the permitted source. Check probe or marker direction, label endpoints, contrast, mirroring, caption, landmark reading order and the return to the case. Log the clinical review in `ops/CLINICAL-REVIEW.md`. Only the actual reviewer may supply review evidence. Pixel dimensions alone cannot prove registration.
5. Before the first original enters the app, extend the POCUS-only credit mapping, viewer credit and associated tests to select the explicit record per asset. Reject any missing record. Never inherit the Atlas license for an original. Retain the existing D-40 checks on every Atlas file.

### Verify bundled stills offline

From `expo/` with Playwright Chromium installed run `node --import tsx scripts/measureAtlas.ts`. The browser decodes local bytes offline. It compares intrinsic dimensions, SHA-256, byte sizes, display roles, pairings, links and rights with [the inventory](../audits/atlas.tsv). The report is review evidence outside the app. Only after inspecting intentional asset or credit changes, regenerate with `--write`, review the TSV diff and run `npm run check`. The normal tests check the pinned bytes against both the catalog and the Metro aspect ratios without a browser. A matching hash carries no clinical or legal approval.

### Check a candidate before adding it to Git

H-35b checks only the container of an independently de-identified **distribution copy** on the owner's machine. Keep the original and permission records outside the repository. From `expo/`, use a local copy with a neutral filename.

```sh
node --import tsx scripts/checkAtlasExport.ts < /path/to/distribution-copy.jpg
```

The command reads standard input locally and reports no filename or metadata values. It accepts baseline or progressive JPEG with an optional thumbnail-free JFIF header, or PNG with only layout, palette, transparency, image data and end chunks. It rejects application metadata, comments, extra headers and trailing bytes. If it fails, inspect the source locally and export a new copy from the permitted master. Verify color, side and marker orientation after conversion. Never strip metadata from a master to pass a check.

The inventory and offline decoder use the same checks. Only listed regular files belong under `assets/images/regional`. This check cannot establish consent, copyright, clinical accuracy, image registration or absence of identifying pixels. Keep the visual and source review above even when the container passes.

### Original interface artwork

| Work | Author and licence | Source and use |
|---|---|---|
| Calendar and checklist | Gas, Original (Gas) | [CaseDateBanner.tsx](../../expo/components/ui/CaseDateBanner.tsx), drawn in SVG for Start a case. Decorative. No scan or third-party artwork. |
| Anesthesia machine | Gas, Original (Gas) | [PlanArt.tsx](../../expo/components/ui/PlanArt.tsx), drawn in SVG for Start a case on Plan. Decorative. |
| Gas's mark | Gas, Original (Gas) | [GasMark.tsx](../../expo/components/ui/GasMark.tsx), a flow tube and its float, drawn in SVG; the crash screen, a page that does not exist and an empty state with no drawing of its own. Decorative. |
| Clipboard, logbook, star, person, magnifier, tray | Gas, Original (Gas) | [spots.tsx](../../expo/components/ui/spots.tsx), six drawings for empty pages, in SVG. Decorative. |
