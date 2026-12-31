# How to read the anesthesia textbooks

The method below read all 313 PDFs in the Drive folder "Anesthesia Reference" during lag-anesthesia-subi Phase A
(13 Nov 2026) and was used for every content, simulator and machine row in Phases B–D. It was re-checked on
27 Nov 2026 in studio-hq (one AHA sheet downloaded, size-matched, extracted and rendered, then deleted).
Exact tool calls: [`scripts/fetch.md`](scripts/fetch.md).

---

## The five rules

1. **Never commit textbook files or extracted text** to any repository. Everything below happens in the session's
   scratch directory, which is deleted with the session.
2. **Never re-list the Drive folders.** The search tool returns full metadata per file (about 600 tokens each; the full
   folder is about 190,000 tokens). Every file ID is in the private list (D-149; [`scripts/fetch.md`](scripts/fetch.md)).
3. **Download only what the current row needs.** Find the chapter in [`REFERENCE-INDEX.md`](REFERENCE-INDEX.md)
   ("Starts in" gives the file prefix and the page inside it), then download that file and, if the chapter runs on,
   the next one.
4. **Cite what you read:** book, edition, chapter (and table or figure number when you use one), using the edition in
   `DRIVE-FILES.csv`, which comes from the files themselves.
5. **Summarize in original words.** Quote a sentence only as evidence for a correction, and only in a ledger note.

## Steps

### 1. Pick the files

- `REFERENCE-INDEX.md` → the book's section → the chapter row → "Starts in" (for example `95_` p38 = file `95_`,
  page 38 of that file). The reverse lookup at the end maps a site unit to chapters.
- The private list (`scripts/fetch.md`) → the row with that `ledger_label` and `file_prefix` → `drive_file_id`.
- Or list the IDs not yet on disk for one or more books:
  `SCRATCH=$SCRATCH python3 ops/knowledge/anesthesia/scripts/ingest.py --todo 'Morgan & Mikhail 7e'`.

### 2. Download by file ID

- Use the Google Drive connector's **download** tool (`download_file_content`) with `fileId`. Each PDF is saved to the
  session's tool-results folder as `mcp-Google_Drive-blob-<n>.pdf` (the name is not kept) and the call returns quickly.
- **Batch:** 15–20 download calls in one message worked in Phase A. If any call fails with a size or connection error,
  fall back to one file per call. In 313 downloads there was one 60-second timeout, which succeeded on retry.
- Do not use the "read file content" tool for PDFs: it returns the text into the conversation, which costs far more
  context and keeps no page structure.

### 3. File and extract in scratch

```sh
export SCRATCH=<the session scratchpad>
export DRIVE_BLOBS=<the tool-results folder named in the download result>
python3 ops/knowledge/anesthesia/scripts/ingest.py
```

`ingest.py` matches each blob to its CSV row by byte size, copies it to `$SCRATCH/books/<book>/<prefix>.pdf`, runs
`pdftotext -layout` into `$SCRATCH/txt/<book>/<prefix>.txt`, and deletes the blob. Run any Python that reads these
files with `python3 -I`, from outside the scratch folders.

### 4. Read

- **Tables and page layout:** `pdftotext -layout` (what `ingest.py` writes) keeps table columns.
- **Prose:** plain `pdftotext <pdf> <txt>` gives a better reading order for running text.
- **Pages:** `pdftotext` separates pages with form feeds (`\f`); split on them to get page N of a file.
- **Find a heading or table:** search the text for the chapter title or `TABLE 9–3`.
- **Image-only pages** (tables printed as images, five AHA sheets: PALS Tachyarrhythmia, BLS Child FBAO, BLS Infant
  FBAO, Pediatric BLS Figures 9 and 10): render the page and look at it:
  `pdftoppm -f <page> -l <page> -r 75 -png <pdf> $SCRATCH/png/<name>`; then open the PNG with the image reader.
  75 dpi is enough to read a table and keeps the image small.
- `pdfinfo <pdf>` gives the page count; compare with `page_count` in the CSV to confirm the right file.

### 5. Record

- In the ledger row: the chapters read, what was confirmed, corrected (old → new, source) or expanded, and what was not
  checked. Evidence for a read file is metadata only ("opened: 94 pp, text extracted").
- Differences between sources go to `ops/CLINICAL-REVIEW.md`; corrections go to `ops/CORRECTIONS.md`
  (`ops/standards/CLINICAL-CONTENT.md` §2).

## Which books for which work

From lag-anesthesia-subi's handoff, still the best starting set:

| Work | Books |
|---|---|
| Drug cards | Morgan & Mikhail 7e, Stoelting 6e |
| Learn pages, physiology | Miller's Basics 8e, Morgan & Mikhail, Barash 9e, subspecialty books |
| Crisis scenarios | Gaba 3e (event by event), Stanford Emergency Manual v4.4, Stoelting, Nunn 8e, AHA 2025 sheets |
| Anesthesia machine | Ehrenwerth (2nd ed. in the folder), MGH Equipment 1e, Morgan & Mikhail ch 2–4 |
| Surgical procedures, case prep | Jaffe 6e |
| Obstetric, neuro, regional, TEE | Chestnut 6e, Cottrell & Patel 6e, Hadzic Self-Assessment (check only; no questions reused), Practical TEE 2e |

**Not in the folder:** the full *Miller's Anesthesia*, *Kaplan's Cardiac Anesthesia*, the *Stanford CA-1 Guide 2022*.
Barash 9e serves as the comprehensive text.

## Adding a book

1. Upload it, split into files under 5 MB, into a new subfolder (file names `<first PDF page>_<folder>.pdf`).
2. List **only that subfolder** once and add one CSV row per file (book, edition from the title page, folder ID, prefix,
   file ID, pages, size). Open each file once to fill `page_count` and `chapters_covered`.
3. Add a chapter map section to `REFERENCE-INDEX.md` and regenerate the Drive copy (`scripts/drive_copy.py`).
