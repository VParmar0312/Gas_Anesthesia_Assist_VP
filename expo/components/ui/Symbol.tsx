import type React from "react";
import type { ColorValue } from "react-native";

/**
 * U1.7 (B-15): the SF Symbol behind an Icon. This is the web and Android file: it draws the Lucide fallback and never
 * imports expo-symbols, whose web build pulls in symbols.json (about 104 KB) and the Material Symbols font (about
 * 1.1 MB). The iPhone uses Symbol.ios.tsx, which Metro picks by its platform extension.
 */
/** C2.1: the effects a symbol can play once. The ones that need expo-image (replace, draw on) are not the kit's. */
export type SymbolEffect = "bounce";
export type SystemSymbolProps = {
  /** An SF Symbols name, checked against the catalogue by Icon's map. */
  name: string;
  size: number;
  color: ColorValue;
  weight?: "regular" | "medium" | "semibold";
  type?: "monochrome" | "hierarchical";
  /** Plays when the symbol mounts and after each change of its props; never with Reduce Motion or in a StaticScope. */
  effect?: SymbolEffect;
  /** The Lucide icon, drawn wherever the SF Symbol cannot be. */
  fallback: React.ReactElement;
};

export function SystemSymbol({ fallback }: SystemSymbolProps): React.ReactElement {
  return fallback;
}
