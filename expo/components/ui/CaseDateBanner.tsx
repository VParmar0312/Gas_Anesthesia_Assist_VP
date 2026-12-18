import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { palettes, space, typeScale } from "../../constants/theme";
import { useTheme } from "./index";
import { dayTitle } from "../../utils/dayTitle";

/** Original decorative calendar and checklist. The actual date is plain
 * scalable text. Local noon keeps the selected day in the phone's timezone. */
export default function CaseDateBanner({ date }: { date: string }) {
  const t = useTheme();
  // U1.6b (rule 8): the day as Today writes it ("Sat 19 Dec").
  const day = dayTitle(date);
  const mint = palettes.dark.accent,
    ink = t.hero,
    paper = t.onHero,
    sky = t.heroMuted;
  return (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: space.xl,
      }}
    >
      <View style={{ gap: space.xs, flexShrink: 1 }}>
        <Text
          style={{
            color: sky,
            fontSize: typeScale.caption.size,
            fontWeight: "700",
            letterSpacing: 2,
          }}
        >
          CASE DATE
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: paper, fontSize: typeScale.title3.size, fontWeight: "700" }}
        >
          {day}
        </Text>
      </View>
      <Svg
        accessible={false}
        aria-hidden
        width={112}
        height="100%"
        viewBox="0 0 128 80"
      >
        <Circle cx={67} cy={40} r={35} fill={mint} opacity={0.1} />
        <G transform="rotate(-9 52 40)">
          <Rect
            x={18}
            y={16}
            width={72}
            height={52}
            rx={8}
            fill={ink}
            opacity={0.32}
          />
          <Rect x={16} y={13} width={72} height={52} rx={8} fill={paper} />
          <Path d="M16 28V21Q16 13 24 13H80Q88 13 88 21V28Z" fill={mint} />
          {[32, 72].map((x) => (
            <Path
              key={x}
              d={`M${x} 9v10`}
              stroke={ink}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ))}
          {[0, 1].map((i) => (
            <G key={i}>
              {[0, 1, 2, 3].map((j) => (
                <Rect
                  key={j}
                  x={25 + 14 * j}
                  y={34 + 14 * i}
                  width={9}
                  height={8}
                  rx={2}
                  fill={i === 1 && j === 1 ? t.accent : sky}
                />
              ))}
            </G>
          ))}
        </G>
        <G transform="rotate(11 90 48)">
          <Rect
            x={72}
            y={24}
            width={36}
            height={47}
            rx={5}
            fill={mint}
            stroke={ink}
            strokeWidth={3}
          />
          <Rect
            x={83}
            y={21}
            width={14}
            height={7}
            rx={3}
            fill={sky}
            stroke={ink}
            strokeWidth={2}
          />
          {[0, 1, 2].map((i) => (
            <Path
              key={i}
              d={`M79 ${37 + i * 11}l2 2 4-5m4 3h12`}
              fill="none"
              stroke={ink}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </G>
      </Svg>
    </View>
  );
}
