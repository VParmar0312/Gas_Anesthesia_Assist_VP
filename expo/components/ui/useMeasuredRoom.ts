import { useCallback, useRef, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { AX1 } from "../../constants/theme";
import type { DoseRoom } from "../../utils/highlight";

/** A width read back from the phone, with the room's line and text scale it was read at. */
export type RoomRead = { width: number; line: number; scale: number };

/**
 * The read to keep after a new one: for one line and one text scale, the widest width seen. A Text that hugs its
 * content (a row's child) is as wide as its longest line, which changes when a dose is opened or held, so the latest
 * read alone could alternate for ever (296, 259, 296: a redraw on every layout). The widest read never does, and it is
 * never more than the column was when it was read, since no text is laid out wider than its column. A new line (the
 * page's width) or a new text scale starts again, and so does a column that narrows (columnNarrowed).
 */
export const widestRead = (was: RoomRead | undefined, width: number, line: number, scale: number): RoomRead =>
  was && was.line === line && was.scale === scale ? (width > was.width ? { width, line, scale } : was) : { width, line, scale };

/** S-861: the last layout of a text: its width, the widest one kept, and when that one was kept (ms). */
export type LastLayout = RoomRead & { kept: number; since: number };
/** S-861: how long after a width was kept a narrower layout may be the text's own redraw with it, in ms. */
export const REDRAW_MS = 1000;

/**
 * S-861: whether a layout says that the column itself is narrower (something came to stand beside the text), so that the
 * kept width no longer holds. The text's own redraw can be narrower too, when it hugs its content: that is the first
 * narrower layout soon after a width was kept (REDRAW_MS), and it says nothing. Any other narrower layout is of a text
 * already drawn with the kept width, which only a narrower column (or new words) makes narrower: the reads start
 * again, as on a first draw. Under 2 pt is rounding.
 */
export const columnNarrowed = (was: LastLayout | undefined, width: number, line: number, scale: number, now: number): boolean =>
  !!was && was.line === line && was.scale === scale && width < was.width - 1 && (was.width < was.kept || now - was.since > REDRAW_MS);

/** S-861: the layout to remember after a new one. */
export function lastLayout(was: LastLayout | undefined, width: number, line: number, scale: number, now: number): LastLayout {
  const same = was && was.line === line && was.scale === scale && width <= was.kept && !columnNarrowed(was, width, line, scale, now);
  return same ? { ...was, width } : { width, line, scale, kept: width, since: now };
}

/**
 * C1.3 (T-C1.3): a dose room with the width its text was really laid out in, at accessibility text sizes. The room's
 * `line` is the narrowest column any page has (a checklist row), so in a wider column a dose that fits was parted from
 * its unit for nothing, and a line started with "mg/kg". The text is drawn once by `line`, its width is read back
 * (onLayout) and it is drawn again with that width as the line. Only the widest read for this line and scale is kept
 * (widestRead) until the column narrows (columnNarrowed), so the drawing settles. Below AX1 nothing is read and nothing
 * is drawn twice: a dose never leaves its unit there. `still`: nothing is read at any size (a crisis screen, whose lines
 * are drawn as before this unit); a crisis screen's room (`earlier`, from useDoseRoom) is still whoever asks.
 */
export function useMeasuredRoom(room: DoseRoom, still = false): [DoseRoom, ((e: LayoutChangeEvent) => void) | undefined] {
  const [read, setRead] = useState<RoomRead>();
  const last = useRef<LastLayout>(undefined);
  const { line, scale } = room;
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const width = Math.floor(e.nativeEvent.layout.width);
      const now = Date.now();
      if (columnNarrowed(last.current, width, line, scale, now)) setRead(undefined);
      last.current = lastLayout(last.current, width, line, scale, now);
      setRead((was) => widestRead(was, width, line, scale));
    },
    [line, scale],
  );
  const measured = read && read.line === line && read.scale === scale ? read.width : 0;
  return !still && !room.earlier && room.scale >= AX1 ? [measured ? { ...room, measured } : room, onLayout] : [room, undefined];
}
