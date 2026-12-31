#!/usr/bin/env python3
"""ledger.py: the work list of Gas (rules: ops/standards/LEDGER-SPEC.md).

Read
  python3 scripts/ledger.py summary                 one screen: sessions, open rows, the next row
  python3 scripts/ledger.py show <id>               one row, wherever it is, with its old text
  python3 scripts/ledger.py show <place>            every open row of a session, stage or person (K1, C5, 2.x, owner)
  python3 scripts/ledger.py check                   exit 1 if something is wrong (CI runs it)
Write (each one also makes ops/ROADMAP.md again)
  python3 scripts/ledger.py done <id> "<evidence>" ["<note>"]     moves the row to the archive
  python3 scripts/ledger.py start|todo|blocked <id> ["<what is left and why>"]
                                                    sets the status; a text replaces the old one (kept in the archive)
  python3 scripts/ledger.py move <id> <place>       C5.2, "C5.2; also C6.1", owner, phone list, attending, resident,
                                                    2.1, 2.x, 3.0-1 ... later, or cut
  python3 scripts/ledger.py add "<title>" --where <place> --left "<what and why>" --close "<close test>"
                                                    [--sev 1-4] [--phase S] [--id T-C5.9]; gives the next free id
  python3 scripts/ledger.py roadmap                 only makes ops/ROADMAP.md again
  python3 scripts/ledger.py                         puts rows moved by hand under their heading, makes the roadmap

Files: ops/LEDGER.md (open rows of 2.0, and the Sessions table, kept by hand), ops/LATER.md (open rows of later stages),
ops/archive/LEDGER-DONE.md (done and cut rows, old texts), ops/ROADMAP.md (made by this script, never by hand).
An <id> is the first word of a row ("S-821"); the start of its title also works when exactly one open row matches.
--root PATH uses another checkout. Standard library only; Python 3.8+.
"""
import glob
import json
import os
import re
import sys

STATUSES = ("todo", "in progress", "done", "blocked")
ALIASES = {"start": "in progress", "in-progress": "in progress", "wip": "in progress", "doing": "in progress"}
EMPTY_EVIDENCE = {"", "-", "—", "tbd", "todo", "n/a", "none"}
STATES = ("finished", "in hand", "built, not in main", "not started")
SEVERITIES = ("1", "2", "3", "4", "-")

LEDGER, LATER, ARCHIVE = "ops/LEDGER.md", "ops/LATER.md", "ops/archive/LEDGER-DONE.md"
ROADMAP = "ops/ROADMAP.md"
OPEN_HEAD = ["Item", "Status", "Sev", "Where", "What is left and why", "Close test"]
DONE_HEAD = ["Item", "Status", "Evidence", "Notes"]
CUT, OLD_TEXT = "Cut rows", "Old text of open rows"
STAGES = ("2.1", "2.x", "3.0-1", "3.0-2", "3.0-3", "3.0-4", "later")
# Places that are people, not sessions: the word a Where cell starts with, its heading, what the roadmap says of it.
PEOPLE = {
    "owner": ("Owner", "You: a decision, an account or a letter", "`ops/FOR-REVIEW.md`"),
    "phone list": ("Phone list", "Your iPhone: built, a try is left", "`ops/guides/PHONE-PACK.md`"),
    "attending": ("Attending", "An attending: the clinical read", "`ops/CLINICAL-REVIEW.md`"),
    "resident": ("Resident", "A resident: the live filing after C7", "`ops/FOR-REVIEW.md`"),
}

# Two different rows were given one id, long ago; both rows of each pair are done. No new one is allowed.
KNOWN_TWICE = {"D-35a", "Y-03g"}
# Papers that are named and not there yet. Take a name out as soon as its paper exists.
KNOWN_MISSING = {
    "ops/CLINICAL-REVIEW.md",  # written in session K1 (row S-964)
    "ops/design/CALENDAR.md",  # row K-31 writes it
    "ops/design/icon/board",  # row K-38 fills it
    "ops/lanes",  # the first lane makes it (D-158)
    "ops/v3/PLAN-INBOX",  # the first plan for 3.0 makes it
}
# The last commit that holds every paper deleted on 31 Dec 2026 (decision D-163).
OLD_PAPERS = "04f099c"
# Papers left as they were written, so the paths in them may be old. TESTFLIGHT-REVIEW.md goes when CLINICAL-REVIEW.md is
# there; the ADR-007 papers and the two craft folders stay as they are until K2 is in main.
AS_WRITTEN = ("ops/prompts/CRAFT-PROGRAM.md", "ops/archive/", "ops/audits/2026-12-24-craft-review/",
              "ops/TESTFLIGHT-REVIEW.md", "ops/adr/ADR-007", "ops/audits/craft-k1/", "ops/audits/craft-k2/")
# The most words a paper may hold (as `wc -w` counts), so that what a session reads at its start stays short (D-163).
MOST_WORDS = {"AGENTS.md": 2720, "ops/BATON.md": 900, "ops/HANDOFF.md": 3600, "ops/FOR-REVIEW.md": 4500, ROADMAP: 1500}
MOST_WORDS_ROW = 130
# A path of this repository in running text. `git show <commit>:<path>` does not match: it names a paper that is in git.
PATH = re.compile(r"(?<![\w/.:-])(?:ops|scripts|supabase/(?:functions|migrations)|expo/(?:app|components|constants|content"
                  r"|docs|features|modules|scripts|services|tests|utils))/[\w./*()\[\]-]*")


def split_row(line):
    """Cells of a markdown table row, splitting on unescaped bars."""
    return [c.strip() for c in re.split(r"(?<!\\)\|", re.sub(r"^\||\|$", "", line.strip()))]


def join_row(cells):
    return "| " + " | ".join(cells) + " |"


def is_sep(line):
    return bool(re.match(r"^\|\s*:?-{2,}", line))


def table_head(names):
    return [join_row(names), "|" + "---|" * len(names)]


def first_place(where):
    return where.split(";")[0].strip()


def session_of(where):
    """'C5.2; also C6.1' -> 'C5'; None when the place is not in a session."""
    m = re.match(r"([A-Z]\d+[ab]?)(?=[.,; ]|$)", where)
    return m.group(1) if m else None


def person_of(where):
    return next((p for p in PEOPLE if where.startswith(p)), None)


def group_of(where):
    """The block a row belongs to: a session id, a person, a stage or 'cut'; None when the place says nothing."""
    place = first_place(where)
    if place in STAGES or place == "cut":
        return place
    return person_of(place) or session_of(place)


def words(text):
    return len(text.split())


class Row:
    """One table row. `line` is its index in the file; `phase` and `block` say which heading it is under."""

    def __init__(self, path, line, cells, cols, phase, block):
        self.path, self.line, self.cells, self.cols = path, line, cells, cols
        self.phase, self.block = phase, block
        self.whole = len(cells) == len(cols)  # False: a bar character inside a cell moved the columns

    def get(self, name):
        i = self.cols.get(name)
        return self.cells[i] if i is not None and i < len(self.cells) else ""

    @property
    def item(self):
        return self.cells[0]

    @property
    def id(self):
        """The first word of the Item cell when it is an id ("S-821", "T-C9.pins"), else the whole cell."""
        word = self.item.split()[0] if self.item else ""
        named = re.match(r"^[A-Z]{1,2}-[\w.-]+$", word) and word not in ("V-drug", "V-calc", "V-crisis")
        return word if named else self.item

    @property
    def title(self):
        return self.item[len(self.id):].strip() if self.id != self.item else self.item

    @property
    def status(self):
        return "cut" if self.block == CUT else self.get("status").lower()

    @property
    def where(self):
        return self.get("where")

    @property
    def group(self):
        return group_of(self.where)

    def at(self):
        return f"{self.path}:{self.line + 1}"


class Doc:
    """A markdown file whose tables with an Item and a Status column are rows of the ledger."""

    def __init__(self, path, text):
        self.path, self.lines = path, text.split("\n")
        if self.lines and self.lines[-1] == "":
            self.lines.pop()
        self.parse()

    def parse(self):
        self.rows, self.old, self.phases = [], [], []
        phase = block = None
        i = 0
        while i < len(self.lines):
            line = self.lines[i]
            m = re.match(r"^#{2,6}\s+Phase\s+([A-Z]{1,2}[0-9]*|[0-9]+)[.:]\s*(.*)$", line)
            h = re.match(r"^(#{2,6})\s+(.*)$", line)
            if m:
                phase, block = m.group(1), None
                self.phases.append((phase, m.group(2).strip()))
            elif h and h.group(1) == "##":
                phase, block = None, h.group(2).strip()
            if line.startswith("|") and i + 1 < len(self.lines) and is_sep(self.lines[i + 1]):
                head = [c.lower() for c in split_row(line)]
                i += 2
                while i < len(self.lines) and self.lines[i].startswith("|"):
                    if head[0] == "item" and "status" in head:
                        cols = {name: k for k, name in enumerate(head)}
                        row = Row(self.path, i, split_row(self.lines[i]), cols, phase, block)
                        (self.old if block == OLD_TEXT else self.rows).append(row)
                    i += 1
                continue
            i += 1

    def text(self):
        return "\n".join(self.lines) + "\n"

    def table(self, first_column):
        """The rows (as dicts) of the first table whose header starts with `first_column`."""
        for i, line in enumerate(self.lines[:-1]):
            if line.startswith("|") and is_sep(self.lines[i + 1]):
                head = split_row(line)
                if head[0] == first_column:
                    out = []
                    for l in self.lines[i + 2:]:
                        if not l.startswith("|"):
                            break
                        out.append(dict(zip(head, split_row(l))))
                    return out
        return []

    def heading(self, title):
        return next((i for i, l in enumerate(self.lines) if re.match(r"^#{2,6}\s", l)
                     and l.lstrip("# ").strip() == title), None)

    def append(self, title, head, line, level="##"):
        """Add a row to the end of the row table under a heading; makes the heading and the table when missing."""
        at = self.heading(title)
        if at is None:
            self.lines += ["", f"{level} {title}", "", *table_head(head), line]
        else:
            end = at + 1
            while end < len(self.lines) and not self.lines[end].startswith("#"):
                end += 1
            last = max((k for k in range(at + 1, end) if self.lines[k].startswith("|")), default=None)
            if last is not None:
                self.lines.insert(last + 1, line)
            else:
                while self.lines[end - 1] == "" and end - 1 > at:
                    end -= 1
                self.lines[end:end] = ["", *table_head(head), line]
        self.parse()


class Ledger:
    """The three row files together. `read` returns the text of a path, or None; pickup.py passes one for an old commit."""

    def __init__(self, root, read=None):
        self.root = root
        read = read or self.read_file
        self.docs = {p: Doc(p, read(p) or "") for p in (LEDGER, LATER, ARCHIVE)}
        self.sessions = self.docs[LEDGER].table("Order")
        self.stages = self.docs[LATER].table("Stage")

    def read_file(self, path):
        full = os.path.join(self.root, path)
        if not os.path.exists(full):
            return None
        with open(full, encoding="utf-8") as f:
            return f.read()

    @property
    def rows(self):
        return [r for d in self.docs.values() for r in d.rows]

    @property
    def open_rows(self):
        return self.docs[LEDGER].rows + self.docs[LATER].rows

    @property
    def closed_rows(self):
        return self.docs[ARCHIVE].rows

    # ---------- finding ----------
    def find_open(self, item):
        rows = self.open_rows
        for hits in ([r for r in rows if r.id == item], [r for r in rows if r.item == item],
                     [r for r in rows if r.item.startswith(item)]):
            if len(hits) == 1:
                return hits[0]
            if hits:
                sys.exit(f"{len(hits)} open rows match {item!r}: " + ", ".join(r.at() for r in hits[:5]))
        closed = [r for r in self.closed_rows if r.id == item or r.item == item]
        if closed:
            sys.exit(f"refused: {item} is {closed[0].status} and in the archive ({closed[0].at()}). A closed row is not"
                     " opened again; add a new row that names it")
        sys.exit(f"0 open rows match {item!r}")

    # ---------- checking ----------
    def problems(self):
        out = []
        for r in self.rows:
            if r.get("status").lower() not in STATUSES and r.whole:
                out.append(f"{r.at()}: unknown status {r.get('status')!r}: {r.id}")
        names = {s["Id"] for s in self.sessions}
        for s in self.sessions:
            if s.get("State") not in STATES:
                out.append(f"{LEDGER}: Sessions table: {s.get('Id')}: unknown state {s.get('State')!r}; use one of "
                           + ", ".join(STATES))
        for r in self.open_rows:
            if not r.whole:
                out.append(f"{r.at()}: a bar character inside a cell breaks the table ({len(r.cells)} cells, not"
                           f" {len(r.cols)}): {r.item[:70]}")
                continue
            if r.status == "done":
                out.append(f"{r.at()}: a done row is still here; set it back and run ledger.py done: {r.id}")
            if "sev" in r.cols and r.get("sev") not in SEVERITIES:
                out.append(f"{r.at()}: severity {r.get('sev')!r} is not 1 to 4 or -: {r.id}")
            group = r.group
            if group is None or (session_of(group) and group not in names):
                out.append(f"{r.at()}: an open row without a place that is known ({r.where!r}): {r.id}")
            elif (group in STAGES) != (r.path == LATER) or group == "cut":
                out.append(f"{r.at()}: {r.id} is placed at {group}, which belongs in another file; run ledger.py")
            elif r.block != self.block_title(group):
                out.append(f"{r.at()}: {r.id} is placed at {group} but stands under {r.block!r}; run ledger.py")
        for r in self.closed_rows:
            if r.status == "done" and r.get("evidence").lower() in EMPTY_EVIDENCE:
                out.append(f"{r.at()}: done without evidence: {r.id}")
            elif r.status not in ("done", "cut"):
                out.append(f"{r.at()}: an open row in the archive: {r.id}")
        seen = {}
        for r in self.rows:
            seen.setdefault(r.id, []).append(r)
        for i, rows in seen.items():
            if len(rows) > 1 and not (i in KNOWN_TWICE and len(rows) == 2 and all(r.path == ARCHIVE for r in rows)):
                out.append(f"the id {i} is used {len(rows)} times: " + ", ".join(r.at() for r in rows[:4]))
        for path, ids in self.missing_paths().items():
            if path not in KNOWN_MISSING:
                out.append(f"open rows name {path}, which does not exist: {', '.join(ids)}")
        return out

    def not_there(self, text, folder=""):
        """The paths in a text that do not exist, seen from the root, from expo/ or from the text's own folder."""
        out = set()
        for path in PATH.findall(text):
            path = path.rstrip("./-*(") if path.count("(") == path.count(")") else path.rstrip("./-*()")
            literal = path.replace("[", "[[]")
            if not any(glob.glob(os.path.join(self.root, base, literal + end)) for base in ("", "expo", folder)
                       for end in ("", "*")):
                out.add(path)
        return out

    def missing_paths(self):
        """{path that is not there: [ids of the open rows that name it]}"""
        out = {}
        for r in self.open_rows:
            for path in sorted(self.not_there(" ".join(r.cells))):
                out.setdefault(path, []).append(r.id)
        return out

    def paper_problems(self):
        """Dead paths in the papers and scripts, and papers or rows that have grown too long."""
        out = []
        papers = ["AGENTS.md", "CLAUDE.md", "GEMINI.md", "README.md", "expo/README.md"]
        for top, ends in (("ops", (".md",)), ("scripts", (".py", ".js", ".sh"))):
            for folder, _, names in os.walk(os.path.join(self.root, top)):
                papers += [os.path.relpath(os.path.join(folder, n), self.root) for n in sorted(names) if n.endswith(ends)]
        # The row files are read row by row; this script and the test of testflight.py name files that need not be there.
        skip = AS_WRITTEN + (LEDGER, LATER, "ops/CORRECTIONS.md", "scripts/ledger.py", "scripts/test_testflight.py")
        for paper in papers:
            text = self.read_file(paper)
            if text is None or paper.startswith(skip):
                continue
            for n, line in enumerate(text.split("\n"), 1):
                out += [f"{paper}:{n} names {path}, which does not exist" for path in
                        sorted(self.not_there(line, os.path.dirname(paper))) if path not in KNOWN_MISSING]
        for paper, most in MOST_WORDS.items():
            k = words(self.read_file(paper) or "")
            if k > most:
                out.append(f"{paper} has {k:,} words; the most is {most:,}. Shorten it, git keeps the old text")
        for r in self.open_rows:
            k = words(" ".join(r.cells))
            if k > MOST_WORDS_ROW:
                out.append(f"{r.at()}: {r.id} has {k} words; the most for an open row is {MOST_WORDS_ROW}")
        return out

    # ---------- writing ----------
    def block_title(self, group):
        if group in STAGES:
            return f"Stage {group}"
        if group in PEOPLE:
            return PEOPLE[group][0]
        name = next((s["Name"] for s in self.sessions if s["Id"] == group), None)
        return f"{group}. {name}" if name else None

    def keep_old_text(self, row):
        """Put the row as it is now, byte for byte, under '## Old text of open rows' in the archive."""
        arc, line = self.docs[ARCHIVE], self.docs[row.path].lines[row.line]
        at = arc.heading(OLD_TEXT)
        if at is None or line not in arc.lines[at:]:
            arc.append(OLD_TEXT, OPEN_HEAD, line)

    def change(self, row, **new):
        """Set cells of an open row: status, sev, where, left, close. Saves the old line first if a text changes."""
        for name, value in new.items():
            if "|" in value or "\n" in value:
                sys.exit(f"refused: {row.id}: a bar character or a new line in {name!r} breaks the table; use other words")
        names = {"left": "what is left and why", "close": "close test"}
        cells = list(row.cells)
        for name, value in new.items():
            cells[row.cols[names.get(name, name)]] = value.strip()
        if any(names.get(n) and cells[row.cols[names[n]]] != row.get(names[n]) for n in new):
            self.keep_old_text(row)
        doc = self.docs[row.path]
        doc.lines[row.line] = join_row(cells)
        doc.parse()

    def check_place(self, where):
        group = group_of(where)
        if group is None or not (group == "cut" or self.block_title(group)):
            sys.exit(f"refused: {where!r} is not a place: a unit of a session in the Sessions table (C5.2), "
                     f"{', '.join(PEOPLE)}, {', '.join(STAGES)} or cut")

    def close(self, row, status, evidence, note=""):
        """Move an open row to the archive: done under its phase letter, or cut."""
        if "|" in evidence + note or "\n" in evidence + note:
            sys.exit("refused: a bar character or a new line in the text breaks the table; use other words")
        sev = f"Severity {row.get('sev')}." if row.get("sev") not in ("", "-") else ""
        left, test = row.get("what is left and why"), row.get("close test")
        notes = " ".join(x for x in (f"[Place: {row.where}]", sev, left, f"Close test: {test}" if test else "", note) if x)
        line = join_row([row.item, "done" if status == "done" else row.get("status"), evidence, notes])
        doc = self.docs[row.path]
        del doc.lines[row.line]
        doc.parse()
        arc = self.docs[ARCHIVE]
        if status == "cut":
            arc.append(CUT, DONE_HEAD, line)
            return
        letter = re.match(r"[A-Z]*", row.id).group(0)
        title = next((t for p, t in arc.phases if p == letter), None)
        if title is None:
            sys.exit(f"refused: no '### Phase {letter}.' heading in {ARCHIVE} for {row.id}")
        arc.append(f"Phase {letter}. {title}", DONE_HEAD, line)

    def add(self, title, where, left, close, sev="-", phase="S", rid=None, status="todo"):
        self.check_place(where)
        if group_of(where) == "cut":
            sys.exit("refused: a new row cannot be cut")
        if sev not in SEVERITIES:
            sys.exit(f"refused: severity {sev!r}; use 1 to 4 or -")
        for text in (title, where, left, close):
            if "|" in text or "\n" in text:
                sys.exit("refused: a bar character or a new line in the text breaks the table; use other words")
        used = {r.id for r in self.rows}
        if rid is None:
            if phase == "T":
                sys.exit("refused: a unit of a session needs its id: --id T-C5.9")
            nums = [int(m.group(1)) for i in used for m in [re.match(phase + r"-(\d+)", i)] if m]
            if not nums:
                sys.exit(f"refused: no rows with the letter {phase!r}")
            rid = f"{phase}-{max(nums) + 1:0{3 if phase == 'S' else 2}d}"
        elif rid in used:
            sys.exit(f"refused: {rid} is taken")
        self.insert(join_row([f"{rid} {title}", status, sev, where, left, close]), group_of(where))
        return rid

    def insert(self, line, group):
        doc = self.docs[LATER if group in STAGES else LEDGER]
        title = self.block_title(group)
        if doc.heading(title) is None and doc.path == LEDGER:
            # A new block goes before the first block that comes later in the order of the sessions.
            order = [self.block_title(s["Id"]) for s in self.sessions] + [p[0] for p in PEOPLE.values()]
            after = [i for i in map(doc.heading, order[order.index(title) + 1:]) if i is not None]
            if after:
                doc.lines[min(after):min(after)] = [f"## {title}", "", *table_head(OPEN_HEAD), line, ""]
                doc.parse()
                return
        doc.append(title, OPEN_HEAD, line)

    def settle(self):
        """Put every open row under the heading of its first place; the order inside a block stays."""
        moved = 0
        while True:
            row = next((r for r in self.open_rows if r.whole and r.group and
                        (r.group == "cut" or (self.block_title(r.group) and r.block != self.block_title(r.group)))), None)
            if row is None:
                break
            moved += 1
            if row.group == "cut":
                self.close(row, "cut", "")
                continue
            doc = self.docs[row.path]
            line = doc.lines.pop(row.line)
            doc.parse()
            self.insert(line, row.group)
        self.drop_empty_blocks()
        return moved

    def drop_empty_blocks(self):
        doc = self.docs[LEDGER]
        i = 0
        while i < len(doc.lines):
            j = i + 1
            while j < len(doc.lines) and not doc.lines[j].startswith("#"):
                j += 1
            body = [l for l in doc.lines[i + 1:j] if l]
            if doc.lines[i].startswith("## ") and body == table_head(OPEN_HEAD):
                del doc.lines[i:j]
                continue
            i = j
        doc.parse()

    def save(self):
        self.settle()
        texts = {p: d.text() for p, d in self.docs.items()}
        texts[ROADMAP] = self.roadmap()
        for path, text in texts.items():
            if self.read_file(path) != text:
                full = os.path.join(self.root, path)
                with open(full + ".new", "w", encoding="utf-8") as f:
                    f.write(text)
                os.replace(full + ".new", full)

    # ---------- the roadmap ----------
    def units(self, sid):
        """(done, open) unit rows of a session: the rows of phase T, which carry the session in their id."""
        rx = re.compile(rf"T-{sid}(\.|$)")
        # The thirteen spikes of C0b are T-S1 to T-S13.
        mine = [r for r in self.rows if rx.match(r.id) or (sid == "C0b" and re.match(r"T-S\d+$", r.id))]
        return [r for r in mine if r.status == "done"], [r for r in mine if r.status not in ("done", "cut")]

    @staticmethod
    def name(row):
        """A unit's title in a few words, without its plan number: 'Case page II (F5)' -> 'Case page II'."""
        title = re.sub(r"\s*\([^)]*\)", "", row.title).split(":")[0].strip()
        if words(title) > 5:
            title = re.split(r"[,;]", title)[0].strip()
        return title

    @staticmethod
    def short(row, most=7):
        """A row in words, with its id: 'A press on Crisis is lost while a … (S-899)'."""
        w = row.title.split()
        return " ".join(w[:most]) + (" …" if len(w) > most else "") + f" ({row.id})"

    def roadmap(self):
        n = lambda k, one, many=None: f"{k} {one if k == 1 else many or one + 's'}"
        out = ["# Roadmap of Gas", "",
               "Made by `python3 scripts/ledger.py`; never edited by hand. Sessions run from top to bottom. A unit is one part of the",
               "app, done once it is in the main version. A row is one fault or wish in `ops/LEDGER.md`; a serious one can give a",
               "wrong number, lose a case, show something private, block a task or mislead (severity 3 or 4).",
               f"Papers deleted on 31 December 2026 are in git: `git show {OLD_PAPERS}:<path>`.", "",
               "## Gas 2.0", "",
               "| Session | What it gives | Status | Units done | What is left | What it waits for | What you do |",
               "|---|---|---|---|---|---|---|"]
        for s in self.sessions:
            done, left = self.units(s["Id"])
            rows = [r for r in self.docs[LEDGER].rows if r.group == s["Id"] and r not in left]
            serious = sum(r.get("sev") in ("3", "4") for r in rows)
            named = [self.name(r) for r in left if not r.id.endswith(".R")]
            parts = []
            if named:
                parts.append("; ".join(named[:3]) + (f"; {n(len(named) - 3, 'more unit')}" if len(named) > 3 else ""))
            if rows:
                kind = "older row" if s["State"] == "finished" else "row"
                parts.append(n(len(rows), kind) + (f", {serious} serious" if serious else "")
                             + (", to be placed" if s["State"] == "finished" else ""))
            waits = [s["Waits for"]] if s["Waits for"] not in ("", "-") else []
            stuck = [r for r in left + rows if r.status == "blocked"]
            if stuck:
                waits.append("blocked: " + "; ".join(self.name(r) if r in left else self.short(r) for r in stuck[:3])
                             + (f"; {len(stuck) - 3} more" if len(stuck) > 3 else ""))
            total = len(done) + len(left)
            out.append(join_row([f"{s['Id']} {s['Name']}", s["What it gives"], s["State"], f"{len(done)} of {total}",
                                 "; ".join(parts) or "-", "; ".join(waits) or "-", s["The owner"] or "-"]))
        out += ["", "## Rows that wait for a person", "", "| Who, and for what | Rows | Where to read them |", "|---|---|---|"]
        for key, (_, text, paper) in PEOPLE.items():
            k = sum(r.group == key for r in self.docs[LEDGER].rows)
            if k:
                out.append(join_row([text, str(k), paper]))
        out += ["", "## After Gas 2.0", "", "Nothing here is approved to build yet. The rows are in `ops/LATER.md`.", "",
                "| Stage | What it gives | Waits for | Rows |", "|---|---|---|---|"]
        for s in self.stages:
            k = sum(r.group == s["Stage"] for r in self.docs[LATER].rows)
            out.append(join_row([s["Stage"], s["What it gives"], s["Waits for"], str(k)]))
        c = self.totals()
        out += ["", f"**In all:** {c['all']:,} rows since the start: {c['done']:,} done, {c['two']} open for 2.0"
                    f" ({c['serious']} serious, {c['blocked']} blocked), {c['later']} for later, {c['cut']} cut."]
        return "\n".join(out) + "\n"

    def totals(self):
        two = self.docs[LEDGER].rows
        return {"all": len(self.rows), "two": len(two), "later": len(self.docs[LATER].rows),
                "done": sum(r.status == "done" for r in self.closed_rows),
                "cut": sum(r.status == "cut" for r in self.closed_rows),
                "serious": sum(r.get("sev") in ("3", "4") for r in two), "blocked": sum(r.status == "blocked" for r in two)}

    # ---------- printing ----------
    def next_row(self):
        """The first row in progress, else the first todo, in the first session that is in hand or not started."""
        for s in self.sessions:
            if s["State"] == "finished":
                continue
            mine = [r for r in self.docs[LEDGER].rows if r.group == s["Id"]]
            for wanted in ("in progress", "todo"):
                for r in mine:
                    if r.status == wanted:
                        return f"{s['Id']}, {r.item[:100]} ({wanted}; {r.at()})"
        return "none that can be worked on: every open row is blocked or waits for a person"

    def summary(self):
        out = [f"{'Session':<44} {'state':<19} units    open  sev 3-4  blocked"]
        count = lambda rows: (f"{len(rows):>4}  {sum(r.get('sev') in ('3', '4') for r in rows):>7}"
                              f"  {sum(r.status == 'blocked' for r in rows):>7}")
        rows = self.docs[LEDGER].rows
        for s in self.sessions:
            done, left = self.units(s["Id"])
            out.append(f"{s['Id'] + ' ' + s['Name']:<44} {s['State']:<19} {len(done):>2} / {len(done) + len(left):<2} "
                       + count([r for r in rows if r.group == s["Id"]]))
        for key in PEOPLE:
            out.append(f"{'waits for: ' + key:<44} {'':<19} {'':<7} " + count([r for r in rows if r.group == key]))
        c = self.totals()
        later = ", ".join(f"{s} {sum(r.group == s for r in self.docs[LATER].rows)}" for s in STAGES)
        out += [f"Open for 2.0: {c['two']}. Later: {c['later']} ({later}). Done: {c['done']}. Cut: {c['cut']}. All: {c['all']}.",
                f"Next row: {self.next_row()}"]
        return "\n".join(out)

    def show(self, what):
        rows = [r for r in self.rows if what in (r.id, r.item)]
        group = group_of(what)
        if not rows and group:
            mine = [r for r in self.open_rows if r.group == group and (what == group or first_place(r.where) == what)]
            also = [r for r in self.open_rows if r not in mine and
                    re.search(rf"(?<![\w.]){re.escape(what)}(?![\w-])", r.where.partition(";")[2])]
            text = [f"{self.block_title(group) or group}: {len(mine)} open rows"] + [self.card(r) for r in mine]
            if also:
                text.append("Also named by rows of other places: " + ", ".join(f"{r.id} ({first_place(r.where)})" for r in also))
            return "\n\n".join(text)
        if not rows:
            rows = [r for r in self.rows if r.item.startswith(what)]
        if not rows:
            sys.exit(f"no row matches {what!r}")
        ids = {r.id for r in rows}
        text = [self.card(r) for r in rows]
        text += ["Old text (from before it was shortened):\n" + self.docs[ARCHIVE].lines[r.line]
                 for r in self.docs[ARCHIVE].old if r.id in ids]
        return "\n\n".join(text)

    @staticmethod
    def card(r):
        head = [r.status] + [f"severity {r.get('sev')}"] * (r.get("sev") in ("1", "2", "3", "4")) + [r.where] * bool(r.where)
        body = [f"  {k}: {r.get(k)}" for k in ("what is left and why", "close test", "evidence", "notes") if r.get(k)]
        return "\n".join([f"{r.item}\n  [{'; '.join(head)}] {r.at()}"] + body)


def apply(led, path):
    """Rewrite many open rows: {id: {status, sev, where, left, close}}, each key optional. All or nothing.
    The line of a row as it was goes to the archive first, byte for byte."""
    with open(path, encoding="utf-8") as f:
        new = json.load(f)
    known = {r.id: r for r in led.open_rows}
    bad = []
    for i, v in new.items():
        if i not in known:
            bad.append(f"{i}: no open row has this id")
        elif not isinstance(v, dict) or not set(v) <= {"status", "sev", "where", "left", "close"}:
            bad.append(f"{i}: only status, sev, where, left and close can be set")
        else:
            v = {k: str(x) for k, x in v.items()}
            if v.get("status", "todo") not in ("todo", "in progress", "blocked"):
                bad.append(f"{i}: status {v['status']!r}; use todo, in progress or blocked (done goes by ledger.py done)")
            if v.get("sev", "-") not in SEVERITIES:
                bad.append(f"{i}: severity {v['sev']!r}")
            if "where" in v and (group_of(v["where"]) in (None, "cut") or not led.block_title(group_of(v["where"]))):
                bad.append(f"{i}: {v['where']!r} is not a place")
            if v.get("left", "x").strip() == "":
                bad.append(f"{i}: 'left' is empty")
            bad += [f"{i}: a bar character or a new line in {k!r}" for k, x in v.items() if "|" in x or "\n" in x]
    if bad:
        sys.exit("refused, nothing written:\n  " + "\n  ".join(bad))
    before = sum(words(" ".join(known[i].cells)) for i in new)
    for i, v in new.items():
        row = next(r for r in led.open_rows if r.id == i)
        led.change(row, **{k: str(x) for k, x in v.items()})
    after = sum(words(" ".join(r.cells)) for r in led.open_rows if r.id in new)
    return f"{len(new)} rows rewritten: {before:,} words before, {after:,} after"


def options(argv, names):
    """(plain arguments, {option: value}) with `names` the options that take a value."""
    args, opts = [], {}
    it = iter(argv)
    for a in it:
        if a in names:
            opts[a[2:]] = next(it, None)
            if opts[a[2:]] is None:
                sys.exit(f"{a} needs a value")
        elif a.startswith("--"):
            sys.exit(f"unknown option {a}\n\n{__doc__}")
        else:
            args.append(a)
    return args, opts


def hold_lock():
    """One writer at a time: two agents in one checkout must not overwrite each other's row. Held until the exit."""
    try:
        import fcntl
    except ImportError:
        return None
    lock = open(os.path.abspath(__file__))
    fcntl.flock(lock, fcntl.LOCK_EX)
    return lock


def main(argv):
    if argv[:1] in (["--help"], ["-h"], ["help"]):
        print(__doc__.strip())
        return 0
    args, opts = options(argv, ("--root", "--where", "--left", "--close", "--sev", "--phase", "--id"))
    root = opts.get("root") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    word = args[0].lower() if args else ""
    lock = hold_lock() if word not in ("summary", "show") else None  # noqa: F841 (the open file is the lock)
    led = Ledger(root)
    if word == "summary" and len(args) == 1:
        print(led.summary())
        return 0
    if word == "show" and len(args) == 2:
        print(led.show(args[1]))
        return 0
    if word == "check" and len(args) == 1:
        bad = led.problems() + led.paper_problems()
        if led.read_file(ROADMAP) != led.roadmap():
            bad.append(f"{ROADMAP} is stale; run python3 scripts/ledger.py")
        gone = {p: ids for p, ids in led.missing_paths().items() if p in KNOWN_MISSING}
        print(led.summary())
        if gone:
            print(f"Note: open rows name {len(gone)} papers that are not there yet (KNOWN_MISSING): "
                  + "; ".join(f"{p} ({', '.join(ids)})" for p, ids in gone.items()))
        long = [r for r in led.docs[LEDGER].rows if words(r.get("what is left and why")) > 45 or words(r.get("close test")) > 60]
        if long:
            print(f"Note: {len(long)} open rows of 2.0 are well over the word limits of LEDGER-SPEC.md (30 and 40 words)")
        print("Words: " + ", ".join(f"{p} {words(led.read_file(p) or ''):,} of {most:,}" for p, most in MOST_WORDS.items()))
        for b in bad:
            print("CHECK FAILED: " + b)
        if not bad:
            print("Check passed.")
        return 1 if bad else 0

    status = ALIASES.get(word, word)
    if status == "done" and len(args) in (3, 4):
        if args[2].strip().lower() in EMPTY_EVIDENCE:
            sys.exit("refused: a row is done only when its evidence exists (commit, test name, file:line or URL)")
        row = led.find_open(args[1])
        said = f"{row.id} is done and in the archive"
        led.close(row, "done", args[2].strip(), args[3].strip() if len(args) == 4 else "")
    elif status == "done":
        sys.exit("refused: ledger.py done <id> \"<evidence>\" [\"<note>\"]; a row is done only when its evidence exists")
    elif status in STATUSES and len(args) in (2, 3):
        row = led.find_open(args[1])
        said = f"{row.id} is {status}"
        led.change(row, status=status, **({"left": args[2]} if len(args) == 3 else {}))
    elif word == "move" and len(args) == 3:
        row = led.find_open(args[1])
        led.check_place(args[2])
        said = f"{row.id} is placed at {args[2]}"
        if args[2] == "cut":
            led.close(row, "cut", "")
        else:
            led.change(row, where=args[2])
    elif word == "add" and len(args) == 2:
        if not all(opts.get(k) for k in ("where", "left", "close")):
            sys.exit("refused: a new row needs --where, --left and --close (write \"none written\" if there is no close test)")
        rid = led.add(args[1], opts["where"], opts["left"], opts["close"], opts.get("sev", "-"),
                      opts.get("phase", "S"), opts.get("id"))
        said = f"added {rid}"
    elif word == "apply" and len(args) == 2:
        said = apply(led, args[1])
    elif word == "roadmap" and len(args) == 1:
        said = f"{ROADMAP} is made again"
    elif not args:
        said = f"{led.settle()} rows moved to their heading; {ROADMAP} is made again"
    elif len(args) >= 2 and word not in ("add", "move", "apply", "roadmap", "show", "summary", "check") \
            and status not in STATUSES:
        sys.exit(f"unknown status or command {args[0]!r}; use one of {', '.join(STATUSES)}\n\n{__doc__}")
    else:
        sys.exit(__doc__)
    led.save()
    print(said)
    for b in led.problems():
        print("WARNING " + b)
    if not args:
        print(led.summary())
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
