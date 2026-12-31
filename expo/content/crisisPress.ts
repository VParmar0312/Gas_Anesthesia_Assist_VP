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
 * How long after React has let a sheet go a finger on its Crisis is listened for (features/deadTouch.ios.ts). iOS begins to slide the sheet
 * out up to 150 ms after that, and then gives Gas no touch at all until the slide has ended.
 */
export const GONE_MS = 500;
