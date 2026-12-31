import { useEffect, useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { orDim as orDimPalette, increasedContrast } from "../../constants/theme";
import { NATIVE, iosMajor, nativeOn, type NativeFeature } from "../../content/native";
import { usePreference } from "../../services/data";
import { useStaticScope } from "../ui/StaticScope";
import { useGlove, useTheme } from "../ui/theme";
import { useReducedMotion } from "../ui/useReducedMotion";
import { createSlot } from "../../utils/slot";

const has = (module: string) => requireOptionalNativeModule(module) != null;

/**
 * iOS Reduce Transparency, live. Starts true so no glass is drawn before the setting is first known. C2.5: every surface is
 * told in one go, so a page's items and its bar's ground never answer differently, even for one frame.
 */
const reduced = createSlot(true);
/** C3.7: iOS Increase Contrast, the same way. */
const contrasted = createSlot(true);
function useSystemSetting(slot: typeof reduced, ask: () => Promise<boolean>, event: "reduceTransparencyChanged" | "darkerSystemColorsChanged"): boolean {
  useEffect(() => {
    void ask()
      .then(slot.set)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(event, slot.set);
    return () => sub.remove();
  }, [slot, ask, event]);
  return useSyncExternalStore(slot.subscribe, slot.get, slot.get);
}
const askTransparency = () => AccessibilityInfo.isReduceTransparencyEnabled();
const askContrast = () => AccessibilityInfo.isDarkerSystemColorsEnabled();

/**
 * C1.1 (design rule 11): whether a native surface of content/native.ts is drawn here, now. It gathers what nativeOn
 * asks for: the platform and iOS version, the optional-module lookup, the palette in use (dark, OR-dim), the stored
 * contrast, glove mode, iOS's Reduce Transparency, Increase Contrast and Reduce Motion, and whether a StaticScope is above.
 */
export function useNativeOn(feature: NativeFeature): boolean {
  const t = useTheme();
  const contrast = usePreference("contrast");
  const glove = useGlove();
  const reduceTransparency = useSystemSetting(reduced, askTransparency, "reduceTransparencyChanged");
  const systemContrast = useSystemSetting(contrasted, askContrast, "darkerSystemColorsChanged");
  const reduceMotion = useReducedMotion();
  const staticScope = useStaticScope();
  // The OR stack hands its screens the OR-dim palette, or its increased-contrast copy (constants/theme.ts orPalette).
  const orDim = t === orDimPalette || t === increasedContrast(orDimPalette);
  return nativeOn(
    feature,
    {
      os: Platform.OS,
      iosVersion: Platform.OS === "ios" ? iosMajor(Platform.Version) : 0,
      has,
      // OR-dim is a dark palette; the appearance asked about here is the app's own, which OR-dim is drawn over.
      scheme: orDim ? undefined : t.dark ? "dark" : "light",
      reduceTransparency,
      increasedContrast: contrast === "increased",
      systemContrast,
      orDim,
      glove,
      reduceMotion,
      staticScope,
    },
    NATIVE,
  );
}
