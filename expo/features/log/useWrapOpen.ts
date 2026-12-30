import { useEffect, useEffectEvent } from "react";
import { useIsFocused, useLocalSearchParams, useNavigation } from "expo-router";

/**
 * The Log tab's `wrap` parameter opens the wrap-up (features/log/WrapUp.tsx). U3.6: /log?wrap=1 opens the sheet (screenshot
 * run, no tap); S-185: a new wrap value opens it again (LogTodayButton). S-183: the parameter is taken away once it has opened
 * the sheet, so the next /log?wrap=1 on a mounted Log tab is a new value. It uses this screen's own navigation: on the web
 * export, router.setParams left this screen's wrap at "1" (checked in Chromium, 21 Dec 2026).
 * T-C3.6c: opened from an effect, as a link has no tap; the row that opens it is in one place alone, so it opens once. Only while
 * the Log tab is in front: a link that comes while the sheet is up takes the sheet away first, then opens it again.
 */
export function useWrapOpen(open: () => void) {
  const navigation = useNavigation();
  const { wrap } = useLocalSearchParams<{ wrap?: string }>();
  const focused = useIsFocused();
  const arrived = useEffectEvent(open);
  useEffect(() => {
    if (!wrap || !focused) return;
    arrived();
    navigation.setParams({ wrap: undefined } as never);
  }, [wrap, focused, navigation]);
}
