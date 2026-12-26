import React, { useRef, useState } from "react";
import { Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { metrics, radius, textRoles } from "../../constants/theme";
import { wordFitCap } from "../../content/toolLive";
import { PressableScale } from "./PressableScale";
import { ACCESSIBILITY_SCALE } from "./Row";
import { useGlove, useTheme } from "./theme";
import { capAt, largeContent } from "./Txt";

/**
 * U1.7 (B-15): a segmented control that switches between views of one screen. A tab list of tabs, each reporting
 * whether it is selected (VoiceOver: "tab, 2 of 3, selected"; the web: role="tab" with aria-selected). The selected
 * segment is a raised thumb (C2.2: its own token, lighter than the track in every scheme) set in bold, so the state does not rest on colour. Choosing a value in a form
 * stays with Choice. Each segment starts at its label's width and the row wraps, so at the largest text sizes a label
 * moves to a new line instead of running under its neighbour.
 *
 * S-114: a wrapped row left one segment alone on its own line under two (a 2 + 1 orphan). Once the segments would not
 * fit on one line, they stack instead: one column, every segment the full width. That is from xxxLarge up (font scale
 * 1.35, as Row stacks) or when a segment is measured on a lower line than the first, which also catches a long label
 * at a smaller size and the web, which always reports font scale 1. The measure starts again in a row when the window
 * width or the font scale changes; a stale measure can only stack the segments, never overlap them.
 *
 * S-547: a label grows only while its longest word fits the whole track with 8 pt on each side ("Progress" at the largest
 * text, beside another control). One size for all the labels.
 *
 * C2.2: in a row the track and its thumb are capsules; stacked, where the track is several lines tall, they take the
 * control's 12 and the badge's 8.
 */
const TRACK_PAD = 4;
const LABEL_PAD = 8;
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  display = (v) => v,
}: {
  /** The spoken name of the set ("Show"). */
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  display?: (value: T) => string;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { width, fontScale } = useWindowDimensions();
  // A measured wrap holds only for the window width, font scale and number of segments it was measured at.
  const layoutKey = `${width}:${fontScale}:${options.length}`;
  const [wrappedAt, setWrappedAt] = useState<string | null>(null);
  // The top of each segment in the row layout, by position, for one layout key.
  const tops = useRef<{ key: string; ys: number[] }>({ key: "", ys: [] });
  const stacked = fontScale >= ACCESSIBILITY_SCALE || wrappedAt === layoutKey;
  // The track's own width; until it is laid out, the window less the screen's 20 pt sides.
  const [track, setTrack] = useState(0);
  const cap = wordFitCap(options.map(display), track || Math.max(0, width - 40), textRoles.body.fontSize, 2 * (TRACK_PAD + LABEL_PAD));
  // The thumb's line, only in the schemes whose shapes have edges (OR-dim, increased contrast); clear on the others' room.
  const edge = t.containerEdge;
  const measure = (i: number) => (e: LayoutChangeEvent) => {
    if (stacked) return;
    if (tops.current.key !== layoutKey) tops.current = { key: layoutKey, ys: [] };
    const ys = tops.current.ys;
    ys[i] = e.nativeEvent.layout.y;
    const first = ys[0];
    if (first !== undefined && ys.some((y) => y !== undefined && Math.abs(y - first) > 1)) setWrappedAt(layoutKey);
  };
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      style={{
        flexDirection: stacked ? "column" : "row",
        flexWrap: stacked ? "nowrap" : "wrap",
        gap: 4,
        padding: TRACK_PAD,
        borderRadius: stacked ? radius.control : radius.pill,
        backgroundColor: t.raised,
      }}
    >
      {options.map((o, i) => {
        const on = o === value;
        return (
          <PressableScale
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => onChange(o)}
            onLayout={measure(i)}
            // C1.3: a capped label is shown large on a long press with Larger Text on (iOS Large Content Viewer).
            {...(cap === undefined ? null : largeContent(display(o)))}
            style={{
              flexGrow: stacked ? 0 : 1,
              flexBasis: "auto",
              minHeight: glove ? metrics.gloveTarget : metrics.target,
              minWidth: metrics.target,
              paddingHorizontal: LABEL_PAD,
              borderRadius: stacked ? radius.badge : radius.pill,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: edge,
              borderColor: on ? t.controlLine : "transparent",
              backgroundColor: on ? t.thumb : "transparent",
            }}
          >
            <Text
              {...capAt(cap)}
              style={{
                ...textRoles.body,
                color: on ? t.text : t.muted,
                fontWeight: on ? "600" : "400",
                textAlign: "center",
              }}
            >
              {display(o)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
