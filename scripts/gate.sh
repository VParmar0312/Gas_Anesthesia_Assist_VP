#!/bin/bash
# Round gate (ops/prompts/ULTRACODE-PROGRAM.md §4.5; craft program §5 item 9). Thirteen steps, each with its own log and
# exit code; steps that do not depend on each other run together.
#
#   scripts/gate.sh <checkout> <out dir> [engine]
#
#   <checkout>  the repository root to gate (this checkout: "." ; a worktree: its path). expo/node_modules must be installed.
#   <out dir>   where the logs, summary.txt and the iOS export go (a scratch folder; created if absent). One gate per
#               out dir at a time: a second one is refused.
#   [engine]    optional motion engine, exported as GAS_MOTION_ENGINE to every step (legacy or reanimated, craft program §3.4).
#
# Prints the summary and exits 0 only on "GREEN 13 of 13" with no stopped journey. A step that runs longer than
# GATE_STEP_SECONDS (default 1800) is stopped and counts as failed. Two gates can run on one Mac only in two checkouts
# (each rewrites its own expo/dist); give the second GATE_PORT_BASE (default 8311: the browser steps are given it and
# the four ports after it).
#
# C1.3 (T-C1.3): the budget step runs two checks, one after the other, and is green only when both exit 0:
# scripts/surface-budget.js (the surface budgets) and scripts/unit-wrap-check.js (no line starts with a unit at the
# largest text; it takes any free port). Both write to budget.log. The gate still counts thirteen steps.
#
# C3.1 (T-C3.1): two more checks run inside steps that were there. The ios step ends with scripts/engine-check.js (the
# bundle holds the motion engine this gate was given, and no other). The flow step ends with scripts/motion-check.js (every
# named motion moves, ends, and stands still with Reduce Motion). Each step is green only when all it runs exit 0.
#
# C3.5 (T-C3.5): so does scripts/swipe-check.js, last in the flow step: the swiped rows of the export's own engine, with
# motion on and with Reduce Motion side by side (about 50 s).
#
# By hand, on the same export, when Today or its Crisis chip was changed (S-934, S-948): scripts/today-sides-check.js expo/dist. No
# step runs it. It exits 1 when a line on Today leaves the page's two sides, Crisis is off the middle, or a card's way to OR and back stops.
#
# S-858: the test step loads expo/tests/helpers/assertGuard.cjs (as npm test and npm run test:e2e do themselves) before every test process, so a failing assert.ok with
# no message is printed at once in every file (without it Node can spend minutes at 99% CPU and print nothing).
set -u
if [ $# -lt 2 ] || [ $# -gt 3 ]; then echo "usage: scripts/gate.sh <checkout> <out dir> [engine]" >&2; exit 2; fi
R=$(cd "$1" 2>/dev/null && pwd) || { echo "gate: no such checkout: $1" >&2; exit 2; }
[ -f "$R/expo/package.json" ] || { echo "gate: $R is not a Gas checkout (no expo/package.json)" >&2; exit 2; }
[ -d "$R/expo/node_modules" ] || { echo "gate: $R/expo/node_modules is missing; run npm ci in expo/ first" >&2; exit 2; }
case "${3:-}" in
  "") ;;
  legacy|reanimated) export GAS_MOTION_ENGINE="$3" ;;
  *) echo "gate: engine must be legacy or reanimated (got $3)" >&2; exit 2 ;;
esac
mkdir -p "$2" && L=$(cd "$2" && pwd) || { echo "gate: cannot make the out dir: $2" >&2; exit 2; }
mkdir "$L/.running" 2>/dev/null || { echo "gate: another gate is writing to $L (remove $L/.running if none is)" >&2; exit 2; }
trap 'rmdir "$L/.running" 2>/dev/null' EXIT
P=${GATE_PORT_BASE:-8311}
T=${GATE_STEP_SECONDS:-1800}
STEPS="typecheck lint test content e2e web ios journeys flow a11y budget overnight datetext"
export NODE_PATH="$R/expo/node_modules"
export LANG=${LANG:-en_US.UTF-8}
rm -f "$L/summary.txt"
step() { # step <name> <command...>: run it under a time limit, keep its log, record its exit code and seconds
  local n=$1; shift
  local s; s=$(date +%s)
  # In its own process group, so that at the limit the children in the step's process group (node, Metro) stop with
  # it; a child that left the group (Playwright starts its browser detached) has 10 s to be closed by its parent.
  # A step stopped at the limit is rc=124 whatever its own exit code says (a process that handles TERM can exit 0).
  perl -e '$t = shift; $p = fork; if (!$p) { setpgrp(0, 0); exec @ARGV or exit 127 } $SIG{ALRM} = sub { $late = 1; kill "TERM", -$p; sleep 10; kill "KILL", -$p }; alarm $t; waitpid $p, 0; exit($late ? 124 : ($? & 127 ? 128 + ($? & 127) : $? >> 8))' "$T" "$@" > "$L/$n.log" 2>&1
  local rc=$?
  echo "$n rc=$rc $(( $(date +%s) - s ))s" >> "$L/summary.txt"
  return $rc
}
cd "$R/expo" || exit 2
GUARD="$R/expo/tests/helpers/assertGuard.cjs"
GUARDED="${NODE_OPTIONS:-}"; [ -f "$GUARD" ] && GUARDED="$GUARDED --require \"$GUARD\""
step typecheck npm run typecheck & step lint npm run lint & step test env NODE_OPTIONS="$GUARDED" npm test & step content npm run content:check & wait
step e2e npm run test:e2e & step web npx expo export --platform web & step ios sh -c 'npx expo export --platform ios --output-dir "$1" && node "$2" "$1"' ios "$L/dist-ios" "$R/scripts/engine-check.js" & wait
cd "$R" || exit 2
D=expo/dist
step journeys node scripts/review-journeys.js $D --port "$P" & step flow sh -c 'node scripts/flow-audit.js "$1" --port "$2"; a=$?; node scripts/motion-check.js "$1" --port 0; b=$?; node scripts/swipe-check.js "$1"; c=$?; [ "$a" = 0 ] && [ "$b" = 0 ] && [ "$c" = 0 ]' flow $D $((P + 1)) & step a11y node scripts/a11y-audit.js $D --port $((P + 2)) & wait
step budget sh -c 'node scripts/surface-budget.js "$1"; a=$?; node scripts/unit-wrap-check.js "$1" --port 0; b=$?; [ "$a" = 0 ] && [ "$b" = 0 ]' budget $D & step overnight env TZ=America/New_York node scripts/overnight-audit.js $D --port $((P + 3)) & step datetext node scripts/date-text-check.js $D --port $((P + 4)) & wait
# A step is green only when the summary holds exactly one line for it and that line says rc=0.
GREEN=0
for n in $STEPS; do
  if [ "$(grep -c "^$n rc=" "$L/summary.txt")" = 1 ] && grep -q "^$n rc=0 " "$L/summary.txt"; then GREEN=$((GREEN + 1)); fi
done
STOPS=$(grep -c STOP "$L/journeys.log" 2>/dev/null); STOPS=${STOPS:-0}
{
  echo "STOP lines: $STOPS"
  echo "engine: ${GAS_MOTION_ENGINE:-not set}"
  echo "commit: $(git -C "$R" rev-parse --short HEAD 2>/dev/null)$([ -z "$(git -C "$R" status --porcelain 2>/dev/null)" ] || echo ' (with uncommitted changes)')"
} >> "$L/summary.txt"
if [ "$GREEN" = 13 ] && [ "$STOPS" = 0 ]; then echo "GREEN 13 of 13" >> "$L/summary.txt"; cat "$L/summary.txt"; exit 0; fi
if [ "$GREEN" = 13 ]; then echo "RED: 13 steps green, but $STOPS journey STOP lines" >> "$L/summary.txt"; else echo "RED $GREEN of 13" >> "$L/summary.txt"; fi
cat "$L/summary.txt"; exit 1
