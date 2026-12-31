import { AppState } from "react-native";
import { feel } from "../../services/haptics";
import { createSlot } from "../../utils/slot";
import { spot } from "../../utils/tapGuard";

export type SwipeSide = "left" | "right";
/** What the panel behind the row shows: the side that is open, and whether letting go now would act. */
export type SwipeLook = { side: SwipeSide; armed: boolean } | null;
type Given = Partial<Record<SwipeSide, { onAction: () => void }>> & { on: boolean };

/** How long a row that was let go to the left stays out before it comes back: its line should be gone well before that. */
export const RETURN_MS = 400;

/**
 * C3.5 (T-C3.5): one drag of one row, for both engines: who may act, once, and what is felt and shown on the way. The engine
 * moves the row; whether its action runs is decided here and nowhere else. It runs when the finger is let go past the threshold
 * on the row it took, and never after the drag was stopped: by the swipe being turned off, the side's action going away, the row
 * being taken down or starting to leave, another finger coming down anywhere on the screen, or Gas no longer being in front (the system took the touch, or the lock cover came up).
 */
export function swipeTurn() {
  let given: Given = { on: false };
  let home: (() => void) | null = null;
  let front: { remove: () => void } | undefined;
  let unwatch: (() => void) | undefined;
  let felt: SwipeSide[] = [];
  const look = createSlot<SwipeLook>(null);
  const end = () => {
    home = null;
    front?.remove();
    front = undefined;
    unwatch?.();
    unwatch = undefined;
  };
  /** The drag is over with nothing done, and the row is put at its place at once. */
  const stop = () => {
    const back = home;
    end();
    back?.();
  };
  return {
    look,
    /** This row takes a drag now. */
    open: () => given.on,
    /** The row as it is drawn now. */
    take(next: Given) {
      given = next;
      const side = look.get()?.side;
      if (home && (!next.on || (side && !next[side]))) stop();
    },
    /**
     * A drag has begun. `toRest` puts the row at 0 with no motion. S-888 (61): refused, and the row put back, when another finger
     * lay on the screen as this one came down: the row's own gesture sees only the fingers on the row.
     */
    begin(toRest: () => void) {
      end();
      if (!given.on || spot.several()) return toRest();
      home = toRest;
      felt = [];
      // The row's own gesture sees only the fingers on the row.
      unwatch = spot.watch(stop);
      front = AppState.addEventListener("change", (state) => {
        if (state !== "active") stop();
      });
    },
    /** The drag still counts. */
    live: () => home !== null,
    /** The finger is on this side of the row's place, past the threshold or not. */
    show(side: SwipeSide | null, armed: boolean) {
      if (!home) return;
      const was = look.get();
      if (was?.side !== side || was?.armed !== armed) look.set(side && { side, armed });
      // One tick a side in one drag, however often the finger goes back and forth over the line.
      if (!side || !armed || felt.includes(side)) return;
      felt.push(side);
      feel("swipeArmed");
    },
    /** Let go past the threshold on this side: its action runs, once. False: the drag no longer counted. */
    act(side: SwipeSide): boolean {
      const action = given[side];
      if (!home || !given.on || !action) return false;
      end();
      action.onAction();
      return true;
    },
    /** The drag ended without an action: the panel says so while the row goes back. */
    cancel() {
      end();
      const was = look.get();
      if (was?.armed) look.set({ ...was, armed: false });
    },
    end,
    /** The row is at its place again. */
    rest: () => look.set(null),
  };
}
