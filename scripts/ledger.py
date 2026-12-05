#!/usr/bin/env python3
"""ledger.py — update and recount a progress ledger (spec: studio-hq/standards/LEDGER-SPEC.md).

Usage
  python3 scripts/ledger.py                          recount, rewrite the Summary and "Next row", print the summary
  python3 scripts/ledger.py summary                  print the one-screen summary only (no write)
  python3 scripts/ledger.py check                    exit 1 if the Summary is stale or a done row lacks evidence (for CI)
  python3 scripts/ledger.py <status> <item> <evidence> [note] [--phase X]
                                                     set one row, append the note, recount
  Options: --file PATH (default: ops/LEDGER.md next to this scripts/ folder, or $LEDGER)

  <status> is one of: todo | start | in-progress | "in progress" | done | blocked
  <item>   matches the start of a row's Item cell (first column when there is no "Item" header);
           if nothing starts with it, a cell that equals it exactly (e.g. a Drive ID) is used.
           Exactly one row must match; narrow with --phase X.

What it understands (all by header name, so column order does not matter)
  - Phase headings at any level: "## Phase A. Title", "### Phase B2: Title", "## Phase 3 — Title".
    A phase owns every table under it until the next heading of the same or higher level that is not a
    phase heading (sub-headings such as "#### B1. Drug cards" stay inside the phase).
  - Any table whose header row has a "Status" column. Other tables (Corrections, Summary) are ignored.
  - Status values: todo, in progress, done, blocked (case-insensitive). Anything else is reported.
  - The "## Summary" table (columns Phase | Done | Total | State) and the "**Next row:**" line are rewritten.
    A State cell that already starts with the computed word ("Complete: 314 files…") is kept as written.

Rules it enforces (LEDGER-SPEC.md §3)
  - A row cannot be set to done with empty evidence, or with evidence such as "-", "tbd" or "todo".
  - "check" fails when a done row has no evidence, or when the Summary does not match the tables.
Standard library only; Python 3.8+.
"""
import os
import re
import sys
from datetime import date

STATUSES = ("todo", "in progress", "done", "blocked")
ALIASES = {"start": "in progress", "in-progress": "in progress", "wip": "in progress", "doing": "in progress"}
EMPTY_EVIDENCE = {"", "-", "—", "tbd", "todo", "n/a", "none"}
# Phase ids are short: A, B, AA, B2, 3. "## Phase tables" is not a phase (lower-case word).
PHASE_RE = re.compile(r"^(#{2,6})\s+Phase\s+([A-Z]{1,2}[0-9]*|[0-9]+)(?:\s*[.:—–-]\s*(.*?)|\s*)$")
HEADING_RE = re.compile(r"^(#{1,6})\s")


def split_row(line):
    """Cells of a markdown table row, splitting on unescaped pipes."""
    return [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]


def join_row(cells):
    return "| " + " | ".join(cells) + " |"


def is_sep(line):
    return bool(re.match(r"^\|\s*:?-{2,}", line))


class Ledger:
    def __init__(self, path):
        self.path = path
        with open(path, encoding="utf-8") as f:
            raw = f.read()
        self.trailing_nl = raw.endswith("\n")
        self.lines = raw.split("\n")
        if self.trailing_nl:
            self.lines.pop()
        self.parse()

    # ---------- parsing ----------
    def parse(self):
        """Collect phases (in order) and every status-bearing row with its location and column map."""
        self.phases = []          # [{id, title}]
        self.rows = []            # [{line, phase, cells, cols}]
        self.problems = []
        phase, phase_level = None, None
        i, n = 0, len(self.lines)
        while i < n:
            line = self.lines[i]
            m = PHASE_RE.match(line)
            h = HEADING_RE.match(line)
            if m:
                phase, phase_level = m.group(2), len(m.group(1))
                self.phases.append({"id": phase, "title": (m.group(3) or "").strip()})
            elif h and phase and len(h.group(1)) <= phase_level:
                phase, phase_level = None, None
            if phase and line.startswith("|") and i + 1 < n and is_sep(self.lines[i + 1]):
                header = [c.lower() for c in split_row(line)]
                if "status" in header:
                    cols = {name: idx for idx, name in enumerate(header)}
                    i += 2
                    while i < n and self.lines[i].startswith("|"):
                        cells = split_row(self.lines[i])
                        cells += [""] * (len(header) - len(cells))
                        st = cells[cols["status"]].lower()
                        if st in STATUSES:
                            self.rows.append({"line": i, "phase": phase, "cells": cells, "cols": cols})
                        else:
                            self.problems.append(f"line {i + 1}: unknown status {cells[cols['status']]!r}")
                        i += 1
                    continue
            i += 1

    # ---------- counting ----------
    def counts(self):
        out = {p["id"]: {"done": 0, "total": 0, "in progress": 0, "blocked": 0, "todo": 0} for p in self.phases}
        for r in self.rows:
            st = r["cells"][r["cols"]["status"]].lower()
            c = out[r["phase"]]
            c["total"] += 1
            c[st] += 1
        return out

    @staticmethod
    def state_word(c):
        if c["total"] == 0:
            return "No rows yet"
        if c["done"] == c["total"]:
            return "Complete"
        if c["done"] + c["blocked"] == c["total"]:
            return f"Done except {c['blocked']} blocked"
        if c["done"] == 0 and c["in progress"] == 0:
            return "Not started" + (f"; {c['blocked']} blocked" if c["blocked"] else "")
        return "In progress" + (f"; {c['blocked']} blocked" if c["blocked"] else "")

    def next_row(self, with_line=False):
        """First row in progress, else first todo, in document order. Blocked rows are skipped.
        The line number is printed but never written, so a recount stays idempotent."""
        for wanted in ("in progress", "todo"):
            for r in self.rows:
                if r["cells"][r["cols"]["status"]].lower() == wanted:
                    item = r["cells"][r["cols"].get("item", 0)]
                    where = f"; line {r['line'] + 1}" if with_line else ""
                    return f"Phase {r['phase']}, row \"{item}\" ({wanted}{where})"
        blocked = sum(1 for r in self.rows if r["cells"][r["cols"]["status"]].lower() == "blocked")
        if blocked:
            return f"none workable: every other row is done; {blocked} blocked (see their Notes)"
        return "none: every row in every phase is done"

    def missing_evidence(self):
        out = []
        for r in self.rows:
            cols = r["cols"]
            if r["cells"][cols["status"]].lower() == "done" and "evidence" in cols:
                if r["cells"][cols["evidence"]].strip().lower() in EMPTY_EVIDENCE:
                    out.append(f"line {r['line'] + 1}: done without evidence: {r['cells'][cols.get('item', 0)]}")
        return out

    # ---------- writing ----------
    def summary_table(self):
        """(start, end, cols) of the table under '## Summary', or None."""
        for i, l in enumerate(self.lines):
            if re.match(r"^#{2,3}\s+Summary\b", l):
                j = i + 1
                while j < len(self.lines) and not self.lines[j].startswith("|"):
                    if HEADING_RE.match(self.lines[j]):
                        return None
                    j += 1
                if j + 1 < len(self.lines) and is_sep(self.lines[j + 1]):
                    cols = {c.lower(): k for k, c in enumerate(split_row(self.lines[j]))}
                    end = j + 2
                    while end < len(self.lines) and self.lines[end].startswith("|"):
                        end += 1
                    return j, end, cols
        return None

    def rewrite_summary(self):
        counts = self.counts()
        st = self.summary_table()
        if st:
            hdr, end, cols = st
            need = {"phase", "done", "total", "state"}
            if not need <= set(cols):
                self.problems.append("Summary table needs columns Phase | Done | Total | State")
            else:
                seen = set()
                for k in range(hdr + 2, end):
                    cells = split_row(self.lines[k])
                    m = re.match(r"^([A-Za-z0-9]+)\b", cells[cols["phase"]])
                    if not m or m.group(1) not in counts:
                        continue
                    pid = m.group(1)
                    seen.add(pid)
                    c = counts[pid]
                    cells[cols["done"]], cells[cols["total"]] = str(c["done"]), str(c["total"])
                    word = self.state_word(c)
                    if not cells[cols["state"]].startswith(word.split(";")[0]):
                        cells[cols["state"]] = word
                    self.lines[k] = join_row(cells)
                add = []
                for p in self.phases:
                    if p["id"] not in seen:
                        c = counts[p["id"]]
                        cells = [""] * len(cols)
                        cells[cols["phase"]] = f"{p['id']}. {p['title']}".strip()
                        cells[cols["done"]], cells[cols["total"]] = str(c["done"]), str(c["total"])
                        cells[cols["state"]] = self.state_word(c)
                        add.append(join_row(cells))
                self.lines[end:end] = add
        else:
            self.problems.append("no '## Summary' table found; add one (see LEDGER-SPEC.md §2)")
        nxt = f"**Next row:** {self.next_row()}"
        for k, l in enumerate(self.lines):
            if l.startswith("**Next row:**"):
                if not l.startswith(nxt):  # keep any explanation written after the computed text
                    self.lines[k] = nxt
                break
        else:
            st = self.summary_table()
            at = st[1] if st else 0
            self.lines[at:at] = ["", nxt]

    def touch(self):
        today = date.today().isoformat()
        for k, l in enumerate(self.lines):
            if l.startswith("**Last updated:**"):
                date_re = r"^\*\*Last updated:\*\*\s*(\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4})"
                if re.match(date_re, l):
                    self.lines[k] = re.sub(date_re, f"**Last updated:** {today}", l)
                else:
                    self.lines[k] = l.replace("**Last updated:**", f"**Last updated:** {today};", 1)
                return

    def set_row(self, status, item, evidence, note=None, phase=None):
        status = ALIASES.get(status.lower(), status.lower())
        if status not in STATUSES:
            sys.exit(f"unknown status {status!r}; use one of {', '.join(STATUSES)}")
        if status == "done" and evidence.strip().lower() in EMPTY_EVIDENCE:
            sys.exit("refused: a row is done only when its evidence exists (commit, test name, file:line or URL)")
        pool = [r for r in self.rows if phase is None or r["phase"] == phase]
        hits = [r for r in pool if r["cells"][r["cols"].get("item", 0)].startswith(item)]
        if not hits:
            hits = [r for r in pool if any(c.strip("`") == item for c in r["cells"])]
        if len(hits) > 1:
            # A name that is also the start of another row ("V-drug Ketamine" and "V-drug Ketamine (analgesic)"):
            # an exact Item match wins.
            exact = [r for r in hits if r["cells"][r["cols"].get("item", 0)].strip() == item]
            if len(exact) == 1:
                hits = exact
        if len(hits) != 1:
            where = ", ".join(f"line {r['line'] + 1}" for r in hits[:5])
            sys.exit(f"{len(hits)} rows match {item!r}{' in phase ' + phase if phase else ''}{': ' + where if where else ''}")
        r = hits[0]
        cols, cells = r["cols"], r["cells"]
        cells[cols["status"]] = status
        if "evidence" in cols:
            cells[cols["evidence"]] = evidence
        if note and "notes" in cols:
            k = cols["notes"]
            cells[k] = (cells[k] + " " if cells[k] else "") + note
        self.lines[r["line"]] = join_row(cells)
        self.touch()

    def save(self):
        with open(self.path, "w", encoding="utf-8") as f:
            f.write("\n".join(self.lines) + ("\n" if self.trailing_nl else ""))

    def render(self):
        counts = self.counts()
        width = max([len(f"{p['id']}. {p['title']}") for p in self.phases] + [5])
        out = [f"Ledger: {self.path}", f"{'Phase':<{width}}  done / total  in prog  blocked"]
        for p in self.phases:
            c = counts[p["id"]]
            out.append(f"{p['id'] + '. ' + p['title']:<{width}}  {c['done']:>4} / {c['total']:<5}  {c['in progress']:>7}  {c['blocked']:>7}")
        tot = [sum(c[k] for c in counts.values()) for k in ("done", "total")]
        out.append(f"{'All':<{width}}  {tot[0]:>4} / {tot[1]}")
        out.append(f"Next row: {self.next_row(with_line=True)}")
        for p in self.problems + self.missing_evidence():
            out.append(f"WARNING {p}")
        return "\n".join(out)


def main(argv):
    path, phase = None, None
    args = []
    it = iter(argv)
    for a in it:
        if a == "--file":
            path = next(it)
        elif a == "--phase":
            phase = next(it)
        else:
            args.append(a)
    if path is None:
        path = os.environ.get("LEDGER") or os.path.join(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ops", "LEDGER.md")
    led = Ledger(path)
    if args[:1] == ["summary"]:
        print(led.render())
        return 0
    if args[:1] == ["check"]:
        before = list(led.lines)
        led.rewrite_summary()
        stale = led.lines != before
        bad = led.missing_evidence()
        print(led.render())
        if stale:
            print("CHECK FAILED: Summary or Next row is stale; run scripts/ledger.py")
        if bad:
            print("CHECK FAILED: done rows without evidence")
        return 1 if (stale or bad or led.problems) else 0
    if len(args) >= 3:
        led.set_row(args[0], args[1], args[2], args[3] if len(args) > 3 else None, phase)
        led.parse()
    elif args:
        sys.exit(__doc__)
    led.rewrite_summary()
    led.save()
    led.parse()
    print(led.render())
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
