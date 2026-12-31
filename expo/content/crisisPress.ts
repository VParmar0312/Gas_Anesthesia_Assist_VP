/**
 * T-C3.7a (S-899): a finger on a sheet's Crisis as the sheet goes. A sheet that closes by itself (a save that ends, Cancel) takes
 * its Crisis away under the finger, and React Native then ends the press without a word: a press is made by the view that was
 * touched, and that view is gone. So what the finger does is kept here, outside the sheet (features/CrisisHold.tsx).
 *
 * Kept import-free, like sheetHold.ts: in memory only, and nothing in it waits for a clock.
 */
export type Place = { x: number; y: number; width: number; height: number };

/** How far a finger may stray from a control and still press it: React Native's own (Pressability.js, DEFAULT_PRESS_RECT_OFFSETS). */
const STRAY = { top: 20, left: 20, right: 20, bottom: 30 };
/** Until the place is measured: as far from where it came down as one finger bouncing (utils/tapGuard.ts SAME_SPOT). */
const STRAY_UNMEASURED = 44;

export const inside = (p: Place, x: number, y: number, by = { top: 0, left: 0, right: 0, bottom: 0 }): boolean =>
  x >= p.x - by.left && x <= p.x + p.width + by.right && y >= p.y - by.top && y <= p.y + p.height + by.bottom;

/** The finger on one Crisis. `on` as it comes down there, until it is lifted, slides off, or the system takes the touch away. */
export function fingerOn() {
  let place: Place | null = null;
  let from: { x: number; y: number } | null = null;
  let on = false;
  let ran = false;
  return {
    placed: (at: Place) => void (place = at),
    place: () => place,
    down(x: number, y: number) {
      from = { x, y };
      on = true;
    },
    move(x: number, y: number) {
      if (from) on = place ? inside(place, x, y, STRAY) : Math.hypot(x - from.x, y - from.y) <= STRAY_UNMEASURED;
    },
    /** Lifted: what stands under it takes the press itself, and says so with `answered` once it has. */
    up() {
      from = null;
      on = false;
    },
    /** A scroll or the pull that closes a sheet took the touch, or it has been answered. */
    lost() {
      from = null;
      on = false;
    },
    on: () => on,
    /**
     * Crisis has done its press, whichever way it was heard, so the way out that follows is Crisis itself. No finger that comes
     * after takes this back, one that was refused neither: the second of a double tap is often down as the sheet goes.
     */
    answered: () => void (ran = true),
    pressed: () => ran,
  };
}

/**
 * Where a press on Crisis is taken for the sheet while iOS slides it, up or out: all of it is then a picture, or closed to touches
 * (features/CrisisCatch.ios.tsx). One at a time, and each opens Crisis once.
 */
export type Catch = {
  /** The same one, also where its place or its state is given anew: a finger that is on it stays on it. */
  id: string;
  /** In the window; null where iOS slides nothing (Reduce Motion), and nothing is laid over it. */
  place: Place | null;
  /** Where Crisis stood in the sheet's own points, for a finger that came down on the sheet after React had taken it away and
   * before iOS had. Null while the sheet is there. */
  gone: Place | null;
  open: () => void;
  /** The longest it is there. */
  ms: number;
  /** The sheet stands and takes its own touches: its time is over sooner. */
  over?: boolean;
  /** A finger is down on the place, or no longer: the sheet draws its Crisis as pressed. */
  held?: (on: boolean) => void;
};

/** The latest: longer than iOS takes to slide a sheet up (about 500 ms). It goes as the sheet says that it stands. */
export const RISE_CATCH_MS = 800;
/** iOS slides a sheet out in 310 ms (measured on both phones) and begins up to 150 ms after React has let it go. */
export const GONE_CATCH_MS = 500;

export function catcher() {
  let now: Catch | null = null;
  const listeners = new Set<() => void>();
  const set = (to: Catch | null) => {
    const was = now;
    now = to;
    if (was && was.id !== to?.id) was.held?.(false);
    listeners.forEach((f) => f());
  };
  return {
    now: () => now,
    subscribe: (f: () => void) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    show: (c: Catch) => set(c),
    /** Only its own: a sheet that goes never takes away what a newer one put there. */
    drop: (c: { id: string } | null) => {
      if (c && now?.id === c.id) set(null);
    },
    /** Pressed: Crisis opens, once, however many ways the same finger is heard. */
    take: (c: { id: string }) => {
      if (!now || now.id !== c.id) return;
      const { open } = now;
      set(null);
      open();
    },
  };
}
export const crisisCatch = catcher();
