#!/bin/zsh
# compare.sh <new checkout> [set …]: old (frozen) and new side by side; prints only the lines whose result changed, with counts by
# kind. Sets: rows open held (default: rows open). The old code never changes, so its results are kept in out/ by the set's hash.
# "held" is never tuned on: ask for it by name, once, at the end.
set -e
here=${0:A:h}; new=${1:?usage: compare.sh <new checkout> [set …]}; shift
old=/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/wt/k1-old
tsx=$old/expo/node_modules/.bin/tsx; tag=$(basename ${new:A})
sets=($@); (( $#sets )) || sets=(rows open)
for s in $sets; do
  h=$(cat $here/sets/$s.json $here/score.ts | shasum | cut -c1-12); o=$here/out/$s.old.$h.jsonl
  [[ -s $o ]] || { rm -f $here/out/$s.old.*(N); $here/run.sh $old $s $o.part && mv $o.part $o; }
  $here/run.sh $new $s $here/out/$s.$tag.jsonl
  echo "######## $s"; $tsx $here/changed.ts $here/sets/$s.json $o $here/out/$s.$tag.jsonl
done
