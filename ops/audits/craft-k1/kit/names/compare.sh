#!/bin/zsh
# compare.sh <new checkout> [--all] [--heldout] : old (wt/k1-old, scored once and kept) against new, on sets/rows.json and sets/open.json.
# --all prints every changed line, not the first 25 of a kind. --heldout scores that set too and prints counts only: once, at the end, by the reader.
set -e
cd ${0:A:h}; NEW=${1:?compare.sh <new checkout>}; NEW=${NEW:A}; OLD=${PWD:A}/../../../wt/k1-old; TSX=$OLD/expo/node_modules/.bin/tsx
[[ -f $NEW/expo/utils/deidentify.ts ]] || { print -u2 "no checkout at $NEW"; exit 1; }
sets=(rows open); [[ "$*" == *--heldout* ]] && sets+=(heldout); flags=(); [[ "$*" == *--all* ]] && flags+=(--all)
for s in $sets; do
  [[ out/$s.old.jsonl -nt sets/$s.json && out/$s.old.jsonl -nt score.ts ]] || ./run.sh $OLD $s out/$s.old.jsonl
  ./run.sh $NEW $s out/$s.new.jsonl
done
$TSX compare.ts $flags $sets
