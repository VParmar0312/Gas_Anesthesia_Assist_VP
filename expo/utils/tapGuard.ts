/**
 * S-313, S-315, S-319: a double tap (a bounce, a gloved finger) whose first tap changed what is under the finger. The second
 * tap would act on something nobody chose, so for this long, in ms, it does nothing.
 */
export const BOUNCE_MS = 500;

/** For one control: false for a tap less than BOUNCE_MS after the last one that counted. */
export function tapGuard(clock: () => number = () => Date.now()) {
  let last = -Infinity;
  return (): boolean => {
    const at = clock();
    if (at >= last && at - last < BOUNCE_MS) return false;
    last = at;
    return true;
  };
}

/**
 * For a list whose lines leave when tapped. Ask before acting on a tap: false when another line left less than
 * BOUNCE_MS ago, so this one has just moved under the finger. `leaves`: this tap takes its own line away.
 */
export function lineGuard(clock: () => number = () => Date.now()) {
  let last: { line: string; at: number } | null = null;
  return (line: string, leaves: boolean): boolean => {
    const at = clock();
    if (last && last.line !== line && at >= last.at && at - last.at < BOUNCE_MS) return false;
    last = leaves ? { line, at } : null;
    return true;
  };
}

/** How far apart, in points, two taps can be and still be one finger bouncing: the smallest target's own side. */
export const SAME_SPOT = 44;

/**
 * S-409 to S-416: for a tap that removes, moves or replaces the control under the finger, wherever the second tap then
 * lands (another button, the next line, the page that just opened). `changed` says the last tap did that; `down`, asked
 * at every touch (features/useBounceGuard.ts), is true when a touch must do nothing: within BOUNCE_MS of the change, and
 * where the last tap was. A tap anywhere else counts at once and ends the wait. A refused touch does not extend it.
 * The clock is not the time of day: that one can stand still or be set, and the wait would not end.
 */
export function spotGuard(clock: () => number = () => performance.now()) {
  type Tap = { x: number; y: number; at: number };
  let tap: Tap | null = null;
  let since = -Infinity;
  let refused = false;
  return {
    down(x: number, y: number): boolean {
      const at = clock();
      refused =
        !!tap && since >= tap.at && at >= since && at - since < BOUNCE_MS && Math.hypot(x - tap.x, y - tap.y) <= SAME_SPOT;
      if (!refused) tap = { x, y, at };
      return refused;
    },
    /** The touch now on the screen is one to refuse (features/Pressable.tsx). */
    refused: () => refused,
    /** The last tap that counted. */
    last: () => tap,
    /** `by`: the tap that made the change, when it may no longer be the last one. A change a while after it is not its. */
    changed(by: Tap | null = tap) {
      const at = clock();
      if (tap && by === tap && at >= tap.at && at - tap.at < 1_000) since = at;
    },
  };
}
export const spot = spotGuard();
