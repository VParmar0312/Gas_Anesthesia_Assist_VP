import React from "react";
import { Text } from "react-native";
import { useTheme } from "../ui";
import { useNumeralFace } from "../ui/NumeralFace";
import { textRoles } from "../../constants/theme";

/**
 * C2.7 (T-C2.7, craft program §3.1 item 2): "5/17", one piece for every count of a checklist. While lines are left the
 * count done is the numeral and "/17" its lighter unit; a finished count, and one that only repeats others (`quiet`), is one
 * muted numeral. It takes the screen's numeral face (NumeralFace). `silent`: its control's spoken name already says it.
 */
export function Fraction({ done, total, quiet = false, silent = false }: { done: number; total: number; quiet?: boolean; silent?: boolean }) {
  const t = useTheme();
  const face = useNumeralFace();
  const hidden = silent ? ({ accessible: false, "aria-hidden": true } as const) : null;
  if (quiet || done >= total)
    return <Text {...hidden} style={[textRoles.numeral, { color: t.muted }, face]}>{`${done}/${total}`}</Text>;
  return (
    <Text {...hidden} style={[textRoles.numeral, { color: t.text }, face]}>
      {done}
      <Text style={[textRoles.unit, { color: t.muted }]}>{`/${total}`}</Text>
    </Text>
  );
}
