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

/**
 * C2.5: for the system's own bar buttons, which hand over a press and not a touch, so `spot` (below) cannot place it. False
 * less than BOUNCE_MS after a press that left the page: the second tap of a double one, on the page or on the one that just
 * opened. A press that stays on the page (Note, the star) refuses nothing. The clock is spotGuard's, for its reason.
 *
 * Crisis is refused after itself alone: Back and then Crisis at once is a person in a hurry (S-873), not one finger bouncing.
 */
export function barGuard(clock: () => number = () => performance.now()) {
  let last = { key: "", at: -Infinity };
  return (key: string, leaves: boolean): boolean => {
    const at = clock();
    const soon = at >= last.at && at - last.at < BOUNCE_MS;
    if (soon && (key !== "crisis" || last.key === key)) return false;
    if (leaves) last = { key, at };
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
  let going = false;
  let refused = false;
  let fingers = 1;
  const watchers = new Set<() => void>();
  return {
    /** `on`: how many fingers are on the screen with this one. */
    down(x: number, y: number, on = 1): boolean {
      fingers = on;
      for (const heard of [...watchers]) heard();
      const at = clock();
      refused =
        !!tap && since >= tap.at && at >= since && at - since < BOUNCE_MS && Math.hypot(x - tap.x, y - tap.y) <= SAME_SPOT;
      if (!refused) tap = { x, y, at };
      return refused;
    },
    /** The touch now on the screen is one to refuse (features/Pressable.tsx). */
    refused: () => refused,
    /** S-888 (61): another finger was on the screen as the last one came down. */
    several: () => fingers > 1,
    /** C3.5: `heard` runs at every finger that comes down on the screen from now on, until the answer is called. */
    watch(heard: () => void): () => void {
      watchers.add(heard);
      return () => void watchers.delete(heard);
    },
    /** The last tap that counted. */
    last: () => tap,
    /**
     * C3.5: the last tap became a drag, and its finger was let go here, now. The second tap of a bounce lands where the finger
     * was lifted, not where it came down, and a slow drag is more than a second old by then.
     */
    lifted(x: number, y: number) {
      tap = { x, y, at: clock() };
    },
    /**
     * S-951: the last touch was no tap: iOS pulled a sheet away with it, or gave the sheet back. What changes then is not what a
     * second tap would land on, and Crisis on the page may stand where the pull began. So there is no last tap until the next one.
     * `page`: the sheet is a page, whose path changes when the slide is over (`turned`). iOS says so as the drag begins, and a finger may
     * hold the sheet for any time, so nothing here counts it: the pull ends with the path, or with `stays`.
     */
    pulled(page = false) {
      tap = null;
      if (page) going = true;
    },
    /** S-951: the page that was being pulled away stays: iOS slides it up again. */
    stays() {
      going = false;
    },
    /** The path is another. After a pull that is no tap's doing, not even that of one made while the sheet still slid. */
    turned() {
      const pull = going;
      going = false;
      if (!pull) this.changed();
    },
    /** `by`: the tap that made the change, when it may no longer be the last one. A change a while after it is not its. */
    changed(by: Tap | null = tap) {
      const at = clock();
      if (tap && by === tap && at >= tap.at && at - tap.at < 1_000) since = at;
    },
  };
}
export const spot = spotGuard();
