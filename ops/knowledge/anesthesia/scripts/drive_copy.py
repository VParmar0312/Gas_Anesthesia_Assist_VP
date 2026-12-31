#!/usr/bin/env python3
"""Generate the Drive copy of the textbook index from the canonical files, or check a copy for drift.

  python3 drive_copy.py > _REFERENCE-INDEX.md          # build: canonical index body + per-file appendix
  python3 drive_copy.py --check <downloaded copy.md>   # exit 1 and print a unified diff if they differ

Sources (both in ops/knowledge/anesthesia/): REFERENCE-INDEX.md (the canonical index; its leading
"> " header block is studio-only and is replaced by a Drive header) and DRIVE-FILES.csv (the appendix).
The Drive copy is a convenience for agents that can read Drive but not the repo; it is never edited
by hand. Upload is a manual step for now (proposal D3 in ops/DECISIONS.md).
Standard library only.
"""
import csv
import difflib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
# The list with the Drive IDs is private (D-149); see fetch.md.
CSV = os.environ.get("GAS_DRIVE_FILES") or os.path.join(HERE, *[".."] * 4, "scratch", "private", "DRIVE-FILES.csv")
if not os.path.exists(CSV):
    sys.exit("No list of Drive IDs here (D-149): download _GAS-DRIVE-FILES.csv from the Drive folder 'Anesthesia "
             "Reference' to scratch/private/DRIVE-FILES.csv, or name its place in GAS_DRIVE_FILES. Never commit it.")

DRIVE_HEADER = """# _REFERENCE-INDEX — Anesthesia Reference library (shared across all anesthesia projects)

> Generated from the Gas repository, `ops/knowledge/anesthesia/REFERENCE-INDEX.md` and `DRIVE-FILES.csv`, by
> `ops/knowledge/anesthesia/scripts/drive_copy.py`. Do not edit this copy: edit the repository and regenerate.
> Titles, chapter maps and Drive file IDs only — no textbook text.

> Note: the "Reference for" column names units of the LA General sub-I site; other projects record their own
> mapping in their own repo rather than edit this file.

---
"""


def canonical_body():
    lines = open(os.path.join(ROOT, "REFERENCE-INDEX.md"), encoding="utf-8").read().split("\n")
    # Drop the studio header: the HTML comment and the leading "> " block, up to the first "# " heading.
    first = next(i for i, l in enumerate(lines) if l.startswith("# "))
    return "\n".join(lines[first:]).rstrip("\n")


def appendix():
    rows = list(csv.DictReader(open(CSV, encoding="utf-8")))
    out = [
        "# Appendix: per-file Drive IDs (from DRIVE-FILES.csv)",
        "",
        f"{len(rows)} PDFs. \"PDF pages\" is the position in the original book PDF.",
        "",
        "| Book | Edition | File | Drive file ID | PDF pages | Pages | Contents | Notes |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for r in rows:
        out.append("| {} | {} | `{}` | `{}` | {} | {} | {} | {} |".format(
            r["ledger_label"], r["edition"], r["file_prefix"], r["drive_file_id"],
            r["pdf_pages"], r["page_count"], r["chapters_covered"], r["notes"]))
    return "\n".join(out)


def build():
    return f"{DRIVE_HEADER}\n{canonical_body()}\n\n---\n\n{appendix()}\n"


def main():
    text = build()
    if len(sys.argv) == 3 and sys.argv[1] == "--check":
        other = open(sys.argv[2], encoding="utf-8").read()
        if other == text:
            print("in sync")
            return
        diff = list(difflib.unified_diff(other.split("\n"), text.split("\n"), "drive", "generated", lineterm="", n=0))
        print("\n".join(diff[:200]))
        print(f"DRIFT: {sum(1 for d in diff if d[:1] in '+-' and d[:3] not in ('+++', '---'))} changed lines")
        sys.exit(1)
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
