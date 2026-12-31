#!/usr/bin/env python3
"""The old name of `python3 scripts/ledger.py check`; exits 0 or 1. The craft program tells sessions to run it (S-964)."""
import sys

import ledger

if __name__ == "__main__":
    sys.exit(ledger.main(["check"]))
