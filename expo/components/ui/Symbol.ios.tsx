import React from "react";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useStaticScope } from "./StaticScope";
import type { SymbolEffect, SystemSymbolProps } from "./Symbol";
import { useReducedMotion } from "./useReducedMotion";

/**
 * U1.7 (B-15, D-97): the SF Symbol on the iPhone, in the one given colour. A build made before expo-symbols was added
 * has no SymbolModule: the Lucide fallback is drawn instead of an empty native view. C2.1: the weight and the rendering
 * (monochrome or hierarchical) are Icon's to choose. Crisis routes reach this file, so it never imports expo-image or a
 * native pair (design rule 12, tests/static-scope.test.ts).
 */
const native = requireOptionalNativeModule("SymbolModule") != null;

type GlyphProps = Omit<SystemSymbolProps, "effect"> & Pick<SymbolViewProps, "animationSpec">;

function Glyph({ name, size, color, weight = "regular", type = "monochrome", fallback, ...motion }: GlyphProps) {
  return (
    <SymbolView
      name={name as Extract<SymbolViewProps["name"], string>}
      size={size}
      tintColor={color}
      weight={weight}
      type={type}
      fallback={fallback}
      {...motion}
    />
  );
}

/**
 * C2.1: a symbol with an effect, mounted only when one is asked for, so every other symbol reads no motion setting. With
 * Reduce Motion, and inside a StaticScope, it is the plain symbol. expo-symbols plays it on iOS 17 and later.
 */
function MovingGlyph({ effect, ...glyph }: Omit<GlyphProps, "animationSpec"> & { effect: SymbolEffect }) {
  const reduced = useReducedMotion();
  const still = useStaticScope();
  return <Glyph {...glyph} {...(reduced || still ? null : { animationSpec: { effect: { type: effect } } })} />;
}

export function SystemSymbol({ effect, ...glyph }: SystemSymbolProps): React.ReactElement {
  if (Platform.OS !== "ios" || !native) return glyph.fallback;
  return effect ? <MovingGlyph {...glyph} effect={effect} /> : <Glyph {...glyph} />;
}
