# Spike S6: rounded numerals (decides plan §3.1 item 2 and the numeral roles of unit C1.3)

Written 24 Dec 2026 by a read-only prep agent. Nothing here was run. Code was checked against the **installed**
React Native 0.88.2 source in `expo/node_modules/react-native` and the app's files; file:line is given. `WT` is
the throwaway worktree's root (worktree A: JavaScript only, today's dev client). No patient data: digits only.

## 1. Question

With `fontFamily: "ui-rounded"` (SF Pro Rounded through the system font API), do `fontVariant: ["tabular-nums"]`
digits really have **one width** at weights 600 and 700, at the sizes Gas uses, and are those widths within
what the app's line-break code assumes for a digit? Both 24 Dec reports list this as "not verified on a device"
(`native-materials.md` §8, `native-verify-materials.md` row 19).

## 2. What the app does today (read, with file:line)

- Numeral roles: `numeral` 17/25 weight 600, `numeralLarge` 22/28 weight 600, `numeralHero` 34/41 weight 700, all
  with `fontVariant: ["tabular-nums"]` and no `fontFamily` (`expo/constants/theme.ts:41-44`).
- The plan's use (§3.1 item 2): rounded, tabular, "value 600, unit 400 muted, never split", on Today, Plan, the
  case page, Log, Progress, weekly review, the recap and widgets; **system face** on every Library page, tool and
  crisis page; "Rounded dose numerals are asked at the Build A pause (default no)".
- **The line-break code** is `drawnWidth` in `expo/utils/highlight.ts:164-169`, a private function that estimates
  a string's width "from SF, in ems": `%`, `m`, `M`, `W` 0.9; a space and `. , : ; / ( ) [ ] f i j l r t I` 0.3;
  other small letters 0.57; **everything else, digits and dashes included, 0.62** (comment at `:160-163`). It
  decides where a dose token, a ratio or a range may break from text size AX1 (1.786, `theme.ts:63`) upward
  (`highlight.ts:188,208,225-255,275,326,440`). Its callers pass `room.numberSize` and `room.scale`
  (`highlight.ts:158`, type `DoseRoom`).
- The largest text scale the app has measured is 3.571 (`theme.ts:86`: "16 × 3.571 = 57.1 px").
- Files that use the numeral roles today: `components/ui/Result.tsx`, `Chip.tsx`, `Row.tsx`, `clinical.tsx`,
  `components/flow/NumberChip.tsx`, `features/DoseLine.tsx`, `DrugDetail.tsx`, `CaseChecklist.tsx`,
  `SharedValueChips.tsx`, `today/TodayCharts.tsx`, `log/ProgressView.tsx`, `log/WrapUp.tsx`
  (`grep -rln "numeral" components features app`).

So the comparison with `drawnWidth` matters in two places: (a) any rounded screen that also runs text through
`utils/highlight.ts`, and (b) the default-no question of rounded dose numerals, where `drawnWidth` is the code
that keeps "25–75 mcg/kg/min" from breaking inside a unit.

## 3. Facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| `fontFamily` `"ui-rounded"` maps to `UIFontDescriptorSystemDesignRounded`; also `system-ui`, `ui-sans-serif`, `ui-serif`, `ui-monospace`. The lookup is an exact dictionary match, so the string must be bare `"ui-rounded"` on iOS (no fallback list) | `expo/node_modules/react-native/ReactCommon/react/renderer/textlayoutmanager/platform/ios/react/renderer/textlayoutmanager/RCTFontUtils.mm:375-383` |
| `tabular-nums` is applied as the font feature `kNumberSpacingType` / `kMonospacedNumbersSelector` | same file `:83-84` |
| `Text` has `onTextLayout` (per-line `width`) | `expo/node_modules/react-native/types_generated/Libraries/Text/TextProps.d.ts:156` |

Whether the Rounded design honours that feature at every weight is exactly what is not known.

## 4. File to add in the worktree (never merged)

### 4.1 `WT/expo/app/spike/s6.tsx` (new)

```tsx
/**
 * SPIKE S6, throwaway. Measures the drawn width of each digit (a run of ten, so the per-digit error is a tenth
 * of the layout's rounding) in the rounded and the system face, and compares with the app's line-break estimate.
 * Results: on screen, and one "[S6] {...}" line per spec in Metro's log.
 */
import React, { useMemo, useRef, useState } from "react";
import { PixelRatio, Platform, ScrollView, Text, View, type FontVariant } from "react-native";
import { Stack } from "expo-router";
import { useTheme } from "../../components/ui/theme";

/** Copied from utils/highlight.ts:164-169, which does not export it. Keep the two the same. */
const drawnWidth = (text: string, size: number, scale: number) => {
  let em = 0;
  for (const c of text.replace(/[\u200B\u2060]/g, ""))
    em += /[%mMW]/.test(c) ? 0.9 : /[\s.,:;/()[\]fijlrtI]/.test(c) ? 0.3 : /[a-z]/.test(c) ? 0.57 : 0.62;
  return em * size * scale;
};

const DIGITS = "0123456789".split("");
const MARKS = [".", ",", ":", "/", "–", "-", "%", "\u00A0"];
const SAMPLES = ["1:200,000", "0.02–0.1", "25–75", "3\u00A0/\u00A019", "12:34", "100%", "07:30"];
const RUN = 10;

type Spec = { face: "ui-rounded" | "system"; weight: "400" | "600" | "700"; size: number; tabular: boolean };
const SPECS: Spec[] = [
  ...(["ui-rounded", "system"] as const).flatMap((face) =>
    (["400", "600", "700"] as const).flatMap((weight) =>
      // 17, 22, 34: the numeral roles (theme.ts:41-44). 61: 17 pt at the largest text scale, 3.571 (theme.ts:86).
      [17, 22, 34, 61].map((size) => ({ face, weight, size, tabular: true })),
    ),
  ),
  // Controls: proportional figures must NOT be one width, or this page cannot see a difference at all.
  { face: "ui-rounded", weight: "600", size: 34, tabular: false },
  { face: "system", weight: "600", size: 34, tabular: false },
];
const keyOf = (s: Spec) => `${s.face}|${s.weight}|${s.size}|${s.tabular ? "tab" : "prop"}`;
const round = (n: number) => Math.round(n * 1000) / 1000;

export default function SpikeS6() {
  const t = useTheme();
  const seen = useRef(new Map<string, number>());
  const [done, setDone] = useState(0);
  const total = SPECS.length * (DIGITS.length + MARKS.length + SAMPLES.length);
  const record = (id: string, width: number) => {
    if (seen.current.has(id)) return;
    seen.current.set(id, width);
    if (seen.current.size === total) setDone(total);
  };

  const rows = useMemo(() => {
    if (done !== total) return [];
    return SPECS.map((s) => {
      const k = keyOf(s);
      const adv = DIGITS.map((d) => seen.current.get(`${k}|d${d}`)! / RUN);
      const min = Math.min(...adv);
      const max = Math.max(...adv);
      const marks = Object.fromEntries(
        MARKS.map((m) => [m === "\u00A0" ? "nbsp" : m, { em: round(seen.current.get(`${k}|m${m}`)! / RUN / s.size), code: round(drawnWidth(m, 1, 1)) }]),
      );
      const samples = Object.fromEntries(
        SAMPLES.map((x) => [x.replace(/\u00A0/g, "_"), { drawn: round(seen.current.get(`${k}|s${x}`)!), code: round(drawnWidth(x, s.size, 1)) }]),
      );
      const row = {
        spec: k,
        digitMin: round(min),
        digitMax: round(max),
        spread: round(max - min),
        widest: DIGITS[adv.indexOf(max)],
        narrowest: DIGITS[adv.indexOf(min)],
        digitEm: round(max / s.size),
        codeEm: 0.62,
        overCode: max / s.size > 0.62,
        marks,
        samples,
        samplesOverCode: SAMPLES.filter((x) => seen.current.get(`${k}|s${x}`)! > drawnWidth(x, s.size, 1)).map((x) => x.replace(/\u00A0/g, "_")),
      };
      console.log(`[S6] ${JSON.stringify(row)}`);
      return row;
    });
  }, [done, total]);
  if (rows.length) console.log(`[S6] device ${Platform.OS} ${String(Platform.Version)} pixelRatio ${PixelRatio.get()} specs ${rows.length}`);

  const cell = (s: Spec, id: string, text: string) => (
    <Text
      key={id}
      allowFontScaling={false}
      numberOfLines={1}
      onTextLayout={(e) => record(id, e.nativeEvent.lines[0]?.width ?? 0)}
      style={{
        alignSelf: "flex-start",
        fontSize: s.size,
        fontWeight: s.weight,
        color: t.text,
        ...(s.face === "ui-rounded" ? { fontFamily: "ui-rounded" } : null),
        // Corrected (check-materials.md): `as const` gives a readonly tuple that FontVariant[] may refuse.
        ...(s.tabular ? { fontVariant: ["tabular-nums"] as FontVariant[] } : null),
      }}
    >
      {text}
    </Text>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, paddingTop: 64, gap: 8 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text selectable style={{ fontSize: 13, color: t.text }}>
        {done === total ? `S6 done: ${rows.length} specs measured. See the lines below and Metro's log.` : `S6 measuring ${seen.current.size} of ${total}…`}
      </Text>
      {rows.map((r) => (
        <Text key={r.spec} selectable style={{ fontSize: 12, color: r.spread > 0.05 || r.overCode ? t.danger : t.text }}>
          {`${r.spec}  digit ${r.digitMin}–${r.digitMax} pt  spread ${r.spread}  em ${r.digitEm} (code 0.62)${r.samplesOverCode.length ? `  wider than the code: ${r.samplesOverCode.join(" ")}` : ""}`}
        </Text>
      ))}
      {/* The measured text. A wide parent inside a sideways scroller, so a 61-pt run of ten digits never wraps. */}
      <ScrollView horizontal>
        <View style={{ width: 2400 }}>
          {SPECS.map((s) => {
            const k = keyOf(s);
            return (
              <View key={k} style={{ marginTop: 12 }}>
                <Text allowFontScaling={false} style={{ fontSize: 11, color: t.muted }}>{k}</Text>
                {DIGITS.map((d) => cell(s, `${k}|d${d}`, d.repeat(RUN)))}
                {MARKS.map((m) => cell(s, `${k}|m${m}`, m.repeat(RUN)))}
                {SAMPLES.map((x) => cell(s, `${k}|s${x}`, x))}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScrollView>
  );
}
```

Notes for the builder:
- A run of no-break spaces can be trimmed or measured as zero by the text system; if `marks.nbsp.em` is 0, wrap
  the run between two digits (`"0" + nbsp.repeat(10) + "0"`) and subtract two digit advances. Say so.
- If `onTextLayout` gives `lines: []` for some cell, switch that cell to `onLayout` (`nativeEvent.layout.width`),
  which is rounded to the pixel grid (0.5 pt on the SE, 0.33 pt on the Pro): the per-digit error is then a tenth
  of that, still under the pass limit.
- `t.danger`, `t.muted`, `t.text`, `t.bg` are palette keys (`expo/constants/theme.ts:113-123`).
- 650 text cells mount at once (26 specs x 25 strings); the page takes a second or two to finish. If the first line stays at
  "measuring", a cell never reported: read the last `[S6]`-less state by adding a `console.log` in `record`.

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S6

Nothing. JavaScript only; today's dev client is enough (worktree A). The fonts are the simulator runtime's own.

## 6. Steps on the simulator

Devices, all three, because the system font differs by iOS version and the pixel grid by device: "Gas SE"
`4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667), "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). Boot and open the dev client as in `scripts/native-check.sh:19-24`. `spike` is a public route, so
no unlock is needed.

```sh
U=4C711ACD-0141-4787-8F87-EE298B4361A5; OUT=<the lead's scratch dir>/s6; mkdir -p "$OUT"
# Metro's output must be kept: start it as
#   (cd WT/expo && EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client --port 8081 2>&1 | tee $OUT/metro.log)
xcrun simctl openurl $U "gas-anesthesia://spike/s6"; sleep 8
xcrun simctl io $U screenshot "$OUT/se_summary.png"
grep -F '[S6]' $OUT/metro.log | sed 's/^.*\[S6\] //' > "$OUT/se.jsonl"     # one JSON object per spec, plus the device line
```

Repeat with the other two device ids (`pro.jsonl`, `promax27.jsonl`); clear or split `metro.log` between
devices so the lines are not mixed.

1. The first line of the page must read "S6 done: 26 specs measured" (24 tabular specs and 2 controls).
2. Scroll the page: any line drawn in the danger colour is a spec whose digits are not one width (spread over
   0.05 pt) or whose digit is wider than the code's 0.62 em. Screenshot those lines.
3. Scroll the sideways block to a `ui-rounded|700|34|tab` group and take one screenshot: ten rows of ten digits
   must end at the same x by eye. That picture is the human-readable proof beside the numbers.
4. Bold Text. Turn on Settings, Accessibility, Display & Text Size, Bold Text; reopen the link; save
   `se_bold.jsonl`. (The system then draws heavier weights; tabular widths must still hold.) Turn it off.

**iOS 18: open until the owner installs the runtime.** Same steps on "Gas 18" (`ios18.jsonl`). SF Pro Rounded
ships with every iOS since 13, so it will draw; the widths may differ from iOS 26 and 27.

Summarise all files in one table:

```sh
python3 - "$OUT"/*.jsonl <<'EOF'
import json, sys
for path in sys.argv[1:]:
    for line in open(path):
        line = line.strip()
        if not line.startswith("{"):
            continue
        r = json.loads(line)
        flag = ("NOT-TABULAR " if r["spread"] > 0.05 and r["spec"].endswith("tab") else "") + ("OVER-CODE " if r["overCode"] else "")
        print(f'{path.split("/")[-1]:16} {r["spec"]:28} spread {r["spread"]:<6} em {r["digitEm"]:<6} widest {r["widest"]} {flag}{" ".join(r["samplesOverCode"])}')
EOF
```

## 7. What to measure

| Measure | From | Recorded as |
|---|---|---|
| Spread of the ten digit advances, per tabular spec | `spread` | pt; the worst over all devices, for rounded 600 and 700 |
| The same for the two proportional controls | `spread` | pt; must be clearly above zero |
| Widest digit in ems | `digitEm` | against the code's 0.62 |
| Rounded against system at the same weight and size | `digitMax` of the two faces | ratio (how much wider a hero number gets) |
| Marks (`. , : / – - %` and the no-break space) in ems | `marks` | against the code's 0.3, 0.62 and 0.9 |
| Whole sample tokens | `samples`, `samplesOverCode` | drawn pt against the code's estimate |
| Bold Text | `se_bold.jsonl` | spread again |

## 8. Go / no-go

The plan gives the requirement, not a number: rounded numerals are "tabular, value 600, unit 400 muted, never
split" (§3.1 item 2), and S6 checks "tabular widths at 600 and 700 against the line-break code" (§6).

Proposed numbers, for the lead to accept or change before the run:
- **Valid run:** both proportional controls show a spread above **0.5 pt** at 34 pt. If not, the page cannot
  see a width difference and the run proves nothing.
- **Go on tabular** (C1.3 gives the numeral roles `fontFamily: "ui-rounded"`): every `ui-rounded` tabular spec at
  weights 600 and 700, at 17, 22, 34 and 61 pt, on iOS 26.2 and 27.2, has a spread of at most **0.05 pt**, with
  Bold Text on as well.
- **No-go on tabular:** any of those specs above 0.05 pt. Then the roles keep the system face (as today), or
  only the weight that passed is used; say which weights and sizes failed.
- **Against the line-break code:**
  - `digitEm` at most **0.62** and no sample in `samplesOverCode` for the rounded specs: the code's estimate is
    still on the safe side; nothing in `utils/highlight.ts` changes.
  - `digitEm` above 0.62, or a sample wider than the code's estimate: **not a no-go for the plan's default**
    (doses stay in the system face), but (1) rounded dose numerals are then answered "no" at the Build A pause
    unless `drawnWidth` gets a per-face digit width through the pinned-test procedure of the program's §4.4,
    and (2) C1.3's scout must list every rounded screen that calls `utils/highlight.ts` and keep those lines in
    the system face. Record the measured em so that change is a number, not a guess.
  - The same check on the **system** specs is a free audit of today's constant: if the system face itself is
    over 0.62 at weight 700, that is a finding for the ledger whatever happens to the rounded face.
- **Open, not a pass,** for iOS 18 until it is run.

## 9. What the simulator cannot show (phone list)

- Nothing about widths: the simulator uses the runtime's real fonts and text system, so the numbers hold for a
  phone on the same iOS version. What a phone adds is the iOS versions the Mac has no runtime for.
- Taste: whether rounded numerals read as Gas's own at arm's length, and beside system-face units. Owner's look
  at the Build A pause (report `research-apple-platform-design.md` R18: "Needs an owner look on a phone").
- The web: `ui-rounded` resolves only in Safari; other browsers fall back to the next family. The web gate's
  screenshots will show the fallback face, so S6's numbers say nothing about the web export. C1.3 should use
  `Platform.select` (bare `"ui-rounded"` on iOS, a stack on the web: verify report row 19).

## 10. Upstream issues read for this spike

Searched on 24 Dec 2026: `gh search issues --repo expo/expo --state open -- "tabular-nums OR ui-rounded"`
returned nothing. `gh issue list --repo facebook/react-native --state open --search "tabular-nums"` and
`--search "ui-rounded fontFamily"` each returned no open issue. No upstream issue is cited for S6; the evidence
is the installed source in §3 and the run itself.
