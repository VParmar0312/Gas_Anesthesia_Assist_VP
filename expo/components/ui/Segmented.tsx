import React, { useRef, useState } from "react";
import { Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { metrics, radius, textRoles } from "../../constants/theme";
import { wordFitCap } from "../../content/toolLive";
import { MotionSlide, useMoves } from "./Motion";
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
 *
 * C3.4 (Slide): in a row the thumb travels to the segment that is chosen. It is a view of its own only on the way: it takes the
 * new segment's width at once, stands in for that segment's own fill, which is clear meanwhile, and goes when it has arrived.
 * It never leaves the track: out of a narrow last segment it sets out with its right end on that one's, and what holds it cuts
 * it at the track's padding, for a second choice on the way.
 * Stacked, wrapped, not measured yet, with Reduce Motion or in a static scope the segment is filled at once.
 */
const TRACK_PAD = 4;
const GAP = 4;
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
  // The width of each segment, for one layout key. A place is the sum of those before it: the web tells of a new width, never
  // of a new place alone.
  const [widths, setWidths] = useState<{ key: string; of: number[] }>({ key: "", of: [] });
  const place = (i: number, e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (stacked) return;
    setWidths((was) => {
      const of = was.key === layoutKey ? [...was.of] : [];
      if (of[i] === w) return was;
      of[i] = w;
      return { key: layoutKey, of };
    });
  };
  const at = options.indexOf(value);
  const moves = useMoves();
  const measured = !stacked && widths.key === layoutKey && options.every((_, i) => widths.of[i] !== undefined);
  /** Where a segment starts, from the inside of the track's padding. */
  const xOf = (i: number) => widths.of.slice(0, i).reduce((x, w) => x + w + GAP, 0);
  /** Where the thumb sets out from: that segment's start, but no further right than there is room for its new width. */
  const outOf = (i: number) => Math.min(xOf(i), xOf(options.length) - GAP - widths.of[at]);
  const mayMove = moves && measured && at >= 0;
  // The thumb's way, by number: where it set out from (null: it does not move). A second choice on the way only gives it another end.
  const [trip, setTrip] = useState<{ n: number; at: number; from: number | null }>({ n: 0, at, from: null });
  // The last way whose end was reached. Set by the motion alone, and `trip` while drawing alone (S-880).
  const [arrived, setArrived] = useState(0);
  const onWay = trip.from !== null && arrived !== trip.n;
  let now = trip;
  if (!mayMove) now = trip.at === at && trip.from === null ? trip : { ...trip, at, from: null };
  else if (trip.at !== at) now = onWay || trip.at < 0 ? { ...trip, at } : { n: trip.n + 1, at, from: outOf(trip.at) };
  if (now !== trip) setTrip(now);
  const travels = now.from !== null && arrived !== now.n;
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      style={{
        flexDirection: stacked ? "column" : "row",
        flexWrap: stacked ? "nowrap" : "wrap",
        gap: GAP,
        padding: TRACK_PAD,
        borderRadius: stacked ? radius.control : radius.pill,
        backgroundColor: t.raised,
      }}
    >
      {travels ? (
        <View pointerEvents="none" style={{ position: "absolute", top: TRACK_PAD, bottom: TRACK_PAD, left: TRACK_PAD, right: TRACK_PAD, borderRadius: radius.pill, overflow: "hidden" }}>
          <MotionSlide
            from={now.from!}
            x={xOf(at)}
            width={widths.of[at]}
            onEnd={() => setArrived(now.n)}
            style={{ borderRadius: radius.pill, borderWidth: edge, borderColor: t.controlLine, backgroundColor: t.thumb }}
          />
        </View>
      ) : null}
      {options.map((o, i) => {
        const on = o === value;
        const filled = on && !travels;
        return (
          <PressableScale
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => onChange(o)}
            onLayout={(e) => {
              measure(i)(e);
              place(i, e);
            }}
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
              borderColor: filled ? t.controlLine : "transparent",
              backgroundColor: filled ? t.thumb : "transparent",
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
