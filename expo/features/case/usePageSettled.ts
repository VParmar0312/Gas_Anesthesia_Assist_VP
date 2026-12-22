import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

/** If iOS reports no end of the transition, the page counts as settled after this long. */
const FALLBACK_MS = 1500;

/**
 * S-327: whether the page has finished arriving. iOS drops a sheet that is asked for while another one is closing: after
 * "Log it" the case page replaces the native Start a case sheet, its log sheet was asked for in the same moment, never
 * appeared, and left the page waiting for it with no working button. So a sheet that opens with its page (`wait`)
 * opens once this is true. Only iOS waits; elsewhere the page is settled from the start.
 */
export function usePageSettled(wait: boolean): boolean {
  const navigation = useNavigation();
  const [settled, setSettled] = useState(() => !wait || Platform.OS !== "ios");
  useEffect(() => {
    if (settled) return;
    const done = () => setSettled(true);
    // The native stack's own event; expo-router's navigation type does not name it.
    const onEnd = (e: { data?: { closing?: boolean } }) => {
      if (!e.data?.closing) done();
    };
    const off = navigation.addListener("transitionEnd" as never, onEnd as never);
    const timer = setTimeout(done, FALLBACK_MS);
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [navigation, settled]);
  return settled;
}
