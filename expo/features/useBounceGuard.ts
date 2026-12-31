import { useEffect, useLayoutEffect } from "react";
import { Platform, type ViewProps } from "react-native";
import { usePathname } from "expo-router";
import { spot } from "../utils/tapGuard";

/** The DOM members the web's listeners need. */
type TapEvent = {
  clientX: number;
  clientY: number;
  detail: number;
  /** False for a finger that comes down while another is there. */
  isPrimary?: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
};
type Page = {
  addEventListener: (type: string, listener: (e: TapEvent) => void, capture: true) => void;
  removeEventListener: (type: string, listener: (e: TapEvent) => void, capture: true) => void;
};

/**
 * S-409 to S-416: the root view's half of utils/tapGuard.ts `spot`. It sees each touch before the control under it and
 * shows it to `spot`; features/Pressable.tsx then ignores a refused one. It never takes the touch, so a refused one
 * still scrolls. Opening or leaving a page counts as a change for every control that does it. On the web a press is the
 * browser's click, so the click is stopped; one made by the keyboard or a screen reader (detail 0) never is.
 * S-951: a page that goes under a pull is no such change: its sheet has said so before the path is another (`pulled`,
 * features/useSheetGesture.ts).
 */
export function useBounceGuard(): Pick<ViewProps, "onStartShouldSetResponderCapture"> {
  const path = usePathname();
  useLayoutEffect(() => spot.turned(), [path]);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const page = (globalThis as unknown as { document: Page }).document;
    const down = (e: TapEvent) => void spot.down(e.clientX, e.clientY, e.isPrimary === false ? 2 : 1);
    const click = (e: TapEvent) => {
      if (!spot.refused() || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    };
    page.addEventListener("pointerdown", down, true);
    page.addEventListener("click", click, true);
    return () => {
      page.removeEventListener("pointerdown", down, true);
      page.removeEventListener("click", click, true);
    };
  }, []);
  return Platform.OS === "web"
    ? {}
    : {
        onStartShouldSetResponderCapture: (e) => {
          // S-951: iOS counts pageX and pageY from the top of the sheet that is touched, so the second tap of a double one was
          // some 60 pt from the first once a page sheet had come under it. The place on the screen is the same for both.
          const at = e.nativeEvent as typeof e.nativeEvent & { screenX?: number; screenY?: number };
          const ios = Platform.OS === "ios";
          spot.down((ios && at.screenX) || at.pageX, (ios && at.screenY) || at.pageY, at.touches?.length);
          return false;
        },
      };
}
