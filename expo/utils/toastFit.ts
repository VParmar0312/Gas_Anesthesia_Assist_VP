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
/** What glove mode takes from both: the Crisis row ends 13 lower and the case's button starts 16 higher. */
export const OR_GLOVE_LOSS = 29;
/** Anywhere else a message that stays takes no more than this part of the window, so its cross and the page stay in reach. */
export const MESSAGE_SHARE = 0.4;

/**
 * C2.4 (D-74): the largest text scale at which a message (components/ui/Toast.tsx), its Undo or Redo and its cross are no
 * higher than `height`; undefined when it is so at the phone's own size. Never under 1. `width`: the page's.
 */
export function toastFit({ message, back, cross, width, fontScale, height = OR_MESSAGE_HEIGHT, target = metrics.target }: { message: string; back?: string; cross: boolean; width: number; fontScale: number; height?: number; target?: number }): number | undefined {
  if (!message) return undefined;
  const { fontSize, lineHeight } = textRoles.body;
  // The page's sides (20 each), then the message's own (16 and 4).
  const inside = width - 40 - 20;
  const fits = (scale: number) => {
    const button = back ? Math.max(metrics.target, textWidthEstimate(back, fontSize * scale) + 24) : 0;
    const room = inside - 4 - button - (cross ? metrics.target : 0);
    // Under half (60% without a cross) the actions go under the words, in a row of their own.
    if (room < inside * (cross ? 0.5 : 0.6)) return false;
    const words = textWidthEstimate(message, fontSize * scale);
    // A line that breaks between words is not full to its end.
    const lines = words <= room ? 1 : Math.ceil(words / (room * 0.85));
    return 8 + Math.max(16 + lines * lineHeight * scale, back || cross ? target : 0) <= height;
  };
  if (fits(fontScale)) return undefined;
  let scale = Math.floor(fontScale * 20) / 20;
  while (scale > 1 && !fits(scale)) scale = Math.round(scale * 20 - 1) / 20;
  return Math.max(1, scale);
}
