import React from "react";
import { Text } from "react-native";
import { textRoles } from "../constants/theme";
import { useRoleProps, useRoleStyle, useTheme } from "../components/ui";
import { doseLineParts, unbreakable } from "../utils/highlight";

/**
 * U1.6b (rule 3): one dose string on a drug page, as one flowing Text. Only the first dose range is the hero (U1.6c: a
 * range followed by a dose unit and not after a comparison sign, see doseLineParts; a weight band such as "≥ 50 kg" or
 * an inhaled agent's MAC percentage is never the hero): the numeralLarge role (22/28, tabular, no Dynamic Type cap) in
 * the bold weight, the size and weight the propofol amount line had before. Every other range on the same string
 * (maintenance, sedation, "max 4 mg", a threshold) takes the numeral role (17/25, 600, tabular), so each population row
 * has at most one hero number. Units, routes, words and the separators between doses stay
 * running text in the regular weight. A number range never breaks across lines (unbreakable). Style only: the text is
 * the dose string unchanged (D-12), never split at its semicolons.
 *
 * Not numeralHero (34/41, capped at x1.3, 04 §2.4): its cap would leave the dose, the most important text on the page,
 * smaller than a later numeral from AX3 and smaller than its own unit text from AX4 (44.2 px against 57.1 and 60.7 px
 * at AX5), and 34 px would be a ninth rendered font size. With no cap the hero is 22 x scale, at every text size at least the
 * numeral (17 x scale) and the running text (16 x scale) beside it.
 */
export function DoseLine({ text }: { text: string }) {
  const t = useTheme();
  const hero = useRoleStyle("numeralLarge");
  const heroProps = useRoleProps("numeralLarge");
  const numeral = useRoleStyle("numeral");
  const numeralProps = useRoleProps("numeral");
  return (
    <Text style={{ ...textRoles.body, color: t.text }}>
      {doseLineParts(text).map((p, i) =>
        p.kind === "hero" ? (
          <Text key={i} {...heroProps} style={{ ...hero, fontWeight: "700", color: t.text }}>
            {unbreakable(p.text)}
          </Text>
        ) : p.kind === "numeral" ? (
          <Text key={i} {...numeralProps} style={{ ...numeral, color: t.text }}>
            {unbreakable(p.text)}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}
