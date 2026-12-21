/**
 * U4.2 fix (S-086): the colours of the chrome drawn outside the OR stack (the status bar, the JavaScript tab bar, the
 * native tab bar and its accessory). The OR stack draws OR-dim inside its own provider (app/(tabs)/or/_layout.tsx);
 * while one of its screens is in front, this chrome takes the same palette, so the whole tab has one scheme. Anywhere
 * else, and whenever OR-dim is off, it is the app's own palette (the same object).
 */
import { usePathname } from "expo-router";
import { orPalette, type Palette } from "../../constants/theme";
import { orTabShown } from "../../content/shell";
import { usePreference } from "../../services/data";
import { useTheme } from "../ui/theme";

export function useOrChrome(): { chrome: Palette; room: boolean } {
  const t = useTheme();
  const dim = orPalette(t, usePreference("orDim"), usePreference("contrast"));
  const pathname = usePathname();
  const room = dim !== t && orTabShown(pathname);
  return { chrome: room ? dim : t, room };
}
