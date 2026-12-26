import React from "react";
import { View } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import { tube } from "../../constants/theme";
import { useTheme } from "./theme";

/** The drawing's own space, in the tube's points: a tube 32 tall, with its float a little above the middle. */
const BOX = 32;
const LEVEL = 12;
const LEFT = (BOX - tube.track) / 2;

/**
 * C2.4 (craft program §3.1): Gas's mark, a float in a flow tube, drawn from the one tube geometry (constants/theme.ts
 * `tube`) and independent of the app icon. Decorative: it is hidden from VoiceOver, holds no words and shows no reading.
 * It stands on the page, not in a card, so the empty part of the tube takes the slate line, which shows there.
 */
export function GasMark({ size = 40 }: { size?: number }) {
  const t = useTheme();
  const { ink, line } = t.tones.slate;
  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`} accessible={false}>
        <Rect x={LEFT} y={0} width={tube.track} height={BOX} rx={tube.radius} fill={line} />
        <Rect x={LEFT} y={LEVEL} width={tube.track} height={BOX - LEVEL} rx={tube.radius} fill={ink} />
        <Circle cx={BOX / 2} cy={LEVEL} r={tube.float / 2 + tube.ring} fill={t.bg} />
        <Circle cx={BOX / 2} cy={LEVEL} r={tube.float / 2} fill={t.accent} />
      </Svg>
    </View>
  );
}
