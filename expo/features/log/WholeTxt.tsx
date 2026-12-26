/** S-517: text of the import screen, whose cards leave little room: at the largest text sizes no word breaks inside itself. */
import React from "react";
import { Txt, usePageWidth } from "../../components/ui";
import { textRoles, type TextRole } from "../../constants/theme";
import { wordFitCap } from "../../content/toolLive";

/** What the screen's sides and the card round the import take of the page; a card inside it takes CARD more. */
const AROUND = 2 * 20 + 2 * 17;
export const CARD = 4 + 16 + 17;
/** A check's box at its largest, and the gap after it. */
export const BOX = 2 * 24 + 12;

/** The room for a line of text, `less` what else stands beside it. */
export const useRoom = (less = 0) => Math.max(1, usePageWidth() - AROUND - less);

/**
 * C1.4: the line is a text role (running text unless told: `body` is the 16/23 it was; the import's small lines are
 * `secondary`, 13/19). The cap is worked out from the role's size.
 */
export function WholeTxt({ children, less, role = "body", ...more }: { children: string; less?: number; role?: WholeRole; bold?: boolean; muted?: boolean }) {
  const room = useRoom(less);
  return (
    <Txt role={role} maxScale={wordFitCap([children], room, textRoles[role].fontSize)} {...more}>
      {children}
    </Txt>
  );
}
/** The two roles the import's lines take. */
type WholeRole = Extract<TextRole, "body" | "secondary">;
