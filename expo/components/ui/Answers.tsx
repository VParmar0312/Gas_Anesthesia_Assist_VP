import React from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Pressable } from "../../features/Pressable";
import { AX1, metrics, radius, rowFill, textRoles } from "../../constants/theme";
import { wordFitCap } from "../../content/toolLive";
import { useGlove, useTheme } from "./theme";
import { capAt, largeContent, Txt } from "./Txt";
import { usePageWidth } from "./usePageWidth";

/** The control's face stands 6 pt inside its row on each side: 36 pt tall in a 48 pt target. */
const FACE_INSET = 6;
/** The thumb stands 2 pt inside the track. */
const THUMB_INSET = 2;
/** A segment's least width; two make the 88 pt control. */
const SEGMENT = 44;
const LABEL_PAD = 8;

/**
 * C2.2 (T-C2.2, S-855 item 1): Choice's two-segment variant, for a question with two short answers ("Yes", "No") that may
 * also have none. A radio group, not a switch: with nothing chosen no thumb is drawn and the group says "Unanswered", so a
 * question nobody answered never looks like "No". Tapping the chosen answer takes it back. The label stands at the left and
 * the control at the right of one row; from the first accessibility size the control goes under the label, full width.
 */
export function Answers({
  label,
  options,
  value,
  onChange,
  display,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  display: (option: string) => string;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  const page = usePageWidth();
  const under = fontScale >= AX1;
  const answered = options.includes(value);
  // The thumb's line, only in the schemes whose shapes have edges (OR-dim, increased contrast).
  const edge = t.containerEdge;
  // From AX1 each answer has its share of a card's width, and its longest word stays whole there.
  const cap = under ? wordFitCap(options.map(display), (page - 72) / options.length, textRoles.body.fontSize, 2 * LABEL_PAD) : undefined;
  return (
    <View style={{ flexDirection: under ? "column" : "row", alignItems: under ? "stretch" : "center", columnGap: 12, rowGap: 4 }}>
      <View style={under ? null : rowFill}>
        <Txt bold>{label}</Txt>
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={answered ? label : `${label}. Unanswered`}
        style={{ flexDirection: "row", minWidth: SEGMENT * options.length }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: FACE_INSET,
            bottom: FACE_INSET,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: t.controlLine,
            backgroundColor: t.raised,
          }}
        />
        {options.map((option) => {
          const on = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${display(option)}`}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              // iOS reads the answers one by one, never the group's own name, so each says that none is chosen yet.
              accessibilityValue={answered ? undefined : { text: "Unanswered" }}
              accessibilityHint={on ? "Takes the answer back" : undefined}
              onPress={() => onChange(on ? "" : option)}
              {...(cap === undefined ? null : largeContent(display(option)))}
              style={({ pressed }) => ({
                flexGrow: 1,
                flexBasis: 0,
                minWidth: SEGMENT,
                minHeight: glove ? metrics.gloveTarget : metrics.target,
                paddingHorizontal: LABEL_PAD,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.75 : 1,
              })}
            >
              {on ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: THUMB_INSET,
                    right: THUMB_INSET,
                    top: FACE_INSET + THUMB_INSET,
                    bottom: FACE_INSET + THUMB_INSET,
                    borderRadius: radius.pill,
                    borderWidth: edge,
                    borderColor: t.controlLine,
                    backgroundColor: t.thumb,
                  }}
                />
              ) : null}
              <Text {...capAt(cap)} style={{ ...textRoles.body, color: on ? t.text : t.muted, fontWeight: on ? "600" : "400" }}>
                {display(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
