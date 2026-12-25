#!/bin/zsh
# Craft C0b native baseline at HEAD (craft program section 6, ledger T-C0b.base): the session 5 END routes plus a block
# page, a setup page, Preferences and the catalogue, on three simulators, light and dark, default and largest text,
# with the app unlocked. Routes that need taps (Progress, the log sheet, the filing screen, a calculator with a
# result) are taken afterwards by hand into the same folder with the suffix names in INDEX.md.
# Metro must be running from the checkout under test: (cd expo && npm run sim:metro). Synthetic demo data only.
# Usage: zsh native-matrix-c0b.sh <outdir> [device names: pro se promax]
OUT=${1:?usage: native-matrix-c0b.sh <outdir> [pro se promax]}; shift; mkdir -p "$OUT"
APP=app.rork.anesthassist-medical-suite.dev
typeset -A UD; UD=(pro 2599DBB5-369A-4868-B6E3-AF52C120ABA5 se 4C711ACD-0141-4787-8F87-EE298B4361A5 promax F4E203EA-E1C5-42AE-9F9A-46C4D268348D)
DEVS=(${@:-pro se promax})
ROUTES=(today plan log library or "or/tools" "or/crisis" "or/crisis/mh" "appstore/crisis/high-spinal" "appstore/calculators" library/drug-1 library/block-adductor-canal library/setup-abdominal-aorta "log?wrap=1" "case/case-demo-lap-chole" "tool/apfel" "tool/local-max" capture weekly-review today/about catalogue)
match() {
  xcrun simctl spawn $1 notifyutil -p com.apple.BiometricKit_Sim.pearl.match >/dev/null 2>&1
  xcrun simctl spawn $1 notifyutil -p com.apple.BiometricKit_Sim.fingerTouch.match >/dev/null 2>&1
}
for name in $DEVS; do
  U=$UD[$name]
  xcrun simctl boot $U 2>/dev/null; xcrun simctl bootstatus $U -b >/dev/null 2>&1; sleep 4
  xcrun simctl spawn $U notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
  xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit.enrollmentChanged
  for scheme in ${=SCHEMES:-light dark}; do
    for size in ${=SIZES:-default largest}; do
      cs=large; [ $size = largest ] && cs=accessibility-extra-extra-extra-large
      xcrun simctl ui $U appearance $scheme; xcrun simctl ui $U content_size $cs
      xcrun simctl terminate $U $APP 2>/dev/null; xcrun simctl launch $U $APP >/dev/null 2>&1; sleep 4
      xcrun simctl openurl $U "exp+anesthassist-medical-suite://expo-development-client/?url=http%3A%2F%2Flocalhost%3A${METRO_PORT:-8081}"; sleep 14
      xcrun simctl openurl $U "gas-anesthesia://dev/seed?scene=demo"; sleep 4; match $U; sleep 4; match $U; sleep 3
      for r in $ROUTES; do
        case $r in log\?*|case/*|weekly-review|tool/*|capture*|catalogue|today/about) xcrun simctl openurl $U "gas-anesthesia://today"; sleep 1;; esac
        xcrun simctl openurl $U "gas-anesthesia://$r"; sleep 2; match $U; sleep 2
        f="$OUT/${name}_${scheme}_${size}_${${r//\//-}//\?/-}.png"
        xcrun simctl io $U screenshot "$f" >/dev/null 2>&1 && echo "shot $f"
      done
    done
  done
  xcrun simctl ui $U appearance light; xcrun simctl ui $U content_size large; xcrun simctl shutdown $U
done
# Two routes of one variant that look the same mean a route did not open (session 4: a sheet or the lock stayed up).
dup=$(cd "$OUT" && for d in $DEVS; do for v in light_default light_largest dark_default dark_largest; do md5 -r ${d}_${v}_*.png 2>/dev/null | sort | awk 'p==$1{print $2} {p=$1}'; done; done)
[ -n "$dup" ] && echo "SAME PICTURE TWICE: $dup"
echo "native-matrix: $(ls "$OUT" | wc -l | tr -d ' ') files in $OUT"
