import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import { textRoles } from "../../constants/theme";
import { useNumeralFace, useTheme } from "../../components/ui";

/**
 * U2.6 (S-006): Today's two small charts, drawn in SVG. Both are pictures of numbers the card already says in words,
 * so they are hidden from VoiceOver and the screen reader; the card's name stays its visible text ("Pace …", "This
 * week …"). The ring is the action teal on a hairline track, never red: being behind pace is not an alarm.
 */
function Hidden({ children }: React.PropsWithChildren) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      aria-hidden
    >
      {children}
    </View>
  );
}

const RING = 36;
const STROKE = 4;

/** The share of the ACGME minimums on pace, 0 to 100, as a ring that fills clockwise from the top. */
export function PaceRing({ percent }: { percent: number }) {
  const t = useTheme();
  const r = (RING - STROKE) / 2;
  const around = 2 * Math.PI * r;
  const shown = Math.min(100, Math.max(0, percent)) / 100;
  return (
    <Hidden>
      <Svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`}>
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={r}
          stroke={t.line}
          strokeWidth={STROKE}
          fill="none"
        />
        {shown > 0 ? (
          <Circle
            cx={RING / 2}
            cy={RING / 2}
            r={r}
            stroke={t.accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${around * shown} ${around}`}
            fill="none"
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
          />
        ) : null}
      </Svg>
    </Hidden>
  );
}

const BARS_HIGH = 28;

/** Monday to Sunday: one bar per day, as tall as the cases logged that day against the week's busiest day. */
export function WeekBars({
  days,
}: {
  days: { letter: string; logged: number }[];
}) {
  const t = useTheme();
  const most = Math.max(1, ...days.map((d) => d.logged));
  const slot = 10;
  const gap = 4;
  const width = days.length * slot + Math.max(0, days.length - 1) * gap;
  return (
    <Hidden>
      <Svg width={width} height={BARS_HIGH} viewBox={`0 0 ${width} ${BARS_HIGH}`}>
        {days.map((d, i) => {
          const h = Math.max(3, Math.round((d.logged / most) * BARS_HIGH));
          return (
            <Rect
              key={i}
              x={i * (slot + gap)}
              y={BARS_HIGH - h}
              width={slot}
              height={h}
              rx={2}
              fill={d.logged ? t.accentFill : t.line}
            />
          );
        })}
      </Svg>
    </Hidden>
  );
}

/** A chart's value beside it, in the tabular numeral role so figures line up. */
export function ChartValue({
  children,
  large = false,
}: {
  children: React.ReactNode;
  large?: boolean;
}) {
  const t = useTheme();
  const face = useNumeralFace();
  return (
    <Text
      style={[large ? textRoles.numeralLarge : textRoles.numeral, { color: t.text }, face]}
    >
      {children}
    </Text>
  );
}

/**
 * The chart and its value on one row, the chart first. S-885: every row is as high as the ring, the taller chart, so two
 * charts side by side have their captions on one line.
 */
export function ChartRow({ children }: React.PropsWithChildren) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: RING }}>
      {children}
    </View>
  );
}
