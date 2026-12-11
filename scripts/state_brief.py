#!/usr/bin/env python3
"""Write ops/v3/STATE-OF-2.0.md: the facts a 3.0 planner needs, generated from the repository (X-07).

    python3 scripts/state_brief.py            # writes the file and prints a one-line summary
    python3 scripts/state_brief.py --stdout   # prints the brief instead

A planning model (any tool) should start from this brief rather than the 400-line handoff: it lists what Gas 2.0
already has, what is left, what is blocked and why, and every owner decision by id and first words, so a plan
neither rebuilds what exists nor re-asks what is decided. Regenerate it before each planning session; never edit
it by hand.
"""
import importlib.util
import os
import re
import subprocess
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ops", "v3", "STATE-OF-2.0.md")


def load_ledger():
    spec = importlib.util.spec_from_file_location("ledger", os.path.join(ROOT, "scripts", "ledger.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.Ledger(os.path.join(ROOT, "ops", "LEDGER.md"))


def git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return r.stdout.strip()


def cell(row, name):
    i = row["cols"].get(name)
    return row["cells"][i].strip() if i is not None and i < len(row["cells"]) else ""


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


def build():
    led = load_ledger()
    phases = {p["id"]: p["title"] for p in led.phases}
    by_phase = {pid: [] for pid in phases}
    for r in led.rows:
        by_phase[r["phase"]].append(r)

    lines = [
        "# State of Gas 2.0 (generated for 3.0 planning)",
        "",
        f"**Generated:** {date.today().isoformat()} from commit `{git('rev-parse', '--short', 'HEAD')}` by "
        "`python3 scripts/state_brief.py`. Do not edit by hand; regenerate before each planning session.",
        "",
        "**Read with:** `AGENTS.md` (rules), `ops/PLAN.md` (2.0 goals and build order), `ops/DECISIONS.md` (full text of",
        "the decisions listed below), `ops/OWNER-REVIEW.md` (open owner questions), `ops/PARITY.md` (competitors).",
        "",
        "## 1. Size of the app today",
        "",
        "| Measure | Count | How counted |",
        "|---|---|---|",
    ]
    for label, value, how in sizes():
        lines.append(f"| {label} | {value} | {how} |")
    lines += [
        "",
        "## 2. Ledger by phase",
        "",
        "| Phase | Done | Total | In progress | Blocked | To do |",
        "|---|---|---|---|---|---|",
    ]
    for pid, title in phases.items():
        rows = by_phase[pid]
        st = [cell(r, "status").lower() for r in rows]
        lines.append(f"| {pid}. {title} | {st.count('done')} | {len(rows)} | {st.count('in progress')} | "
                     f"{st.count('blocked')} | {st.count('todo')} |")
    total = len(led.rows)
    done = sum(1 for r in led.rows if cell(r, "status").lower() == "done")
    lines += ["", f"All: {done} of {total} rows done.", ""]

    lines += ["## 3. Blocked rows and why", ""]
    for r in led.rows:
        if cell(r, "status").lower() == "blocked":
            lines.append(f"- **{short(cell(r, 'item'), 80)}** ({r['phase']}): {short(cell(r, 'notes'), 220)}")
    lines += ["", "## 4. In-progress rows", ""]
    for r in led.rows:
        if cell(r, "status").lower() == "in progress":
            lines.append(f"- **{short(cell(r, 'item'), 80)}** ({r['phase']}): {short(cell(r, 'notes'), 160)}")
    lines += ["", "## 5. Not started, by phase (titles only)", ""]
    for pid, title in phases.items():
        todo = [short(cell(r, "item"), 70) for r in by_phase[pid] if cell(r, "status").lower() == "todo"]
        if todo:
            lines.append(f"- **{pid}. {title}** ({len(todo)}): " + "; ".join(todo))
    lines += ["", "## 6. Owner decisions (never re-ask; full text in `ops/DECISIONS.md`)", "",
              "| ID | Date | Decision (first words) |", "|---|---|---|"]
    for did, when, text in decisions():
        lines.append(f"| {did} | {when} | {text.replace('|', '/')} |")
    lines.append("")
    return "\n".join(lines), done, total


def main():
    text, done, total = build()
    if "--stdout" in sys.argv:
        print(text)
        return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(text)
    print(f"wrote {os.path.relpath(OUT, ROOT)}: {done} of {total} rows done, {len(text.splitlines())} lines")
    return 0


if __name__ == "__main__":
    sys.exit(main())
