#!/usr/bin/env python3
"""Pick-up report for a model switch (X-03, X-05; ops/guides/MULTI-MODEL.md).

Run from the repository root right after switching models:

    python3 scripts/pickup.py            # baton, git state, commits to review, review flags
    python3 scripts/pickup.py --since <commit>   # review from another commit than the baton's

It only reads. It prints:
  1. ops/BATON.md's table (who held the baton, the row in hand, the next step);
  2. git state: branch, uncommitted files (on a shared Mac folder the last model may have left some), ahead/behind;
  3. the commits since the baton's "Last reviewed commit", with files changed;
  4. review flags in that range: test lines removed, clinical content files changed without a Corrections row,
     strings that look like secrets, and the ledger rows whose status changed.
The flags are prompts for a human-quality review, not verdicts: read the diff behind each one.
"""
import os
import re
import subprocess
import sys

import ledger

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BATON = os.path.join(ROOT, "ops", "BATON.md")

# Content files whose wording is clinical (AGENTS.md §6: changes need a cited Corrections row).
CLINICAL = re.compile(r"^expo/content/(?!.*\.test\.)(.*)\.(ts|json)$")
SECRET = re.compile(r"(sk-ant-[A-Za-z0-9_-]{8,}|sb_secret_[A-Za-z0-9_-]{8,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"
                    r"|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,})")


def git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""


def corrections_rows(commit):
    """Rows of the Corrections table at a commit: ops/CORRECTIONS.md, or the ledger itself before the split (S-964)."""
    text = git("show", f"{commit}:ops/CORRECTIONS.md") or git("show", f"{commit}:ops/LEDGER.md")
    part = text.split("## Corrections", 1)
    if len(part) < 2:
        return 0
    section = part[1].split("\n## ", 1)[0]
    return sum(1 for l in section.splitlines() if l.startswith("| ") and not l.startswith("| ---"))


def row_states(commit):
    """{row: status} at a commit, from the three row files (one file before the split)."""
    rows = ledger.Ledger(ROOT, read=lambda path: git("show", f"{commit}:{path}")).rows
    return {r.item: r.status for r in rows}


def baton_fields():
    if not os.path.exists(BATON):
        return {}
    fields = {}
    for line in open(BATON, encoding="utf-8"):
        m = re.match(r"^\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*$", line)
        if m and m.group(1) not in ("Field", "---"):
            fields[m.group(1)] = m.group(2)
    return fields


def main():
    since = None
    if "--since" in sys.argv:
        after = sys.argv[sys.argv.index("--since") + 1:]
        if not after or after[0].startswith("-"):
            print("usage: python3 scripts/pickup.py [--since <commit>]", file=sys.stderr)
            sys.exit(2)
        since = after[0]
    fields = baton_fields()
    print("== 1. Baton (ops/BATON.md)")
    if not fields:
        print("   no ops/BATON.md: read ops/HANDOFF.md §2 instead")
    for k, v in fields.items():
        print(f"   {k}: {v}")

    print("\n== 2. Git state")
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    print(f"   branch: {branch}  head: {git('log', '-1', '--format=%h %s')}")
    dirty = git("status", "--porcelain")
    print("   uncommitted: " + ("none" if not dirty else "\n     " + dirty.replace("\n", "\n     ")))
    upstream = git("rev-parse", "--abbrev-ref", "@{u}")
    if upstream:
        counts = git("rev-list", "--left-right", "--count", f"{upstream}...HEAD").split()
        if len(counts) == 2:
            print(f"   vs {upstream}: behind {counts[0]}, ahead {counts[1]} (run git pull if behind)")

    if since is None:
        m = re.search(r"\b([0-9a-f]{7,40})\b", fields.get("Last reviewed commit", ""))
        since = m.group(1) if m else None
    print("\n== 3. Commits to review")
    if not since or not git("rev-parse", "--verify", "--quiet", since + "^{commit}"):
        print(f"   no usable 'Last reviewed commit' ({since!r}); pass --since <commit>")
        return 0
    log = git("log", "--format=%h %ad %s", "--date=short", f"{since}..HEAD")
    if not log:
        print(f"   none since {since}: nothing to review")
        return 0
    print("   " + log.replace("\n", "\n   "))
    print("   files: " + git("diff", "--shortstat", f"{since}..HEAD"))

    print("\n== 4. Review flags")
    names = git("diff", "--name-only", f"{since}..HEAD").splitlines()
    flags = 0
    removed_tests = [l for l in git("diff", "-U0", f"{since}..HEAD", "--", "expo/tests").splitlines()
                     if l.startswith("-") and not l.startswith("---") and re.search(r"assert|test\(|expect", l)]
    if removed_tests:
        flags += 1
        print(f"   test lines removed or changed: {len(removed_tests)} (check none was weakened; AGENTS.md §4)")
        for l in removed_tests[:8]:
            print("     " + l[:140])
    clinical = [n for n in names if CLINICAL.match(n)]
    corrections_added = corrections_rows(since) < corrections_rows("HEAD")
    if clinical:
        flags += 1
        print(f"   clinical content files changed: {len(clinical)}; read each hunk: additive is fine, a changed"
              " existing value needs a Corrections row with a source"
              + (" (Corrections table gained rows in this range)" if corrections_added
                 else " (the Corrections table gained no rows in this range)"))
        for n in clinical[:12]:
            print("     " + n)
    added = "\n".join(l for l in git("diff", "-U0", f"{since}..HEAD").splitlines() if l.startswith("+"))
    if SECRET.search(added):
        flags += 1
        print("   SECRET-LIKE STRING ADDED: stop, tell the owner, do not copy it anywhere")
    before = row_states(since)
    status_rows = [(state, item) for item, state in row_states("HEAD").items()
                   if state in ("done", "blocked", "in progress") and before.get(item) != state]
    if status_rows:
        print(f"   ledger rows set done, blocked or in progress: {len(status_rows)}")
        for state, item in status_rows[:15]:
            print(f"     {state}: {item[:100]}")
    if not flags:
        print("   no automatic flags; still read the code diff (git diff " + since + "..HEAD -- expo supabase scripts)")
    print("\nWhen the review is done, set 'Last reviewed commit' in ops/BATON.md to " + git("rev-parse", "--short", "HEAD"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
