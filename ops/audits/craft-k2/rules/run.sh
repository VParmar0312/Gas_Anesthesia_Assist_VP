#!/bin/zsh
# zsh run.sh <file in this folder> [path to another expo/]: runs one script; prints each test's result and what failed.
cd expo || exit 1
[ -n "$2" ] && export GAS="$2"
npx tsx --test --test-reporter=spec ../ops/audits/craft-k2/rules/$1 2>&1 | grep -v "^ *at " | grep -v '^ℹ \(suites\|cancelled\|skipped\|todo\|duration\)' | awk '!/^✔/||!f; /failing tests/{f=1}'
