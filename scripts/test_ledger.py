#!/usr/bin/env python3
"""Tests of scripts/ledger.py: a command that is refused changes no file, and one that works loses no text (row S-964).

Run from the repository root: python3 -B scripts/test_ledger.py
Each test works on a small set of made-up papers in a temporary folder. Standard library only.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ledger.py")
OPEN = "| Item | Status | Sev | Where | What is left and why | Close test |\n|---|---|---|---|---|---|\n"
SESSIONS = """## Sessions

| Order | Id | Name | State | What it gives | Waits for | The owner |
|---|---|---|---|---|---|---|
| 1 | C1 | Surface | finished | Text sizes | - | - |
| 2 | K1 | Typed text | in hand | Names | - | {owner} |

| Build | After | What it is | The owner |
|---|---|---|---|
| Build A | K1 | the first test version | Install it |

## K1. Typed text

"""
ROWS = """| S-001 A name stays | todo | 2 | K1.2 | The name stays in the list. | No name stays. |
| S-002 A bar in the test | todo | 2 | K1.2 | One is lost. | `a | b` gives none. |
| S-003 A bar | in the title | todo | 2 | K1.2 | One is lost. | None is lost. |
| S-004 It waits | blocked | 1 | K1.2 | Question 1: which? | The answer is built. |
"""
QUESTIONS = """# For you to review

**1. Which one?** (a) this; (b) that. **Default:** (a). **By:** the present session (K1).

<sub>S-004</sub>

**2. When you like.** **Default:** no. **By:** any
time.
"""


class Ledger(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.write("ops/LEDGER.md", "# Ledger\n\n" + SESSIONS.format(owner="Answer FOR-REVIEW 1") + OPEN + ROWS)
        self.write("ops/LATER.md", "# Later\n\n## Stage 2.1\n\n" + OPEN)
        self.write("ops/archive/LEDGER-DONE.md", "# Done\n\n### Phase S. Faults\n\n| Item | Status | Evidence | Notes |\n|---|---|---|---|\n")
        self.write("ops/FOR-REVIEW.md", QUESTIONS)
        self.write("ops/ROADMAP.md", "")

    def path(self, name):
        return os.path.join(self.tmp.name, name)

    def write(self, name, text):
        os.makedirs(os.path.dirname(self.path(name)), exist_ok=True)
        with open(self.path(name), "w", encoding="utf-8") as f:
            f.write(text)

    def read(self, name):
        with open(self.path(name), encoding="utf-8") as f:
            return f.read()

    def run_it(self, *args):
        r = subprocess.run([sys.executable, "-B", SCRIPT, "--root", self.tmp.name, *args], capture_output=True, text=True)
        return r.returncode, r.stdout + r.stderr

    def refused(self, *args):
        papers = ("ops/LEDGER.md", "ops/LATER.md", "ops/archive/LEDGER-DONE.md")
        before = [self.read(p) for p in papers]
        code, said = self.run_it(*args)
        self.assertNotEqual(code, 0, said)
        self.assertIn("refused", said)
        self.assertEqual(before, [self.read(p) for p in papers], "a refused command changed a file")

    def test_a_done_row_moves_whole(self):
        code, said = self.run_it("done", "S-001", "abc1234; names.test.ts")
        self.assertEqual(code, 0, said)
        self.assertNotIn("S-001", self.read("ops/LEDGER.md"))
        line = next(x for x in self.read("ops/archive/LEDGER-DONE.md").split("\n") if x.startswith("| S-001 "))
        for part in ("A name stays", "done", "abc1234; names.test.ts", "The name stays in the list.", "No name stays."):
            self.assertIn(part, line)

    def test_a_row_with_a_bar_is_not_written(self):
        self.refused("done", "S-002", "abc1234")
        self.refused("done", "S-003", "abc1234")
        self.refused("start", "S-002", "One is lost still.")
        self.write("rows.json", json.dumps({"S-001": {"left": "New."}, "S-002": {"left": "New."}}))
        self.refused("apply", self.path("rows.json"))

    def test_blocked_needs_a_reason(self):
        self.refused("blocked", "S-001")
        self.assertEqual(self.run_it("blocked", "S-001", "Question 1: which?")[0], 0)
        self.assertEqual(self.run_it("blocked", "S-004")[0], 0)

    def test_empty_evidence(self):
        for word in ("pending", "later", "WIP", "tbd", "-"):
            self.refused("done", "S-001", word)

    def test_a_new_row_needs_a_good_id_and_place(self):
        rest = ("--left", "Something.", "--close", "It is gone.")
        self.refused("add", "New", "--where", "K1.2", "--id", "s 5", *rest)
        self.refused("add", "New", "--where", "K1.2", "--id", "S-001", *rest)
        self.refused("add", "New", "--where", "K9.2", *rest)
        self.refused("move", "S-001", "K1x")
        code, said = self.run_it("add", "New", "--where", "K1.2", *rest)
        self.assertEqual(code, 0, said)
        self.assertIn("S-005", said)

    def test_a_changed_text_keeps_the_old_line(self):
        self.assertEqual(self.run_it("todo", "S-001", "Only two names stay.")[0], 0)
        self.assertIn("Only two names stay.", self.read("ops/LEDGER.md"))
        self.assertIn("The name stays in the list.", self.read("ops/archive/LEDGER-DONE.md"))

    def test_questions_and_sessions_agree(self):
        self.assertNotIn("FOR-REVIEW.md: question", self.run_it("check")[1])
        self.assertNotIn("it says FOR-REVIEW", self.run_it("check")[1])
        self.write("ops/FOR-REVIEW.md", QUESTIONS.replace(" (K1)", ""))
        self.assertIn("question 1 has no session", self.run_it("check")[1])
        self.write("ops/FOR-REVIEW.md", QUESTIONS.replace("**2.", "**3."))
        self.assertIn("question 3 stands where 2 should", self.run_it("check")[1])

    def test_the_roadmap_shows_the_build_and_the_questions(self):
        self.run_it("roadmap")
        text = self.read("ops/ROADMAP.md")
        self.assertIn("**Build A**", text)
        self.assertIn("question 1; any time: 2.", text)

    def test_roadmap_keeps_current_blocker_and_future_owner_dates_separate(self):
        sessions = SESSIONS.replace("Names | - | {owner}", "Names | Fix split labels | -").replace(
            "\n\n| Build |", "\n| 3 | L1 | Look | not started | Colours | Build A | {owner} |\n\n| Build |")
        self.write("ops/LEDGER.md", "# Ledger\n\n" + sessions.format(owner="Answer FOR-REVIEW 1") + OPEN + ROWS)
        self.write("ops/FOR-REVIEW.md", QUESTIONS.replace("present session (K1)", "look session (L1)"))
        self.run_it("roadmap")
        headline = self.read("ops/ROADMAP.md").split("Made by")[0]
        self.assertIn("Fix split labels", headline)
        self.assertNotIn("Yours now", headline)
        self.assertIn("For L1", headline)
        self.assertIn("question 1; any time: 2.", headline)


if __name__ == "__main__":
    unittest.main()
