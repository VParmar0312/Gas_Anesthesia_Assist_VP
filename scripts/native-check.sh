#!/bin/zsh
# Round native check (ops/prompts/ULTRACODE-PROGRAM.md §4.5): screenshots of the given routes on two simulators,
# iPhone 17 Pro (light, default text) and Gas SE (dark, largest text), from the development build with Metro running.
# Usage, from the repository root:  METRO_PORT=8081 zsh scripts/native-check.sh <outdir> <route>...
#   e.g. zsh scripts/native-check.sh scratch/native/round today plan log library/drug-1
# Needs: the dev build installed on both simulators; Metro started with
#   (cd expo && EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client --port 8081)
# Device ids can be overridden: PRO_UDID, SE_UDID. Synthetic demo data only (gas-anesthesia://dev/seed?scene=demo).
# The app lock is on by default: the Pro unlocks with a simulated Face ID match, the SE with Touch ID.
OUT=${1:?usage: native-check.sh <outdir> <route>...}; shift; mkdir -p "$OUT"
APP=app.rork.anesthassist-medical-suite.dev
PRO=${PRO_UDID:-2599DBB5-369A-4868-B6E3-AF52C120ABA5}; SE=${SE_UDID:-4C711ACD-0141-4787-8F87-EE298B4361A5}
match() {
  xcrun simctl spawn $1 notifyutil -p com.apple.BiometricKit_Sim.pearl.match >/dev/null 2>&1
  xcrun simctl spawn $1 notifyutil -p com.apple.BiometricKit_Sim.fingerTouch.match >/dev/null 2>&1
}
for spec in "pro $PRO light large" "se $SE dark accessibility-extra-extra-extra-large"; do
  parts=(${=spec}); name=$parts[1]; U=$parts[2]
  xcrun simctl boot $U 2>/dev/null; xcrun simctl bootstatus $U -b >/dev/null 2>&1; sleep 4
  xcrun simctl spawn $U notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
  xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit.enrollmentChanged
  xcrun simctl ui $U appearance $parts[3]; xcrun simctl ui $U content_size $parts[4]
  xcrun simctl terminate $U $APP 2>/dev/null; xcrun simctl launch $U $APP >/dev/null 2>&1; sleep 4
  xcrun simctl openurl $U "exp+anesthassist-medical-suite://expo-development-client/?url=http%3A%2F%2Flocalhost%3A${METRO_PORT:-8081}"; sleep 25
  xcrun simctl openurl $U "gas-anesthesia://dev/seed?scene=demo"; sleep 4; match $U; sleep 5; match $U; sleep 8
  for r in "$@"; do
    xcrun simctl openurl $U "gas-anesthesia://$r"; sleep 3; match $U; sleep 2
    xcrun simctl io $U screenshot "$OUT/${name}_${r//\//-}.png" >/dev/null 2>&1 && echo "shot $OUT/${name}_${r//\//-}.png"
  done
  xcrun simctl ui $U appearance light; xcrun simctl ui $U content_size large; xcrun simctl shutdown $U
done
echo "native-check: $(ls "$OUT" | wc -l | tr -d ' ') files in $OUT"
