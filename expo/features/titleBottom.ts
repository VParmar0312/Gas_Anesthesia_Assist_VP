/**
 * C2.5 (S-122): how far down its page a screen's in-page title ends, so the bar takes the title only when the last line
 * has gone. The title reports it (useTitleLayout: the kit's Screen and V1Title); the scroll view's hook reads it
 * (useTitleBottom and useTitleMoved: useTitleOnScroll, features/V1Frame.tsx). The two meet by the screen's route, so a
 * v1 screen hands nothing from one to the other. A file of its own: a test that names V1Frame's parts still draws the
 * kit's Screen.
 */
import { useCallback, useLayoutEffect } from "react";
import type { LayoutChangeEvent } from "react-native";
import { useRoute } from "expo-router";

type Place = {
  /** Points from the top of the scrolled page to the foot of the title's last line; unset until the first layout. */
  bottom?: number;
  /** C2.5: how much of the scrolled page a clear bar stands over (utils/barOffset.ts); unset under a solid one. */
  over?: number;
  /** The bar's hook, told when the title was laid out again. */
  moved?: () => void;
};
/** One per mounted screen that scrolls, by its route's key. */
const places = new Map<string, Place>();

/**
 * onLayout for the in-page title. The title is a child of the scroll view's own content, so `y` is a scroll offset. `over`:
 * how much of the page a clear bar stands over, for the next scroll event to be read by.
 */
export function useTitleLayout(over = 0): (e: LayoutChangeEvent) => void {
  const { key } = useRoute();
  useLayoutEffect(() => {
    const place = places.get(key);
    if (place) place.over = over;
  }, [key, over]);
  return useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      const place = places.get(key);
      if (!place) return;
      place.bottom = layout.y + layout.height;
      place.moved?.();
    },
    [key],
  );
}

/**
 * Reads where this screen's title ends now: undefined before its first layout. A layout effect makes the place, so it is
 * there before the first layout is reported, and a page put in this one's place in the same tab starts without one.
 */
export function useTitleBottom(): () => number | undefined {
  const { key } = useRoute();
  useLayoutEffect(() => {
    places.set(key, {});
    return () => void places.delete(key);
  }, [key]);
  return useCallback(() => places.get(key)?.bottom, [key]);
}

/** Reads how much of this screen's page the bar stands over now: 0 under a solid bar. After useTitleBottom. */
export function useTitleOver(): () => number {
  const { key } = useRoute();
  return useCallback(() => places.get(key)?.over ?? 0, [key]);
}

/**
 * Runs `moved` each time the title is laid out: a change of the phone's text size, or of the page's width, moves its last
 * line with no scroll. After useTitleBottom, whose place it is told through.
 */
export function useTitleMoved(moved: () => void): void {
  const { key } = useRoute();
  useLayoutEffect(() => {
    const place = places.get(key);
    if (place) place.moved = moved;
  }, [key, moved]);
}
