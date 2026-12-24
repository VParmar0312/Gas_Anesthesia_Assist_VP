/** S-517: text of the import screen, whose cards leave little room: at the largest text sizes no word breaks inside itself. */
import React from "react";
import { useWindowDimensions } from "react-native";
import { Txt } from "../../components/ui";
import type { TypeSize } from "../../constants/theme";
import { wordFitCap } from "../../content/toolLive";

/** What the screen's sides and the card round the import take of the window; a card inside it takes CARD more. */
const AROUND = 2 * 20 + 2 * 17;
export const CARD = 4 + 16 + 17;
/** A check's box at its largest, and the gap after it. */
export const BOX = 2 * 24 + 12;

/** The room for a line of text, `less` what else stands beside it. */
export const useRoom = (less = 0) => Math.max(1, useWindowDimensions().width - AROUND - less);

export function WholeTxt({ children, less, size = 16, ...more }: { children: string; less?: number; size?: TypeSize; bold?: boolean; muted?: boolean }) {
  const room = useRoom(less);
  return (
    <Txt size={size} maxScale={wordFitCap([children], room, size)} {...more}>
      {children}
    </Txt>
  );
}
