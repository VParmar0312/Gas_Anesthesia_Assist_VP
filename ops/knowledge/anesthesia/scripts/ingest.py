#!/usr/bin/env python3
"""File downloaded Drive PDFs into the scratch library and extract their text. Scratch only; nothing is committed.

  SCRATCH=<scratch dir> DRIVE_BLOBS=<tool-results dir> python3 ingest.py          file and extract every download
  SCRATCH=<scratch dir> python3 ingest.py --todo [book-label ...]                 print IDs not yet on disk

The Drive download tool saves each file as <DRIVE_BLOBS>/mcp-Google_Drive-blob-<n>.pdf without its name, so files are
matched to DRIVE-FILES.csv by byte size (sizes are unique except for identical duplicate AHA copies, which are
filed under both names). Output:
  $SCRATCH/books/<ledger_label>/<file_prefix>.pdf
  $SCRATCH/txt/<ledger_label>/<file_prefix>.txt   (pdftotext -layout; tables keep their columns)
Generalized from lag-anesthesia-subi/scripts/review/ingest.py and todo.py (27 Nov 2026). Standard library + poppler.
"""
import csv
import glob
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CSV = os.environ.get("GAS_DRIVE_FILES") or os.path.join(HERE, *[".."] * 4, "scratch", "private", "DRIVE-FILES.csv")
if not os.path.exists(CSV):
    sys.exit("No list of Drive IDs here (D-149): download _GAS-DRIVE-FILES.csv from the Drive folder 'Anesthesia "
             "Reference' to scratch/private/DRIVE-FILES.csv, or name its place in GAS_DRIVE_FILES. Never commit it.")


def safe(name):
    return name.replace("/", "_").replace(" ", "_")


def rows():
    with open(CSV, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def dest(scratch, r):
    pdf = os.path.join(scratch, "books", safe(r["ledger_label"]), safe(r["file_prefix"].removesuffix(".pdf")) + ".pdf")
    txt = os.path.join(scratch, "txt", safe(r["ledger_label"]), safe(r["file_prefix"].removesuffix(".pdf")) + ".txt")
    return pdf, txt


def todo(scratch, labels):
    seen = set()
    for r in rows():
        if labels and r["ledger_label"] not in labels:
            continue
        if os.path.exists(dest(scratch, r)[0]) or r["size_bytes"] in seen:
            continue
        seen.add(r["size_bytes"])
        print(f"{r['drive_file_id']}\t{r['ledger_label']}\t{r['file_prefix']}\t{r['chapters_covered']}")


def ingest(scratch, blobs):
    by_size = {}
    for r in rows():
        by_size.setdefault(int(r["size_bytes"]), []).append(r)
    n = unmatched = 0
    for f in sorted(glob.glob(os.path.join(blobs, "mcp-Google_Drive-blob-*.pdf"))):
        cands = by_size.get(os.path.getsize(f))
        if not cands:
            print("UNMATCHED", f, os.path.getsize(f))
            unmatched += 1
            continue
        for r in cands:
            pdf, txt = dest(scratch, r)
            os.makedirs(os.path.dirname(pdf), exist_ok=True)
            os.makedirs(os.path.dirname(txt), exist_ok=True)
            if not os.path.exists(pdf):
                shutil.copy(f, pdf)
            if not os.path.exists(txt):
                subprocess.run(["pdftotext", "-layout", pdf, txt], check=False, stderr=subprocess.DEVNULL)
            n += 1
        os.remove(f)
    print(f"ingested {n}; unmatched {unmatched}")


def main():
    scratch = os.environ.get("SCRATCH") or sys.exit("set SCRATCH to the session scratch directory")
    if sys.argv[1:2] == ["--todo"]:
        todo(scratch, set(sys.argv[2:]))
        return
    blobs = os.environ.get("DRIVE_BLOBS") or sys.exit("set DRIVE_BLOBS to the tool-results directory")
    ingest(scratch, blobs)


if __name__ == "__main__":
    main()
