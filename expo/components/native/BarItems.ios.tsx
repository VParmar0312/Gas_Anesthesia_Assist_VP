import React from "react";
import { Stack } from "expo-router";
import { BarItemsTwin, type BarItemsProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { BarItem, BarItemsProps } from "./twins";

/**
 * C1.1 (design rule 11, spike S2): the bar's items as the system's own (expo-router's Stack.Toolbar), each item whole
 * and worded. expo-router is in every binary, but its toolbar views are not in one made before Build A, so the
 * toolbar is drawn only after the lookup in content/native.ts; otherwise, and in glove mode, OR-dim on a light system
 * and Reduce Transparency, the React controls handed over as children are drawn.
 */
/** The SF Symbols name as expo-router's toolbar button types it. */
type ButtonIcon = React.ComponentProps<typeof Stack.Toolbar.Button>["icon"];

export function BarItems(props: BarItemsProps) {
  const on = useNativeOn("barItems");
  if (!on) return <BarItemsTwin {...props} />;
  return (
    <Stack.Toolbar placement={props.placement ?? "right"}>
      {props.items.map((item) => (
        <Stack.Toolbar.Button
          key={item.title}
          icon={item.icon as ButtonIcon}
          accessibilityLabel={item.title}
          disabled={item.disabled}
          onPress={item.onPress}
        >
          {item.title}
        </Stack.Toolbar.Button>
      ))}
    </Stack.Toolbar>
  );
}
