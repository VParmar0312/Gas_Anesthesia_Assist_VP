#!/usr/bin/env python3
"""Print the facts a 3.0 planner needs, read from the repository (X-07). It writes no file.

    python3 scripts/state_brief.py

A planning model (any tool) runs this first: it lists what Gas 2.0 already has, what is left, what is blocked and why,
and every owner decision by id and first words, so a plan neither rebuilds what exists nor re-asks what is decided.
"""
import os
import re
import subprocess

import ledger

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return r.stdout.strip()


def short(text, n):
    text = re.sub(r"\s+", " ", text).strip()
    return text if len(text) <= n else text[: n - 1].rstrip() + "…"


def count_files(rel, pattern):
    total = 0
    for dirpath, dirs, files in os.walk(os.path.join(ROOT, rel)):
        dirs[:] = [d for d in dirs if d not in ("node_modules", "dist", ".expo")]
        total += sum(1 for f in files if re.search(pattern, f))
    return total


def count_matches(rel, file_pattern, regex):
    rx = re.compile(regex, re.M)
    total = 0
    for dirpath, dirs, files in os.walk(os.path.join(ROOT, rel)):
        dirs[:] = [d for d in dirs if d not in ("node_modules", "dist", ".expo")]
        for f in files:
            if re.search(file_pattern, f):
                with open(os.path.join(dirpath, f), encoding="utf-8", errors="ignore") as fh:
                    total += len(rx.findall(fh.read()))
    return total


def sizes():
    """App size measures; computed here (not inside f-strings) so the script runs on Python 3.8+."""
    functions_dir = os.path.join(ROOT, "supabase", "functions")
    return [
        ("Route files", count_files("expo/app", r"\.tsx$"), "`.tsx` files under `expo/app/`"),
        ("Content modules", count_files("expo/content", r"\.(ts|json)$"), "`.ts`/`.json` under `expo/content/`"),
        ("Test files", count_files("expo/tests", r"\.test\.ts$"), "`expo/tests/*.test.ts`"),
        ("Test cases (static count)", count_matches("expo/tests", r"\.test\.ts$", r"^\s*(?:test|it)\("),
         "`test(` or `it(` at line start; `npm test` reports the run count"),
        ("Supabase migrations", count_files("supabase/migrations", r"\.sql$"), "`supabase/migrations/*.sql`"),
        ("Edge functions", len([d for d in os.listdir(functions_dir) if not d.startswith("_")]),
         "`supabase/functions/*`"),
    ]


def decisions():
    out = []
    for line in open(os.path.join(ROOT, "ops", "DECISIONS.md"), encoding="utf-8"):
        m = re.match(r"^\|\s*(D-\d+[a-z]?)\s*\|\s*([^|]*)\|\s*([^|]*)\|", line)
        if m:
            out.append((m.group(1), m.group(2).strip(), short(m.group(3).replace("**", ""), 150)))
    return out


def why(row):
    return row.get("what is left and why") or row.get("notes")


def build():
    led = ledger.Ledger(ROOT)
    lines = [
        "# State of Gas 2.0 (for 3.0 planning)",
        "",
        f"Read from commit `{git('rev-parse', '--short', 'HEAD')}` by `python3 scripts/state_brief.py`.",
        "",
        "**Read with:** `AGENTS.md` (rules), `ops/ROADMAP.md` (sessions and stages), `ops/DECISIONS.md` (full text of the",
        "decisions listed below), `ops/FOR-REVIEW.md` (open owner questions).",
        "",
        "## 1. Size of the app today",
        "",
        "| Measure | Count | How counted |",
        "|---|---|---|",
    ]
    for label, value, how in sizes():
        lines.append(f"| {label} | {value} | {how} |")
    lines += ["", "## 2. Rows by phase letter", "",
              "| Phase | Done | Total | In progress | Blocked | To do | Cut |", "|---|---|---|---|---|---|---|"]
    letters = {}
    for r in led.rows:
        letters.setdefault(r.phase or re.match(r"[A-Z]*", r.id).group(0), []).append(r.status)
    for pid, title in led.docs[ledger.ARCHIVE].phases:
        st = letters.get(pid, [])
        lines.append(f"| {pid}. {title} | {st.count('done')} | {len(st)} | {st.count('in progress')} | "
                     f"{st.count('blocked')} | {st.count('todo')} | {st.count('cut')} |")
    c = led.totals()
    lines += ["", f"All: {c['done']} of {c['all']} rows done, {c['two']} open for 2.0, {c['later']} for later, {c['cut']} cut."]

    lines += ["", "## 3. Blocked rows and why", ""]
    lines += [f"- **{short(r.item, 80)}** ({r.where}): {short(why(r), 220)}" for r in led.open_rows if r.status == "blocked"]
    lines += ["", "## 4. In-progress rows", ""]
    lines += [f"- **{short(r.item, 80)}** ({r.where}): {short(why(r), 160)}" for r in led.open_rows
              if r.status == "in progress"]
    lines += ["", "## 5. Not started, by session or stage (titles only)", ""]
    groups = {}
    for r in led.open_rows:
        if r.status == "todo":
            groups.setdefault(led.block_title(r.group) or r.where, []).append(short(r.item, 70))
    lines += [f"- **{g}** ({len(items)}): " + "; ".join(items) for g, items in groups.items()]
    lines += ["", "## 6. Owner decisions (never re-ask; full text in `ops/DECISIONS.md`)", "",
              "| ID | Date | Decision (first words) |", "|---|---|---|"]
    for did, when, text in decisions():
        lines.append(f"| {did} | {when} | {text.replace('|', '/')} |")
    lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    print(build())
