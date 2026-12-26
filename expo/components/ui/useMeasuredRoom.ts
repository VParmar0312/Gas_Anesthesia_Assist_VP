import { useCallback, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { AX1 } from "../../constants/theme";
import type { DoseRoom } from "../../utils/highlight";

/** A width read back from the phone, with the room's line and text scale it was read at. */
export type RoomRead = { width: number; line: number; scale: number };

/**
 * The read to keep after a new one: for one line and one text scale, the widest width seen. A Text that hugs its
 * content (a row's child) is as wide as its longest line, which changes when a dose is opened or held, so the latest
 * read alone could alternate for ever (296, 259, 296: a redraw on every layout). The widest read never does, and it is
 * never more than the column, since no text is laid out wider than its column. A new line (the page's width) or a new
 * text scale starts again.
 */
export const widestRead = (was: RoomRead | undefined, width: number, line: number, scale: number): RoomRead =>
  was && was.line === line && was.scale === scale ? (width > was.width ? { width, line, scale } : was) : { width, line, scale };

/**
 * C1.3 (T-C1.3): a dose room with the width its text was really laid out in, at accessibility text sizes. The room's
 * `line` is the narrowest column any page has (a checklist row), so in a wider column a dose that fits was parted from
 * its unit for nothing, and a line started with "mg/kg". The text is drawn once by `line`, its width is read back
 * (onLayout) and it is drawn again with that width as the line. Only the widest read for this line and scale is kept
 * (widestRead), so the drawing settles. Below AX1 nothing is read and nothing is drawn twice: a dose never leaves its
 * unit there. `still`: nothing is read at any size (a crisis screen, whose lines are drawn as before this unit); a
 * crisis screen's room (`earlier`, from useDoseRoom) is still whoever asks.
 */
export function useMeasuredRoom(room: DoseRoom, still = false): [DoseRoom, ((e: LayoutChangeEvent) => void) | undefined] {
  const [read, setRead] = useState<RoomRead>();
  const { line, scale } = room;
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const width = Math.floor(e.nativeEvent.layout.width);
      setRead((was) => widestRead(was, width, line, scale));
    },
    [line, scale],
  );
  const measured = read && read.line === line && read.scale === scale ? read.width : 0;
  return !still && !room.earlier && room.scale >= AX1 ? [measured ? { ...room, measured } : room, onLayout] : [room, undefined];
}
