import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { radius } from "../../constants/theme";

/**
 * C2.2 (T-C2.2, craft program §3.2 "Pills"): a capsule is one line. The corner of a control that hugs its label: the pill
 * radius while the label is on one line, the control's 12 once it wraps, so a round end never cuts into a second line.
 *
 * Two measures, because either alone misses a case. `onText`, the label's own height, sees two lines inside a box that is
 * tall anyway (a glove-mode chip); `onBox`, the control's height, sees a button stretched to a taller neighbour, where a
 * round end beside a square one would look like two kinds of control. `line` is one line of the label as drawn (its line
 * height times its text scale), `floor` the control's minimum height and `padding` what stands above and under the label.
 * The corner changes neither measure, so it cannot loop. `guess` is the first frame, before anything is measured.
 *
 * The heights are kept, not the answer: when the text size changes on an open screen the phone may lay the text out before
 * the app hears the new size, and an answer worked out with the old `line` would then stay until the screen is left.
 */
export function useCapsule({ line, floor, padding, guess = false }: { line: number; floor: number; padding: number; guess?: boolean }) {
  const [text, setText] = useState<number>();
  const [box, setBox] = useState(0);
  // Half way between one line and two.
  const most = 1.5 * line;
  const tall = (text === undefined ? guess : text > most) || box > Math.max(floor, most + padding) + 1;
  return {
    corner: tall ? radius.control : radius.pill,
    onText: (e: LayoutChangeEvent) => setText(e.nativeEvent.layout.height),
    onBox: (e: LayoutChangeEvent) => setBox(e.nativeEvent.layout.height),
  };
}
