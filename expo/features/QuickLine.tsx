/**
 * D-91 (owner, GAS2-Y05A-1 option c; Y-05a): a Quick-view line on a library page is drawn to at most three lines; a
 * longer one ends in a visible "More" that opens it in place, and "Less" closes it again. No word is changed or
 * removed: the full line is one tap away here and always whole in In-depth. Checklist items are not drawn with this
 * (they are reworded in sourced batches instead, Y-05b).
 * How a line is known to be long: its full height is measured once, in an invisible copy laid out at the same width,
 * then the copy is removed. A line within three lines is drawn as before, with no control.
 */
import React, { useState } from "react";
import { Text, View } from "react-native";
import { PressableScale } from "../components/ui/PressableScale";
import { useTheme } from "../components/ui";
import { lineFor, typeScale, type Tone, type TypeSize } from "../constants/theme";
import { Highlighted } from "./CaseChecklist";

export const QUICK_LINES = 3;

export function QuickLine({
  text,
  tone,
  size = 16,
  column,
}: {
  text: string;
  tone: Tone;
  size?: TypeSize;
  /** As in Highlighted. */
  column?: number;
}) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  // The width the line was measured at, and whether it ran past three lines there.
  const [measured, setMeasured] = useState<{ w: number; long: boolean }>();
  const [open, setOpen] = useState(false);
  const long = measured?.w === width ? measured.long : false;
  const needsMeasure = width > 0 && measured?.w !== width;
  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ gap: 4 }}
    >
      <Highlighted
        text={text}
        tone={tone}
        size={size}
        column={column}
        numberOfLines={long && !open ? QUICK_LINES : undefined}
      />
      {needsMeasure ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={{ position: "absolute", left: 0, top: 0, width, opacity: 0 }}
          onLayout={(e) =>
            setMeasured({
              w: width,
              long:
                e.nativeEvent.layout.height >
                lineFor(size) * QUICK_LINES + lineFor(size) / 2,
            })
          }
        >
          <Highlighted text={text} tone={tone} size={size} column={column} />
        </View>
      ) : null}
      {long ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          accessibilityLabel={
            open ? "Less, show less of this line" : "More, show the whole line"
          }
          onPress={() => setOpen(!open)}
          hitSlop={8}
          style={{
            alignSelf: "flex-start",
            minHeight: 44,
            minWidth: 44,
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              color: t.tones[tone].ink,
              fontSize: typeScale.subhead.size,
              lineHeight: lineFor(typeScale.subhead.size),
              fontWeight: "600",
            }}
          >
            {open ? "Less" : "More"}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}
