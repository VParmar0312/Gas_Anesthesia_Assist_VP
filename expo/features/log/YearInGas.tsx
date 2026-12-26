/**
 * S-096: the academic year on Progress: one line per month, one mark per day, taller for more cases. The marks are too
 * small to be controls, so the picture is one image, said as one sentence with each month's count; a tap picks the
 * nearest day that has a case, and Earlier and Later, full-size buttons, go from one such day to the next.
 */
import React, { memo, useMemo, useRef, useState } from "react";
import { Platform, View, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Button, Card, EmptyState, Txt, useTheme } from "../../components/ui";
import { type CaseYear, dayNear, dayWords, monthsOf, spokenYear, unfinishedLine, yearWords } from "../../content/caseYear";
import { monthTitle } from "../../utils/dayTitle";
import { Pressable } from "../Pressable";

const SLOT = 10;
const MARK = 8;
const LINE = 16;
/** The month names' width at the default text size. */
const LABEL = 32;
/** The height of a day's mark: one case, two, three or more. */
const tall = (n: number) => (n >= 3 ? 14 : n === 2 ? 10 : 6);

/** The marks as two paths: the days gone by, and the days with cases. */
function marks(year: CaseYear, today: string) {
  const at = (date: string, h: number) => {
    const month = (Number(date.slice(5, 7)) + 5) % 12;
    return `M${(Number(date.slice(8)) - 1) * SLOT + 1} ${(month + 1) * LINE - 1}h${MARK}v-${h}h-${MARK}z`;
  };
  let past = "";
  for (let t = Date.parse(`${year.start}T00:00:00Z`); t <= Date.parse(`${today}T00:00:00Z`); t += 86_400_000)
    past += at(new Date(t).toISOString().slice(0, 10), 2);
  return { past, cases: year.days.map((d) => at(d.date, tall(d.n))).join("") };
}

export const YearInGas = memo(function YearInGas({ year, today }: { year: CaseYear; today: string }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const months = monthsOf(year);
  const drawn = useMemo(() => marks(year, today), [year, today]);
  // The day read out: the last one with a case until another is picked.
  const [picked, setPicked] = useState<string | null>(null);
  const size = useRef({ width: 0, height: 0 });
  const last = year.days.length - 1;
  const found = year.days.findIndex((d) => d.date === picked);
  const at = found < 0 ? last : found;
  const go = (i: number) => setPicked(year.days[i].date);
  const grown = Math.min(2, Math.max(1, fontScale));
  const line = Math.max(18, LINE * grown);
  const label = LABEL * grown;
  if (!year.days.length)
    return (
      <Card>
        <EmptyState section>
          {year.monthOnly ? "The cases in Gas this academic year have only a month, so no day is shown." : "No case in Gas this academic year yet."}
        </EmptyState>
      </Card>
    );
  return (
    <Card>
      <Txt>{yearWords(year)}</Txt>
      {year.unfinished ? <Txt muted role="secondary">{unfinishedLine(year)}</Txt> : null}
      <Pressable
        accessible
        accessibilityRole="image"
        accessibilityLabel={spokenYear(year)}
        focusable={false}
        onLayout={(e) => (size.current = e.nativeEvent.layout)}
        onPress={(e) => {
          const { width, height } = size.current;
          // On the web a press is a click, which has offsets in place of a touch's location.
          const click = e.nativeEvent as unknown as { offsetX?: number; offsetY?: number };
          const x = e.nativeEvent.locationX ?? click.offsetX;
          const y = e.nativeEvent.locationY ?? click.offsetY;
          if (!width || x === undefined || y === undefined) return;
          const month = months[Math.min(11, Math.max(0, Math.floor((y / height) * 12)))];
          go(dayNear(year, month, Math.min(31, Math.max(1, Math.ceil(((x - label) / (width - label)) * 31)))));
        }}
        style={{ flexDirection: "row" }}
      >
        <View pointerEvents="none" style={{ width: label }}>
          {months.map((m) => (
            <View key={m} style={{ height: line, justifyContent: "center" }}>
              <Txt role="label" muted>
                {monthTitle(m).slice(0, 3)}
              </Txt>
            </View>
          ))}
        </View>
        <View pointerEvents="none" style={{ flex: 1 }}>
          <Svg width="100%" height={line * 12} viewBox={`0 0 ${31 * SLOT} ${12 * LINE}`} preserveAspectRatio="none">
            <Path d={drawn.past} fill={t.line} />
            <Path d={drawn.cases} fill={t.tones.slate.ink} />
          </Svg>
        </View>
      </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Button title="Earlier" hint="Goes to the day before with a case." subtle disabled={at === 0} onPress={() => go(at - 1)} />
        <Button title="Later" hint="Goes to the next day with a case." subtle disabled={at === last} onPress={() => go(at + 1)} />
      </View>
      {/* After the buttons, as its length changes with the day: they stay under the finger at any text size. */}
      <View accessibilityLiveRegion="polite" aria-live={Platform.OS === "web" ? "polite" : undefined}>
        <Txt bold>{dayWords(year.days[at], today)}</Txt>
      </View>
      <Txt muted role="secondary">
        {`A taller mark is more cases. These are your cases in Gas only, not your ACGME log.${year.monthOnly ? ` ${year.monthOnly === 1 ? "1 older case has" : `${year.monthOnly} older cases have`} only a month and ${year.monthOnly === 1 ? "is" : "are"} not shown.` : ""}`}
      </Txt>
    </Card>
  );
});
