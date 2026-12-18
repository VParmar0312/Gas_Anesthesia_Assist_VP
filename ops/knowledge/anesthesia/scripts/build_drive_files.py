#!/usr/bin/env python3
"""Build DRIVE-FILES.csv from a Phase A "Textbook index" ledger table.

Usage:
  python3 build_drive_files.py <PROGRESS-LEDGER.md> [drive-index.tsv] > ../DRIVE-FILES.csv

The ledger table is the record of what was opened (lag-anesthesia-subi Phase A, 13 Nov 2026).
drive-index.tsv (optional) adds the Drive folder ID and byte size per file.
Only PDFs are written: the .DS_Store row and the REFERENCE-INDEX deliverable row are skipped,
and the count of skipped rows is printed to stderr so a reader can check 313 + 2 = 315.
Standard library only. Reads metadata; never touches textbook files.
"""
import csv
import re
import sys

# Ledger book label -> (full title, edition, drive-index.tsv folder key)
BOOKS = {
    "Morgan & Mikhail 7e": ("Morgan & Mikhail's Clinical Anesthesiology", "7th (2022)", "MorganMikhail"),
    "Miller's Basics 8e": ("Miller's Basics of Anesthesia (Pardo)", "8th (2023)", "MillerBasics"),
    "Barash 9e": ("Barash, Cullen, and Stoelting's Clinical Anesthesia", "9th (2024)", "Barash"),
    "Stoelting 6e": ("Stoelting's Pharmacology & Physiology in Anesthetic Practice", "6th (2022)", "Stoelting"),
    "Nunn 8e": ("Nunn's Applied Respiratory Physiology", "8th (2017)", "Nunn"),
    "Ehrenwerth 2e": ("Anesthesia Equipment: Principles and Applications (Ehrenwerth)", "2nd (2013)", "Ehrenwerth"),
    "MGH Equipment 1e": ("The MGH Textbook of Anesthetic Equipment", "1st (2011)", "MGH"),
    "Chestnut 6e": ("Chestnut's Obstetric Anesthesia: Principles and Practice", "6th (2020)", "Chestnut"),
    "Cottrell & Patel 6e": ("Cottrell and Patel's Neuroanesthesia", "6th (2017)", "Cottrell"),
    "Practical TEE 2e": ("Practical TEE (title page missing; title unconfirmed)", "2nd as labelled (2018)", "TEE"),
    "Gaba 3e": ("Crisis Management in Anesthesiology (Gaba)", "3rd", "Gaba"),
    "Jaffe 6e": ("Anesthesiologist's Manual of Surgical Procedures (Jaffe)", "6th (2020)", "Jaffe"),
    "Hadzic Self-Assessment (2019)": (
        "Hadzic's Textbook of Regional Anesthesia and Acute Pain Management: Self-Assessment and Review",
        "1st (2019)", "Hadzic"),
    "Stanford Emergency Manual v4.4": ("Stanford Emergency Manual: Cognitive Aids for Perioperative Crises", "v4.4 (2022)", "StanfordEM"),
    "AHA 2025 algorithms": ("American Heart Association algorithm sheets", "2025", "ACLS"),
}

COLUMNS = ["book", "edition", "ledger_label", "drive_folder_id", "file_prefix", "drive_file_id",
           "pdf_pages", "page_count", "chapters_covered", "size_bytes", "image_only", "duplicate_copy", "notes"]


def cells(line):
    # Split a markdown row on unescaped pipes.
    return [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    lines = open(sys.argv[1], encoding="utf-8").read().split("\n")
    folders, sizes = {}, {}
    if len(sys.argv) > 2:
        for row in open(sys.argv[2], encoding="utf-8"):
            parts = row.rstrip("\n").split("\t")
            if parts[0].startswith("#") or len(parts) < 3:
                continue
            if parts[0] == "FOLDER":
                folders[parts[1]] = parts[2]
            elif len(parts) > 3:
                sizes[parts[2]] = parts[3]

    # Locate the Phase A table: header row that starts with "| Book | File | Drive file ID".
    start = next(i for i, l in enumerate(lines) if l.startswith("| Book | File | Drive file ID"))
    header = cells(lines[start])
    col = {name: header.index(name) for name in header}
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(COLUMNS)
    written = skipped = 0
    for line in lines[start + 2:]:
        if not line.startswith("|"):
            break
        c = cells(line)
        label, fname = c[col["Book"]], c[col["File"]].strip("`")
        if label not in BOOKS or not (fname.endswith(".pdf") or fname.endswith("_")):
            skipped += 1
            print(f"skipped: {label} {fname}", file=sys.stderr)
            continue
        title, edition, key = BOOKS[label]
        fid = c[col["Drive file ID"]].strip("`")
        m = re.search(r"opened: (\d+) pp", c[col["Evidence"]])
        notes = c[col["Notes"]]
        out.writerow([
            title, edition, label, folders.get(key, ""), fname, fid,
            c[col["PDF pages"]], m.group(1) if m else "", c[col["Contents"]],
            sizes.get(fid, ""), "yes" if "image only" in notes else "no",
            "yes" if "duplicate copy" in notes else "no", notes,
        ])
        written += 1
    print(f"written: {written} PDF rows; skipped: {skipped}", file=sys.stderr)


if __name__ == "__main__":
    main()
