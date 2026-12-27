import React, { type PropsWithChildren } from "react";
import { BarItems } from "../native/BarItems";
import { useNativeOn } from "../native/useNativeOn";
import { BarSystemContext, type BarSystem } from "../ui/BarSystem";

/**
 * C2.5 (T-C2.5): installs the system's own bar for every page of the kit: the items (expo-router's Stack.Toolbar) and the
 * answer that also decides the bar's ground, so the two never part. Here and not in the kit, which crisis routes import.
 */
const SYSTEM: BarSystem = {
  useOn: () => useNativeOn("barItems"),
  Items: ({ placement, items }) => <BarItems placement={placement} items={items}>{null}</BarItems>,
};
export function SystemBar({ children }: PropsWithChildren) {
  return <BarSystemContext.Provider value={SYSTEM}>{children}</BarSystemContext.Provider>;
}
