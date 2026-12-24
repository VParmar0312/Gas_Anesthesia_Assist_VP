import { useContext } from "react";
import { useWindowDimensions } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

/**
 * S-247: the width a page has to draw in: the window less its side insets. They are 0 on an iPhone held upright; on an
 * iPhone Duo a strip down one side (the camera, the clock, Back and the tab bar) takes about 80 pt, and it comes and goes
 * as the phone opens and closes. The context, not the hook, because the hook throws where no provider stands above.
 */
export function usePageWidth(): number {
  const { width } = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext);
  return width - (insets?.left ?? 0) - (insets?.right ?? 0);
}
