import { useLayoutEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import type { Palette } from "../../constants/theme";

/**
 * C2.5: how a page ends under the system's own bars. Screen alone asks and tells the stack.
 *
 * Hard keeps the page's text unreadable behind the title and the tab bar. But iOS 26 draws a bar's glass behind a hard edge in
 * the appearance from before light and dark changed, until a touch: a pale Crisis over a dark page, on an open page and on one
 * opened after (iPhone SE and 17 Pro, 26.2, 26 Dec 2026). So in each appearance the top is soft until the first drag; a timer
 * brings the old glass back there. At the bottom one does not: soft for 400 ms, also for a Screen that takes another's place on
 * its route, whose edges iOS applies only where they differ. On 27.2 a soft top also has no pale band at rest. Under a solid
 * bar the top is the system's own; the tab bar is glass there too.
 */
export function useBarEdge(t: Palette, clear: boolean) {
  const [dark, setDark] = useState(t.dark);
  const [top, setTop] = useState<"soft" | "hard">("soft");
  const [bottom, setBottom] = useState<"soft" | "hard">("soft");
  if (dark !== t.dark) {
    setDark(t.dark);
    setTop("soft");
    setBottom("soft");
  }
  useLayoutEffect(() => {
    if (Platform.OS !== "ios") return;
    const id = setTimeout(() => setBottom("hard"), 400);
    return () => clearTimeout(id);
  }, [t.dark]);
  return {
    edge: useMemo(() => ({ top: clear ? top : "automatic", bottom, left: "automatic", right: "automatic" }) as const, [clear, top, bottom]),
    /** For the page's onScrollBeginDrag. */
    dragged: () => setTop("hard"),
  };
}
