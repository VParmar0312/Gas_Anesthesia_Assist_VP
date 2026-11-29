/** B-27: hook that gives the v1 screens their legacy colour names resolved for the current appearance. */
import { useMemo } from "react";
import { legacyColorsFor, LegacyColors } from "../../constants/legacyPalette";
import { useTheme } from ".";

export type { LegacyColors };

/** Current-appearance legacy colours plus styles built from them, recomputed only when the palette changes. */
export function useLegacyStyles<T>(make: (c: LegacyColors) => T): { Colors: LegacyColors; styles: T } {
  const t = useTheme();
  const key = `${t.bg}|${t.text}|${t.muted}|${t.line}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key captures every palette change (scheme, contrast)
  const Colors = useMemo(() => legacyColorsFor(t), [key]);
  const styles = useMemo(() => make(Colors), [Colors, make]);
  return { Colors, styles };
}
