import { useEffect, useLayoutEffect, useState } from "react";
import { spot } from "../utils/tapGuard";

/** An owner whose save went well closes the sheet in this time; it does not come up again for that. */
const BACK_MS = 100;
/** Longer than iOS takes to slide a sheet away, some half a second. */
const SLIDE_MS = 1_000;
/** A finger that came down this lately may still drag the sheet, slowly, and the slide begins only as it is lifted. */
const DRAG_MS = 2_000;

/**
 * S-951: the drawn sheet of an iPhone under a finger. iOS asks `may` as the finger is lifted, and says half a second later that the
 * sheet is gone, but only if `may` still holds then (React Native 0.88, RCTModalHostViewComponentView.mm). So a sheet that came to
 * hold something in between (a save that began, a word a field sent as it lost the focus) was gone with nobody told, and its owner
 * held it open unseen.
 *
 * `may` therefore stays as it is for the length of a slide, after a finger that may still drag, or until the next finger comes down: that one begins another pull. A sheet
 * that slides away meanwhile is told of, and one that `holds` something by then comes up again (`away` for a moment, so that it is
 * a new one to iOS), with its question or the reason in it; after a save only once that is over, and never when its owner closed it.
 * No longer than that: a flick may be over before the next finger is heard of here, and iOS must hold by then what was typed.
 */
export function usePulledSheet({ on, holds, busy, close }: { on: boolean; holds: boolean; busy: boolean; close: () => void }) {
  const [lets, setLets] = useState(!holds);
  const [away, setAway] = useState(false);
  useLayoutEffect(() => {
    if (!on || !holds) return;
    const unwatch = spot.watch(() => setLets(false));
    const finger = spot.last();
    const drags = !!finger && performance.now() - finger.at < DRAG_MS;
    const timer = setTimeout(() => setLets(false), SLIDE_MS + (drags ? DRAG_MS : 0));
    return () => {
      unwatch();
      clearTimeout(timer);
      setLets(true);
    };
  }, [on, holds]);
  useEffect(() => {
    if (!away || busy) return;
    const timer = setTimeout(() => setAway(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [away, busy]);
  return {
    may: on && (lets || !holds),
    away,
    /** iOS says that a finger pulled: the sheet is gone, or was given back. */
    pulled: () => {
      spot.pulled();
      if (holds && lets) {
        setLets(false);
        setAway(true);
      }
      close();
    },
  };
}
