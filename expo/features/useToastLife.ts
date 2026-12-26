import { useEffect, useEffectEvent } from "react";
import { useWindowDimensions } from "react-native";
import { useScreenReader } from "../components/ui/useScreenReader";
import { toastLifeMs } from "../utils/toastLife";

/**
 * C2.4: whether every message stays until it is closed: VoiceOver is running, or the text is at an accessibility size.
 * `or`: over the case on the OR tab the text size alone keeps none, since what stays there covers the checklist (D-74).
 */
export function useToastStays(or = false): boolean {
  const { fontScale } = useWindowDimensions();
  const screenReader = useScreenReader();
  return toastLifeMs({ screenReader, fontScale: or ? 1 : fontScale }) === null;
}

/**
 * C2.4: the life of the one message a screen shows. `message`: a new object or string each time something new is said, null
 * for none. `leave` runs when its time is over (utils/toastLife.ts). True when it stays until it is closed, so that its
 * owner gives the Toast its cross.
 */
export function useToastLife(message: unknown, { undo = false, stays = false, or = false }: { undo?: boolean; stays?: boolean; or?: boolean }, leave: () => void): boolean {
  const kept = useToastStays(or) || stays;
  const ms = toastLifeMs({ undo, stays: kept });
  const over = useEffectEvent(leave);
  useEffect(() => {
    if (!message || ms === null) return;
    const id = setTimeout(over, ms);
    return () => clearTimeout(id);
  }, [message, ms]);
  return kept;
}
