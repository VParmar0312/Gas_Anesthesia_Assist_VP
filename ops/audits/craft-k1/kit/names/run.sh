#!/bin/zsh
# run.sh <checkout> <set> <out.jsonl> : score.ts in 6 parts, joined.
K=${0:A:h}; TSX=$K/../../../wt/k1-old/expo/node_modules/.bin/tsx; O=$3; pids=()
for i in 0 1 2 3 4 5; do "$TSX" "$K/score.ts" "$1" "$K/sets/$2.json" $i/6 > "$O.part$i" & pids+=($!); done
bad=0; for p in $pids; do wait $p || bad=1; done
[[ $bad == 0 ]] || { print -u2 "score.ts failed on $1"; exit 1; }
cat "$O".part? | grep . > "$O"; rm -f "$O".part?
