/** B-27: hook that gives the v1 screens their legacy colour names resolved for the current appearance. */
import { useMemo } from "react";
import { legacyColorsFor, LegacyColors } from "../../constants/legacyPalette";
import { useGlove, useTheme } from ".";
import { metrics } from "../../constants/theme";

export type { LegacyColors };

/**
 * Current-appearance legacy colours plus styles built from them, recomputed only when the palette or glove mode
 * changes. `controls` names the screen's own tap targets (tabs, toggles, chips): they get at least the 48 pt target
 * (B-11) and 64 pt in glove mode (B-28).
 */
export function useLegacyStyles<T extends Record<string, object>>(
  make: (c: LegacyColors) => T,
  controls: readonly (keyof T)[] = [],
): { Colors: LegacyColors; styles: T } {
  const t = useTheme();
  const glove = useGlove();
  const key = `${t.bg}|${t.text}|${t.muted}|${t.line}|${t.accent}|${t.danger}|${t.warning}|${Object.values(t.tones).map((x) => x.ink).join()}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key captures every palette change (scheme, contrast)
  const Colors = useMemo(() => legacyColorsFor(t), [key]);
  const styles = useMemo(() => {
    const base = make(Colors);
    if (!controls.length) return base;
    const target = glove ? metrics.gloveTarget : metrics.target;
    const sized = { ...base };
    for (const name of controls) {
      const style = base[name] as { minHeight?: number; justifyContent?: string };
      sized[name] = {
        ...style,
        minHeight: Math.max(target, style.minHeight ?? 0),
        justifyContent: style.justifyContent ?? "center",
      } as T[keyof T];
    }
    return sized;
  }, [Colors, make, glove, controls]);
  return { Colors, styles };
}
