import React from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { palettes } from "../../constants/theme";

/** Original decorative equipment vignette. No readings or live monitor behavior. `width`: in points; it is 10 wide to 9 high. */
export default function PlanArt({ width = 120 }: { width?: number }) {
  const {
    onHero: white,
    heroMuted: ice,
    accent: mint,
    bg: ink,
    tones,
  } = palettes.dark;
  const gold = tones.amber.ink;
  return (
    <Svg width={width} height={width * 0.9} viewBox="0 0 160 144" accessible={false}>
      <Defs>
        <LinearGradient id="planShell" x1="0%" y1="0%" x2="70%" y2="95%">
          <Stop offset="0%" stopColor={white} />
          <Stop offset="100%" stopColor={ice} />
        </LinearGradient>
        <LinearGradient id="planBag" x1="0%" y1="0%" x2="100%" y2="20%">
          <Stop offset="0%" stopColor={mint} />
          <Stop offset="100%" stopColor={palettes.light.accent} />
        </LinearGradient>
      </Defs>
      <Circle cx={80} cy={72} r={65} fill={mint} opacity={0.1} />
      <Ellipse cx={82} cy={131} rx={68} ry={6} fill={ink} opacity={0.32} />
      <Path d="M51 120V78H112V120" stroke={ice} strokeWidth={8} fill="none" />
      <Rect x={38} y={115} width={88} height={11} rx={5} fill={white} />
      {[48, 116].map((x) => (
        <Circle
          key={x}
          cx={x}
          cy={128}
          r={5}
          fill={ink}
          stroke={ice}
          strokeWidth={2}
        />
      ))}
      <Rect
        x={33}
        y={75}
        width={98}
        height={37}
        rx={6}
        fill="url(#planShell)"
      />
      {[84, 96].map((y) => (
        <Rect
          key={y}
          x={58}
          y={y}
          width={57}
          height={7}
          rx={3}
          fill={tones.teal.line}
        />
      ))}
      <Rect x={24} y={67} width={116} height={10} rx={5} fill={mint} />
      <Path
        d="M58 25V18Q58 13 63 13H91Q96 13 96 18V25"
        stroke={ice}
        strokeWidth={5}
        fill="none"
      />
      <Rect
        x={32}
        y={21}
        width={90}
        height={47}
        rx={8}
        fill="url(#planShell)"
      />
      <Rect x={37} y={26} width={64} height={36} rx={5} fill={ink} />
      <Path
        d="M42 42H51L55 37L60 52L66 31L71 42H78Q83 34 88 42H96"
        stroke={mint}
        strokeWidth={2.5}
        fill="none"
        strokeLinejoin="round"
      />
      <Path
        d="M42 55H53L55 50H70L72 55H83L85 50H96"
        stroke={gold}
        strokeWidth={2}
        fill="none"
      />
      <Circle cx={111} cy={53} r={6} fill={tones.teal.line} />
      <Circle cx={111} cy={34} r={3} fill={palettes.light.accent} />
      <Path
        d="M128 72C146 71 149 110 139 111S141 82 125 83"
        stroke={ice}
        strokeWidth={5}
        fill="none"
      />
      <Path
        d="M35 56H24Q15 56 15 65V81"
        stroke={white}
        strokeWidth={4}
        fill="none"
      />
      <Path
        d="M11 79H19C17 87 30 88 30 99C30 112 22 121 15 121C7 121 2 110 2 99C2 89 13 86 11 79Z"
        fill="url(#planBag)"
      />
      <Path
        d="M9 108Q5 98 12 92"
        stroke={ice}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M139 16L142 26L151 29L142 32L139 42L136 32L127 29L136 26Z"
        fill={gold}
      />
      <Circle cx={16} cy={38} r={3} fill={mint} />
    </Svg>
  );
}
