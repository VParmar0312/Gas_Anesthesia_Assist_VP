import { useWindowDimensions } from "react-native";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { useGlove } from "../components/ui/theme";
import { usePageWidth } from "../components/ui/usePageWidth";
import { metrics } from "../constants/theme";
import { OR_GLOVE_LOSS, OR_MESSAGE_HEIGHT, OR_MESSAGE_HEIGHT_BELOW, toastFit } from "../utils/toastFit";

/** C2.4 (D-74): the cap for a message in the footer of the case on the OR tab (`or`). Elsewhere the Toast fits itself. */
export function useToastFit(message: string, back: string | undefined, cross: boolean, or: boolean): number | undefined {
  const { fontScale } = useWindowDimensions();
  const width = usePageWidth();
  const glove = useGlove();
  const height = (fontScale >= ACCESSIBILITY_SCALE ? OR_MESSAGE_HEIGHT : OR_MESSAGE_HEIGHT_BELOW) - (glove ? OR_GLOVE_LOSS : 0);
  return or ? toastFit({ message, back, cross, width, fontScale, height, target: glove ? metrics.gloveTarget : metrics.target }) : undefined;
}
