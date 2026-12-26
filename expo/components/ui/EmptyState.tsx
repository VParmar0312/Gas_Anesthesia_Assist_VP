import React from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { textRoles } from "../../constants/theme";
import { lastWordsTogether } from "../../utils/lastWords";
import { Button } from "./Button";
import { GasMark } from "./GasMark";
import { ACCESSIBILITY_SCALE } from "./Row";
import { Spot, type SpotName } from "./spots";
import { useTheme } from "./theme";
import { Txt } from "./Txt";

type Section = {
  /** A list inside a page: its line of words alone, at the leading edge, with no drawing. */
  section: true;
  title?: string;
  children: React.ReactNode;
};
type Page = {
  section?: false;
  title?: string;
  detail: string;
  /** The drawing over the words; without one, Gas's mark. None is drawn at the accessibility text sizes. */
  spot?: SpotName;
  /** The one action an empty state may offer (04 §5.11). `primary`: the screen has no other filled button. */
  action?: { title: string; onPress: () => void; primary?: boolean };
  /** C2.R: how much of the space under it (pt) the section below takes back, where that section keeps a wide gap of its own. */
  tuck?: number;
};

/**
 * C2.4 (B-15, 04 §5.11): an empty list says what will appear here. Every list that can be empty draws this, in one of two
 * forms (tests/state-kit.test.ts holds the table). `page`, the default: the list is what the screen is for, so a drawing,
 * the words and at most one action stand in the middle. `section`: one of several lists on a page keeps its line of words
 * at the leading edge, and adds nothing. The screen draws it only once its store has loaded without an error.
 */
export function EmptyState(props: Section | Page) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  if (props.section)
    return (
      <View style={{ gap: 4 }}>
        {props.title ? <Txt bold>{props.title}</Txt> : null}
        <Txt muted>{props.children}</Txt>
      </View>
    );
  const { title, detail, spot, action, tuck = 0 } = props;
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const line = { ...textRoles.body, textAlign: large ? "left" : "center" } as const;
  return (
    <View style={{ paddingVertical: 4, marginBottom: -tuck, gap: 8, alignItems: large ? "stretch" : "center" }}>
      {large ? null : spot ? <Spot name={spot} /> : <GasMark />}
      <View style={{ gap: 4, maxWidth: large ? undefined : 320 }}>
        {title ? <Text style={{ ...line, fontWeight: "600", color: t.text }}>{title}</Text> : null}
        <Text style={{ ...line, color: t.muted }}>{large ? detail : lastWordsTogether(detail)}</Text>
      </View>
      {action ? <Button title={action.title} subtle={!action.primary} onPress={action.onPress} /> : null}
    </View>
  );
}
