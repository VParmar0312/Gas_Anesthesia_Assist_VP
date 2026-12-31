#!/bin/zsh
# run.sh <checkout> <set name> <out.jsonl>: one set through one checkout, in 4 parts at once.
set -e
here=${0:A:h}; tsx=/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/wt/k1-old/expo/node_modules/.bin/tsx
set_=$here/sets/$2.json; tmp=$(mktemp -d); n=${K1_PARTS:-4}
pids=()
for i in {0..$((n-1))}; do $tsx $here/score.ts ${1:A} $set_ $i/$n > $tmp/$i & pids+=($!); done
for p in $pids; do wait $p; done
# Back in the order of the set.
cat $tmp/* | python3 -c "import sys,json; print('\n'.join(sorted((l.rstrip('\n') for l in sys.stdin if l.strip()), key=lambda l: json.loads(l)['n'])))" > $3
rm -r $tmp
