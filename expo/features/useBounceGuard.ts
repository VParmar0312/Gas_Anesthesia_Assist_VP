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
 */
export function useBounceGuard(): Pick<ViewProps, "onStartShouldSetResponderCapture"> {
  const path = usePathname();
  useLayoutEffect(() => spot.changed(), [path]);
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
          spot.down(e.nativeEvent.pageX, e.nativeEvent.pageY, e.nativeEvent.touches?.length);
          return false;
        },
      };
}
