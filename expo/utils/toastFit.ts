import { metrics, textRoles } from "../constants/theme";
import { textWidthEstimate } from "../content/toolLive";

/**
 * The height a message can take over the OR tab's log button and leave the Crisis row whole (D-74). Measured on a 375 x 667
 * phone at the largest text: the row ends at 282 and the footer without a message starts at 418, so 136 less the 8 between
 * the message and the button, and some room for a word that breaks early.
 */
export const OR_MESSAGE_HEIGHT = 116;
/** The same below the accessibility sizes, measured at 1.235 on that phone: the row ends at 280, a message's end is at 530. */
export const OR_MESSAGE_HEIGHT_BELOW = 232;
/** What glove mode takes from both: the Crisis row ends 13 lower and the case's button starts 16 higher, and the footer's own edge
 * stands 8 above the message. */
export const OR_GLOVE_LOSS = 37;
/** The window the two heights were measured on. A shorter one (an SE with Display Zoom: 320 x 568) has that much less room. */
export const OR_MEASURED_WINDOW = 667;
/** Under this window height the OR tab has room for one short line only, at every text size. */
export const SHORT_WINDOW = 600;
/** Anywhere else a message that stays takes no more than this part of the window, so its cross and the page stay in reach. */
export const MESSAGE_SHARE = 0.4;
/** The space beside a message's words, on both sides (S-889), and what an action takes of the right one: its own padding. */
export const TOAST_SIDE = 16;
export const TOAST_ACTION_SIDE = 12;

/**
 * C2.4 (D-74): the largest text scale at which a message (components/ui/Toast.tsx), its Undo or Redo and its cross are no
 * higher than `height`; undefined when it is so at the phone's own size. Never under 1. `width`: the page's. `under`: the
 * actions may go under the words, in a row of their own.
 */
export function toastFit({ message, back, cross, width, fontScale, height = OR_MESSAGE_HEIGHT, target = metrics.target, under = false }: { message: string; back?: string; cross: boolean; width: number; fontScale: number; height?: number; target?: number; under?: boolean }): number | undefined {
  if (!message) return undefined;
  const { fontSize, lineHeight } = textRoles.body;
  const acts = !!back || cross;
  // The page's sides (20 each), then the message's own.
  const inside = width - 40 - 2 * TOAST_SIDE;
  const fits = (scale: number) => {
    const button = back ? Math.max(metrics.target, textWidthEstimate(back, fontSize * scale) + 2 * TOAST_ACTION_SIDE) : 0;
    const room = acts ? inside + TOAST_ACTION_SIDE - 4 - button - (cross ? metrics.target : 0) : inside;
    // Under half (60% without a cross) the actions go under the words, in a row of their own.
    const row = acts && room < inside * (cross ? 0.5 : 0.6);
    if (row && !under) return false;
    const words = textWidthEstimate(message, fontSize * scale);
    const line = row ? inside : room;
    // A line that breaks between words is not full to its end.
    const lines = words <= line ? 1 : Math.ceil(words / (line * 0.85));
    const said = 16 + lines * lineHeight * scale;
    return 8 + (row ? said + target : Math.max(said, acts ? target : 0)) <= height;
  };
  if (fits(fontScale)) return undefined;
  let scale = Math.floor(fontScale * 20) / 20;
  while (scale > 1 && !fits(scale)) scale = Math.round(scale * 20 - 1) / 20;
  return Math.max(1, scale);
}
