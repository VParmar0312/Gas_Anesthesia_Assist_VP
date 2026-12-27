import React from "react";
import { Stack } from "expo-router";
import { textRoles } from "../../constants/theme";
import { useTheme } from "../ui/theme";
import { BarItemsTwin, type BarItem, type BarItemsProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { BarItem, BarItemsProps } from "./twins";

/** The SF Symbols name as expo-router's toolbar button types it. */
type ButtonIcon = React.ComponentProps<typeof Stack.Toolbar.Button>["icon"];

/** A worded item: 17 pt, 600 (craft program §3.3), as the bar's title. */
const WORD = { fontSize: textRoles.cardTitle.fontSize, fontWeight: "600" } as const;

/**
 * One of the system's bar buttons. An icon item has its icon, a spoken name and no child: with both, the item draws
 * wrong (spike S2). A worded item has the word and no icon, and iOS gives it a capsule of its own. `separateBackground`
 * is not used: it changed nothing in the spike.
 */
function barButton(item: BarItem, danger: string) {
  const alone = item.iconOnly === true && item.icon !== undefined;
  return (
    <Stack.Toolbar.Button
      key={item.key}
      accessibilityLabel={item.title}
      accessibilityHint={item.hint}
      disabled={item.disabled}
      selected={item.selected}
      variant="plain"
      tintColor={item.tint === "danger" ? danger : undefined}
      onPress={item.onPress}
      {...(alone ? { icon: item.icon as ButtonIcon } : { style: WORD, children: item.title })}
    />
  );
}

/**
 * C1.1 (design rule 11, spike S2): the bar's items as the system's own (expo-router's Stack.Toolbar), each item whole:
 * a word, or an icon with a spoken name. The toolbar is drawn only when content/native.ts says so; otherwise, and in
 * glove mode, OR-dim, increased contrast and Reduce Transparency, the React controls handed over as children are drawn.
 */
export function BarItems(props: BarItemsProps) {
  const on = useNativeOn("barItems");
  const { danger } = useTheme();
  if (!on) return <BarItemsTwin {...props} />;
  return <Stack.Toolbar placement={props.placement ?? "right"}>{props.items.map((item) => barButton(item, danger))}</Stack.Toolbar>;
}
