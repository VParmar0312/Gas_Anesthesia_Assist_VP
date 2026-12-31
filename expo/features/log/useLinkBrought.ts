import { useEffect, useEffectEvent } from "react";
import { useLocalSearchParams } from "expo-router";

/**
 * S-902: a link to the Log tab brings something to do: Repeat last, a template, a case to correct (useQuickLogArrival.ts), Wrap up
 * (useWrapOpen.ts). What reads those is drawn under Cases alone, and while the tab stood on Progress nothing did: the button on Today
 * looked dead, and what it asked for opened by itself at the next look at Cases. `arrived` runs once for each arrival, from an
 * effect: a state set back while drawing is lost when the same choice was made before (S-878).
 */
export function useLinkBrought(arrived: () => void) {
  const { repeat, template, edit, wrap } = useLocalSearchParams<{ repeat?: string; template?: string; edit?: string; wrap?: string }>();
  const brought = !!(repeat || template || edit || wrap);
  const tell = useEffectEvent(arrived);
  useEffect(() => {
    if (brought) tell();
  }, [brought]);
}
