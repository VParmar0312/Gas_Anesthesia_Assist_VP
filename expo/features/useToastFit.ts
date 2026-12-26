import { useWindowDimensions } from "react-native";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { useGlove } from "../components/ui/theme";
import { usePageWidth } from "../components/ui/usePageWidth";
import { metrics } from "../constants/theme";
import { OR_GLOVE_LOSS, OR_MEASURED_WINDOW, OR_MESSAGE_HEIGHT, OR_MESSAGE_HEIGHT_BELOW, SHORT_WINDOW, toastFit } from "../utils/toastFit";

/** A message is one short line: at the accessibility sizes, where a sentence covers the screen, and in a short window. */
export const shortMessage = ({ fontScale, height }: { fontScale: number; height: number }) => fontScale >= ACCESSIBILITY_SCALE || height < SHORT_WINDOW;

/** C2.4 (D-74): the cap for a message in the footer of the case on the OR tab (`or`). Elsewhere the Toast fits itself. */
export function useToastFit(message: string, back: string | undefined, cross: boolean, or: boolean): number | undefined {
  const { fontScale, height: windowHeight } = useWindowDimensions();
  const width = usePageWidth();
  const glove = useGlove();
  const height = (fontScale >= ACCESSIBILITY_SCALE ? OR_MESSAGE_HEIGHT : OR_MESSAGE_HEIGHT_BELOW) - (glove ? OR_GLOVE_LOSS : 0) - Math.max(0, OR_MEASURED_WINDOW - windowHeight);
  return or ? toastFit({ message, back, cross, width, fontScale, height, target: glove ? metrics.gloveTarget : metrics.target }) : undefined;
}
