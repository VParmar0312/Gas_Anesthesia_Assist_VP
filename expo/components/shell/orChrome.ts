/**
 * U4.2 fix (S-086): the colours of the chrome drawn outside the OR stack (the status bar, the JavaScript tab bar, the
 * native tab bar and its accessory). The OR stack draws OR-dim inside its own provider (app/(tabs)/or/_layout.tsx);
 * while one of its screens is in front, this chrome takes the same palette, so the whole tab has one scheme. Anywhere
 * else, and whenever OR-dim is off, it is the app's own palette (the same object).
 * K1: Start a case opened from the OR tab is a sheet over it with a path of its own, and the clock above it is still drawn over
 * the dimmed page: the chrome stays as it was until the sheet is gone.
 */
import { usePathname, useRootNavigationState } from "expo-router";
import { orPalette, type Palette } from "../../constants/theme";
import { orTabShown } from "../../content/shell";
import { usePreference } from "../../services/data";
import { useTheme } from "../ui/theme";
import { openedFromOr, type NavStateLike } from "./orOrigin";

export function useOrChrome(): { chrome: Palette; room: boolean } {
  const t = useTheme();
  const dim = orPalette(t, usePreference("orDim"), usePreference("contrast"));
  const pathname = usePathname();
  const sheet = openedFromOr(useRootNavigationState() as NavStateLike, "capture") && pathname === "/capture";
  const room = dim !== t && (orTabShown(pathname) || sheet);
  return { chrome: room ? dim : t, room };
}
