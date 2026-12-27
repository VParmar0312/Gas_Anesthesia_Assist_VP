import { useLayoutEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import type { Palette } from "../../constants/theme";

/**
 * C2.5: how a page ends under its bars. Screen alone asks and tells the stack.
 *
 * Under a solid bar both edges are the system's own. A hard bottom keeps the page's text unreadable behind the tab bar, but on
 * iOS 26.2, with nothing under that bar, its glass then keeps the look from before light and dark changed, and the chosen tab's
 * label falls to 1.1:1 (iPhone SE and 17 Pro, Plan at its end, 27 Dec 2026).
 *
 * The clear bar is off (NATIVE_BAR_ITEMS, content/native.ts). On one the bottom is soft for the first 400 ms in each appearance,
 * then hard, also for a Screen that takes another's place on its route, whose edges iOS applies only where they differ. The top is
 * soft until the first drag after those 400 ms, then hard. Neither cures the old glass: it stays in the tab bar as above, and comes
 * back at the top in other ways, with Crisis under 3:1 (S-878). A soft top also shows the page's text behind the title.
 *
 * Nothing is set back at a change. A drag, and the 400 ms, count only for the look they were said in, which is made anew at each
 * change: React can play an older value again over a state set back while drawing.
 */
export function useBarEdge(t: Palette, clear: boolean) {
  const [look, setLook] = useState({ dark: t.dark });
  const [dragged, setDragged] = useState<object>();
  const [settled, setSettled] = useState<object>();
  if (look.dark !== t.dark) setLook({ dark: t.dark });
  useLayoutEffect(() => {
    if (Platform.OS !== "ios" || !clear) return;
    const id = setTimeout(() => setSettled(look), 400);
    return () => clearTimeout(id);
  }, [look, clear]);
  const top = !clear ? "automatic" : dragged === look ? "hard" : "soft";
  const bottom = !clear ? "automatic" : settled === look ? "hard" : "soft";
  return {
    edge: useMemo(() => ({ top, bottom, left: "automatic", right: "automatic" }) as const, [top, bottom]),
    /** For the page's onScrollBeginDrag. */
    dragged: () => {
      if (settled === look) setDragged(look);
    },
  };
}
