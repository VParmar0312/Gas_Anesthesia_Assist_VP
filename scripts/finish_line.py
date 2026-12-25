#!/usr/bin/env python3
"""Count the open ledger rows by where D-59 placed them (2.0 finish line, 2.x, 3.0 phases, cut).

Every open row outside Phase S carries a tag at the start of its Notes cell, written by the intake of 13 Dec 2026:
[D-59: 2.0 finish line…], [D-59: Moved to 2.x…], [D-59: Moved to 3.0-1…], [D-59: Cut…], [D-59: Later…].
Rows in Phase S and Phase T are the finish line's own (2.0) unless their tag says "Moved to …". A cell must hold no bar
character: an open row with one stops this script with its name (S-779 was skipped without a word until 24 Dec 2026). Prints the counts and the open
2.0 rows; exits 1 if an open row has no tag.

  python3 scripts/finish_line.py [--list]
"""
import re
import sys
from pathlib import Path

LEDGER = Path(__file__).resolve().parent.parent / "ops" / "LEDGER.md"
OPEN = {"todo", "in progress", "blocked"}


def rows(text):
    phase = header = None
    for line in text.split("\n"):
        m = re.match(r"#{2,4} Phase (\w+)[.:]", line)
        if m:
            phase, header = m.group(1), None
            continue
        if line.startswith("| Item"):
            header = [c.strip() for c in line.strip().strip("|").split("|")]
            continue
        if not (phase and header and line.startswith("| ")):
            continue
        cells = [c.strip() for c in line.strip()[1:-1].split("|")]
        if len(cells) != len(header):
            # A bar character inside a cell. A done row is past counting; an open one must not vanish from the count.
            if OPEN & set(cells):  # any cell: a bar in the Item cell moves the status along
                sys.exit(f"An open row holds a bar character in a cell, so it cannot be counted: {cells[0][:70]}")
            continue
        row = dict(zip(header, cells))
        if row.get("Status") in OPEN:
            yield phase, row


def place(phase, row):
    m = re.match(r"\[D-59: ([^\]:]+)", row.get("Notes", ""))
    # Phase S and Phase T are the finish line's own: 2.0 unless a row says it was moved (the C0a triage, D-143).
    if phase in ("S", "T") and not (m and m.group(1).startswith("Moved to ")):
        return "2.0"
    if not m:
        return None
    word = m.group(1)
    if word.startswith("2.0 finish line"):
        return "2.0"
    if word.startswith("Moved to "):
        return word[len("Moved to "):]
    return "cut" if word.startswith("Cut") else "later"


def main():
    counts, untagged, two = {}, [], []
    for phase, row in rows(LEDGER.read_text()):
        where = place(phase, row)
        if where is None:
            untagged.append(f"{phase}: {row['Item'][:60]}")
            continue
        counts[where] = counts.get(where, 0) + 1
        if where == "2.0":
            two.append(f"  {row['Status']:<11} {row['Item'][:80]}")
    order = ["2.0", "2.1", "2.x", "3.0-1", "3.0-2", "3.0-3", "3.0-4", "later", "cut"]
    print("Open ledger rows by placement (D-59)")
    for k in order + sorted(set(counts) - set(order)):
        if k in counts:
            print(f"  {k:<6} {counts[k]}")
    print(f"  total  {sum(counts.values())}")
    if "--list" in sys.argv:
        print("Open 2.0 rows:")
        print("\n".join(two))
    if untagged:
        print(f"{len(untagged)} open rows have no D-59 tag (place them):")
        print("\n".join("  " + u for u in untagged))
        sys.exit(1)


if __name__ == "__main__":
    main()
