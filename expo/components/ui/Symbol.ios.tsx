import React from "react";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { SystemSymbolProps } from "./Symbol";

/**
 * U1.7 (B-15, D-97): the SF Symbol on the iPhone, one weight (regular), monochrome in the given colour. A build made
 * before expo-symbols was added has no SymbolModule: the Lucide fallback is drawn instead of an empty native view.
 */
const native = requireOptionalNativeModule("SymbolModule") != null;

export function SystemSymbol({ name, size, color, fallback }: SystemSymbolProps): React.ReactElement {
  if (Platform.OS !== "ios" || !native) return fallback;
  return (
    <SymbolView
      name={name as Extract<SymbolViewProps["name"], string>}
      size={size}
      tintColor={color}
      weight="regular"
      type="monochrome"
      fallback={fallback}
    />
  );
}
