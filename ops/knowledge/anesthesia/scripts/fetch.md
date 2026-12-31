# Fetching textbook files: exact calls

What worked, with numbers. Method and rules: [`../HOW-TO-READ.md`](../HOW-TO-READ.md).

**The Drive IDs are private since 31 Dec 2026 (D-149): this repository is public.** The list with IDs is `_GAS-DRIVE-FILES.csv` in the
Drive folder "Anesthesia Reference" (owner only). Find it with one `search_files` query (`title contains '_GAS-DRIVE-FILES'`), download it to
`scratch/private/DRIVE-FILES.csv` (git-ignored) and never commit it. `DRIVE-FILES.csv` here holds the same rows without IDs.

## Tools

| Step | Tool | Call | Result |
|---|---|---|---|
| Download a PDF | Google Drive connector, `download_file_content` | `{"fileId": "<drive_file_id from the private list>"}` (no `exportMimeType`: these are not Google-native files) | Saved to the tool-results folder as `mcp-Google_Drive-blob-<n>.pdf`; the reply names the path and the title |
| File metadata (rarely needed) | `get_file_metadata` | `{"fileId": "...", "excludeContentSnippets": true}` | Size, parent folder, modified time; use to check a single file without downloading |
| **Do not use** | `search_files` on the folders | — | About 600 tokens per file; the IDs are in the private list |
| **Do not use** for PDFs | `read_file_content` | — | Pours the text into the conversation; no page structure |

In a Claude Code session the connector tools may be deferred: load them first with the tool-search tool
(`select:mcp__Google_Drive__download_file_content`).

## Batch sizes and timeouts

| Observed | Where | Number |
|---|---|---|
| Downloads per message that worked | lag-anesthesia-subi Phase A, 13 Nov 2026 | 15–20 (one message of 20 was the usual batch) |
| Timeouts | same | 1 in 313 downloads (60 s), succeeded on the first retry |
| Fallback | same | One file per call after any size or connection error |
| Largest files | DRIVE-FILES.csv | All under 5 MB by design (books were split before upload) |
| Spot check | studio-hq, 27 Nov 2026 | `(ID in the private list, D-149)` (ACLS Bradycardia, 1 p): returned at once, 105,027 bytes, equal to `size_bytes` in the CSV; `pdftotext -layout` gave 3,332 characters; `pdftoppm -r 75` rendered page 1 |

## Shell, after downloading

```sh
export SCRATCH=<scratchpad>            # never a path inside a repository
export DRIVE_BLOBS=<tool-results dir>  # the folder in the download result
python3 -I ops/knowledge/anesthesia/scripts/ingest.py               # files and extracts every blob; prints "ingested N; unmatched M"
python3 -I ops/knowledge/anesthesia/scripts/ingest.py --todo 'Gaba 3e'   # IDs of that book not yet on disk
pdfinfo "$SCRATCH/books/Gaba_3e/83_.pdf" | grep Pages           # expect 322 for Gaba 83_ (see page_count)
pdftotext "$SCRATCH/books/Gaba_3e/83_.pdf" "$SCRATCH/prose.txt"    # reading order for prose
pdftoppm -f 12 -l 12 -r 75 -png "$SCRATCH/books/Gaba_3e/83_.pdf" "$SCRATCH/p12"   # an image-only page
```

`UNMATCHED` means a blob's size is not in the CSV: the file in Drive changed since 13 Nov 2026, or it is not a library
file. Check it with `get_file_metadata` and update the CSV row (and the index) before using it.

## Typical cost

One chapter of Morgan & Mikhail is one or two files (50–160 pages, 1–5 MB). Reading a chapter costs one or two download
calls plus whatever text you print; print sections around a heading, not whole files.
