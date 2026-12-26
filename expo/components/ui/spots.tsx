import React from "react";
import { View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import { useTheme } from "./theme";

export const spotNames = ["clipboard", "logbook", "star", "person", "magnifier", "tray"] as const;
export type SpotName = (typeof spotNames)[number];

/**
 * C2.4 (B-15): the six small drawings of the empty states, original to Gas (content/imageCredits.ts drawnArt), in
 * PlanArt's hand: plain shapes, rounded strokes, a pale disc behind and a ground under them. Slate and teal only. No
 * gradient, whose id would clash when two are on one web page; no reading and no person. Decorative: hidden from
 * VoiceOver, as the words beside them say it.
 */
export function Spot({ name, size = 96 }: { name: SpotName; size?: number }) {
  const t = useTheme();
  const teal = t.accent;
  const paper = t.floating;
  const { ink, line } = t.tones.slate;
  const drawn: Record<SpotName, React.ReactNode> = {
    clipboard: (
      <>
        <Rect x={25} y={20} width={46} height={62} rx={8} fill={ink} />
        <Rect x={31} y={28} width={34} height={48} rx={4} fill={paper} />
        <Rect x={37} y={14} width={22} height={12} rx={5} fill={teal} />
        {[38, 50, 62].map((y, i) => (
          <React.Fragment key={y}>
            <Circle cx={39} cy={y + 2} r={3} fill={i === 0 ? teal : line} />
            <Rect x={46} y={y} width={i === 2 ? 9 : 14} height={4} rx={2} fill={line} />
          </React.Fragment>
        ))}
      </>
    ),
    logbook: (
      <>
        <Rect x={22} y={18} width={52} height={64} rx={8} fill={ink} />
        <Path d="M32 24H64Q68 24 68 28V72Q68 76 64 76H32Z" fill={paper} />
        <Path d="M54 18H64V44L59 39L54 44Z" fill={teal} />
        {[52, 62].map((y, i) => (
          <Rect key={y} x={38} y={y} width={i ? 14 : 22} height={4} rx={2} fill={line} />
        ))}
        {[32, 46, 60].map((y) => (
          <Rect key={y} x={18} y={y} width={10} height={5} rx={2} fill={line} />
        ))}
      </>
    ),
    star: (
      <>
        <Path
          d="M48 17L57 36.5L78 39L62.5 53.5L66.5 74.5L48 64L29.5 74.5L33.5 53.5L18 39L39 36.5Z"
          fill={paper}
          stroke={ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <Path d="M48 32L52.5 42L63 43.3" stroke={line} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Circle cx={76} cy={22} r={4} fill={teal} />
        <Circle cx={20} cy={26} r={3} fill={teal} />
      </>
    ),
    person: (
      <>
        <Rect x={16} y={26} width={64} height={52} rx={8} fill={ink} />
        <Rect x={22} y={36} width={52} height={36} rx={4} fill={paper} />
        <Rect x={40} y={18} width={16} height={12} rx={4} fill={teal} />
        <Circle cx={36} cy={48} r={6} fill={teal} />
        <Path d="M26 66Q26 57 36 57T46 66Z" fill={teal} />
        {[45, 54, 63].map((y, i) => (
          <Rect key={y} x={52} y={y} width={i === 2 ? 10 : 17} height={4} rx={2} fill={line} />
        ))}
      </>
    ),
    magnifier: (
      <>
        <Path d="M59 59L76 76" stroke={ink} strokeWidth={8} strokeLinecap="round" />
        <Circle cx={43} cy={43} r={22} fill={paper} stroke={ink} strokeWidth={6} />
        <Path d="M30 43Q31 32 41 30" stroke={teal} strokeWidth={5} strokeLinecap="round" fill="none" />
        {[43, 52].map((y, i) => (
          <Rect key={y} x={36} y={y} width={i ? 11 : 18} height={4} rx={2} fill={line} />
        ))}
      </>
    ),
    tray: (
      <>
        <Rect x={30} y={18} width={36} height={40} rx={5} fill={paper} stroke={line} strokeWidth={3} />
        <Rect x={37} y={28} width={22} height={4} rx={2} fill={line} />
        <Rect x={37} y={37} width={14} height={4} rx={2} fill={line} />
        <Path d="M14 50H32Q34 50 35 52L37 57Q38 59 40 59H56Q58 59 59 57L61 52Q62 50 64 50H82V74Q82 82 74 82H22Q14 82 14 74Z" fill={ink} />
        <Rect x={24} y={69} width={48} height={5} rx={2} fill={teal} />
      </>
    ),
  };
  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 96 96" accessible={false}>
        <Circle cx={48} cy={48} r={46} fill={teal} opacity={0.1} />
        <Ellipse cx={48} cy={84} rx={34} ry={3.5} fill={ink} opacity={0.2} />
        {drawn[name]}
      </Svg>
    </View>
  );
}
