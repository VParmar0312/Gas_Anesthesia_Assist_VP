import React from "react";
import { NATIVE } from "../../content/native";
import { optional } from "./optional";
import { GlassTwin, type GlassProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { GlassProps } from "./twins";

type Lib = typeof import("expo-glass-effect");
// eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only after the optional-module lookup
const glassLib = optional(NATIVE.glass.module, () => require("expo-glass-effect") as Lib);

/**
 * C1.1 (design rule 11, spike S5): the system's Liquid Glass, in the light appearance only. The opaque twin is drawn
 * when content/native.ts says so (the switch, iOS below 26, an older binary, dark, OR-dim, Reduce Transparency,
 * increased contrast, glove mode) and when the system itself reports no glass.
 */
export function Glass(props: GlassProps) {
  const on = useNativeOn("glass");
  const lib = on ? glassLib() : null;
  if (!lib || !lib.isLiquidGlassAvailable() || !lib.isGlassEffectAPIAvailable()) return <GlassTwin {...props} />;
  const { opaque: _opaque, ...rest } = props;
  return <lib.GlassView glassEffectStyle="regular" colorScheme="light" {...rest} />;
}
