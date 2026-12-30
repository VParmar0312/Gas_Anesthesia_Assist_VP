import { type ComponentProps, type ComponentRef, type RefObject, useRef, useState } from "react";
import type { ScrollView } from "react-native";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { scrolled } from "./useFieldInView";

type Props = ComponentProps<typeof ScrollView>;

/**
 * S-887: whether more than `margin` of what a scroll view holds is under what can be seen of it, and the way there. The view's
 * own events tell, so it follows a finger, another text size and a page that grows. One drawn anew, after Crisis or the lock, tells
 * its size but no scroll: it stands at its top, so then the place is read and not remembered. `on`: the scroll view's other props.
 */
export function useMoreBelow(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, margin: number, on: Pick<Props, "onLayout" | "onContentSizeChange" | "onScroll"> | null) {
  const reduced = useReducedMotion();
  const at = useRef({ view: 0, page: 0, y: 0 });
  const [more, setMore] = useState(false);
  const tell = (seen: Partial<typeof at.current>) => {
    const { view, page, y } = Object.assign(at.current, seen);
    setMore(view > 0 && page - view - y > margin);
  };
  return {
    more,
    /** Down by part of a view, no further than the end: at the largest text no row goes by that was never whole in view. */
    down: () => {
      const { view, page, y } = at.current;
      scroll.current?.scrollTo({ y: Math.min(page - view, y + view * 0.6), animated: !reduced });
    },
    props: {
      onLayout: (e) => {
        tell({ view: e.nativeEvent.layout.height, y: scrolled(scroll.current).y });
        on?.onLayout?.(e);
      },
      onContentSizeChange: (width, height) => {
        tell({ page: height, y: scrolled(scroll.current).y });
        on?.onContentSizeChange?.(width, height);
      },
      onScroll: (e) => {
        tell({ y: e.nativeEvent.contentOffset.y });
        on?.onScroll?.(e);
      },
    } satisfies Props,
  };
}
