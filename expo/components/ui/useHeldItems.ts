import { useLayoutEffect, useMemo, useReducer, useRef } from "react";
import type { BarAction, BarItemSpec } from "../../content/barItems";
import { barGuard } from "../../utils/tapGuard";

/**
 * C2.5 (S-117): what a page's value was while the page was last in front. A page under another one is drawn again with that
 * one's path. `inFront` is asked in a layout effect: while drawing, isFocused() can still give the last page's answer
 * (expo-router says so in the log), and Today's bar then took the gear and Crisis of the page pushed over it.
 *
 * `less`: what may still go from the value of a page that is not in front. What has gone is not held any more.
 *
 * `first`: the value of a page that has not been in front yet. What a layout effect asks React to draw is drawn before the
 * page's first frame, so a page opened in front is never seen with it. A store (utils/slot.ts) would be a frame late there:
 * React listens to one only after the first frame of a page opened by a link or in a transition.
 */
export function useHeld<T>(now: T, inFront: () => boolean, less: (held: T) => T = (held) => held, first: T = now): T {
  const [kept, keep] = useReducer((_: T, next: T) => next, first);
  useLayoutEffect(() => {
    const next = inFront() ? now : less(kept);
    if (next !== kept) keep(next);
  });
  return less(kept);
}

/** Every bar shares one: the page a press opened has a bar of its own under the same finger. */
const mayPress = barGuard();
/** What stays on the page. Every other item opens a page or leaves one. */
const STAYS = ["note", "star"];
const read = (facts: string) => JSON.parse(facts) as BarItemSpec[];

/**
 * C2.5: the items a page hands the system's bar. The same array for as long as the items are the same: expo-router sends its
 * options again for each new one, and the header then makes its buttons anew, under a finger that is on one of them.
 *
 * A page that is not in front takes no new item (useHeld). One can leave at once, though: Note and the star of a locked
 * phone never wait for their page to come to the front. They come back when it does, not when the phone is unlocked.
 *
 * A page that has never been in front has no item. The native tabs draw all five roots as they mount, each with the path of
 * the page in front, and Today's own bar would have that page's Crisis (D-74).
 *
 * `press` holds what each item does now, by its key; a new function in it is no new item.
 */
export function useHeldItems(
  items: readonly BarItemSpec[],
  press: Readonly<Record<string, (() => void) | undefined>>,
  inFront: () => boolean,
): readonly BarAction[] {
  const now = JSON.stringify(items);
  const drawn = useHeld(
    now,
    inFront,
    (held) => (now === held ? held : JSON.stringify(read(held).filter((x) => items.some((y) => y.key === x.key)))),
    "[]",
  );
  const run = useRef(press);
  useLayoutEffect(() => {
    run.current = press;
  });
  return useMemo(
    () =>
      read(drawn).map((item) => ({
        ...item,
        onPress: () => {
          if (mayPress(item.key, !STAYS.includes(item.key))) run.current[item.key]?.();
        },
      })),
    [drawn],
  );
}
