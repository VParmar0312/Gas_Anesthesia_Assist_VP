import { useWindowDimensions } from "react-native";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { usePageWidth } from "../components/ui/usePageWidth";
import { OR_MESSAGE_HEIGHT, OR_MESSAGE_HEIGHT_BELOW, toastFit } from "../utils/toastFit";

/** C2.4 (D-74): the cap for a message in the footer of the case on the OR tab (`or`). */
export function useToastFit(message: string, back: string | undefined, cross: boolean, or: boolean): number | undefined {
  const { fontScale } = useWindowDimensions();
  const width = usePageWidth();
  const height = fontScale >= ACCESSIBILITY_SCALE ? OR_MESSAGE_HEIGHT : OR_MESSAGE_HEIGHT_BELOW;
  return or ? toastFit({ message, back, cross, width, fontScale, height }) : undefined;
}
