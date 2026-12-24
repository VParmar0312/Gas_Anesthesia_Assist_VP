import React from "react";
import { Text } from "react-native";
import { Pressable } from "../../features/Pressable";
import { drawnUnit, useDoseRoom, useTheme } from "../ui";
import { textRoles } from "../../constants/theme";
import { openRoute, openTooLong, unbreakable } from "../../utils/highlight";

/**
 * A number that matters, set apart from prose (04 §5.13): value in tabular numerals, unit beside it, and the basis
 * ("per kg") when there is one. It displays what it is given; it never computes or rounds.
 *
 * U2.8c (S-080): only a chip that does something looks like a control. A tappable chip (onPress) draws the box (the
 * line-colour border, radius 8, no fill: rule 2 of 04 §2.5, a fill or a border, never both), the 48-pt target and the
 * press state. A static chip draws no box, no target and no press state, so it never looks like the outlined "Add to
 * case" button and does nothing when tapped (critic must-fix, Touch and motion 3, rule 6): a number is the value in the
 * large numeral role (22/28, 600, tabular) in the text colour, set apart by size alone, in place in its line. Numeral
 * roles are for numbers (04 §2.4): a static value that does not start with a digit (a setup's "Supine") is the body role
 * at 600 in the text colour, and its field label ("Position"), when given, comes first in the body role, muted, so the
 * value reads as a labelled fact and not as a heading (the body size, not the 13-pt secondary role, because 13/400 is
 * not in the first screen of every setup page at iPhone SE and the label must not add a text style to any page). Text roles (04 §2.4): a tappable chip's value is the numeral
 * role (17/25, 600, tabular) in the text colour; the unit, and the route after it when there is one ("mg/kg IV",
 * 04 §5.13), is the unit role (400, muted) at the body size; the basis is the secondary role, muted.
 */
export function NumberChip({
  label: field,
  value: amount,
  unit: givenUnit,
  route: givenRoute,
  basis,
  onPress,
  testID,
}: {
  /** U2.8c fix 5: the field a static value answers ("Position"), drawn before it in the body role, muted. */
  label?: string;
  value: string;
  unit?: string;
  /** U2.8c: the route as the dose line gives it ("IV"), drawn after the unit. */
  route?: string;
  basis?: string;
  onPress?: () => void;
  /** U2.8c: lets a check count the chips a page shows ("dose-chip" on drug pages). */
  testID?: string;
}) {
  const t = useTheme();
  const label = [field, amount, givenUnit, givenRoute, basis].filter(Boolean).join(" ");
  // s5-a: at the largest text sizes a chip too long for one line breaks before its unit and its route, and
  // after a slash of a unit too long for a line of its own, never inside "mcg", "kg" or "min".
  const room = useDoseRoom(textRoles.numeralLarge.fontSize);
  // S-720: a chip with a unit stands on a drug page, whose lines are 68 pt wider than the checklist row room measures.
  const { value, unit } = openTooLong(amount, givenUnit ?? "", { ...room, line: room.line + 68 });
  const route = openRoute(amount, givenUnit ?? "", givenRoute ?? "", room, unit !== (givenUnit ?? ""));
  const after = [unit, route].filter(Boolean).join("\u00A0");
  // A number range never breaks at its dash or its spaces (unbreakable); a worded value (a setup's "Modified dorsal
  // lithotomy") may still wrap between its words.
  const numeric = /^\d/.test(value);
  const shown = numeric ? unbreakable(value) : value;
  // U2.8c fix 5 (critic, Typography 3): the numeral roles only for a number; a worded static value is body text at 600.
  const valueRole = onPress ? textRoles.numeral : numeric ? textRoles.numeralLarge : { ...textRoles.body, fontWeight: "600" as const };
  // U2.8c: one line of text, its parts apart by a no-break space, so the chip reads as the words it was cut from
  // ("0.3 mcg/kg IV") when it sits inside a dose line, its parts share one baseline, and the number never breaks at
  // its dash (unbreakable) nor splits from its unit, route or basis while it fits a line (s5-a, above).
  // U2.8c native fix (round h5b native critic): a static chip IS this Text, never a View around it. Inside a dose line
  // (DoseLine, Highlighted) it is then a run of the line's own text and shares its baseline; iOS lays a View inside a
  // Text out as an attachment, which rode above the line and clipped the number's top ("10–20", "1000").
  const runs = (
    <>
      {field ? (
        <>
          <Text style={{ ...textRoles.body, color: t.muted }}>{field}</Text>
          {"\u00A0\u00A0"}
        </>
      ) : null}
      <Text style={{ ...valueRole, color: t.text }}>{shown}</Text>
      {after ? (
        <>
          {"\u00A0"}
          <Text style={{ ...textRoles.body, color: t.muted }}>{drawnUnit(after, value, { ...room, column: room.line + 68 })}</Text>
        </>
      ) : null}
      {basis ? (
        <>
          {"\u00A0"}
          <Text style={{ ...textRoles.secondary, color: t.muted }}>{basis}</Text>
        </>
      ) : null}
    </>
  );
  if (!onPress)
    return (
      <Text testID={testID} accessibilityLabel={label} style={{ ...textRoles.body, color: t.muted }}>
        {runs}
      </Text>
    );
  const text = <Text style={{ ...textRoles.body, color: t.muted }}>{runs}</Text>;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        // The 48-pt target (B-11).
        minHeight: 48,
        minWidth: 48,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: t.line,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {text}
    </Pressable>
  );
}
