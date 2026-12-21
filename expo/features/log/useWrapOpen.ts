import { useEffect, useState } from "react";
import { useLocalSearchParams, useNavigation } from "expo-router";

/**
 * The wrap-up's open state for the Log tab's wrap param (features/log/WrapUp.tsx reads it as
 * `openFor.wrap === wrap ? openFor.open : !!wrap`). U3.6: /log?wrap=1 opens the sheet (screenshot run, no tap); S-185:
 * a new wrap value reopens it (LogTodayButton).
 * S-183: the state follows the param during render (as components/ui/usePagedCount.ts does, not in an effect): a new
 * value opens the sheet, and a value taken away keeps the sheet as it is. The effect then takes the param away once it
 * has arrived, so the next /log?wrap=1 on a mounted Log tab is a new value and opens the sheet again. It uses this
 * screen's own navigation: on the web export, router.setParams left this screen's wrap at "1" (checked in Chromium,
 * 21 Dec 2026). Should the param stay, the sheet still closes (the state then holds that value, closed).
 */
export function useWrapOpen() {
  const navigation = useNavigation();
  const { wrap } = useLocalSearchParams<{ wrap?: string }>();
  const [openFor, setOpenFor] = useState(() => ({ open: !!wrap, wrap })); // open or closed for this wrap value; a new one opens
  if (openFor.wrap !== wrap) setOpenFor({ open: !!wrap || openFor.open, wrap });
  useEffect(() => {
    if (wrap) navigation.setParams({ wrap: undefined } as never);
  }, [wrap, navigation]);
  return { wrap, openFor, setOpenFor };
}
