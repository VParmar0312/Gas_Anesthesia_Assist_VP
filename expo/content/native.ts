/**
 * C1.1 (T-C1.1, craft design rule 11): the one list of native surfaces Build A carries, and the one question a
 * component asks before it draws one. Each surface has a build switch (to be committed on only once the unit that turns
 * it on has passed its simulator check), the lowest iOS it is drawn on, the name its native module registers under (read from
 * the installed package, cited per entry) and the settings under which the React twin is drawn instead.
 *
 * Like content/shell.ts this file imports nothing: the caller hands over Platform.OS, the iOS version, the
 * optional-module lookup and the settings, so the table is tested without a phone (tests/native-registry.test.ts).
 */

/** Build switches. One may be committed on only when a screen draws its surface and its simulator run has passed. */
export const NATIVE_GLASS: boolean = false; // C3.7 (spike S5)
export const NATIVE_KEEP_AWAKE: boolean = false; // C5.4
/**
 * C2.5 (spike S2): components/shell/SystemBar.ios.tsx. Off (S-878): on iOS 26.2 the clear bar's glass can keep its look from before
 * a change of light and dark, with Crisis under 3:1, and its soft edge let part of a dose be read beside the title. The hard bottom
 * edge that goes with it does the same to the tab bar (components/ui/useBarEdge.ts). On again only when none of these can happen on
 * any iOS it is drawn on, with Crisis and the tab labels measured at 3:1 or more after such changes on the simulators.
 */
export const NATIVE_BAR_ITEMS: boolean = false;
/**
 * C3.5: a menu on the Library's results (components/shell/RowMenu.ios.tsx), with no preview; never on a private row, and none
 * while Gas is locked or not in front (spike S4b).
 */
export const NATIVE_PREVIEW_LINK: boolean = true;
export const NATIVE_DATE_FIELD: boolean = false; // S-202
export const NATIVE_IMAGE_EFFECTS: boolean = false; // deferred: no unit of C3 draws one (replace, draw on; the kit's bounce is expo-symbols', components/ui/Symbol.ios.tsx)
export const NATIVE_SHARING: boolean = false; // C10 (PDF export, recap image)
export const NATIVE_STORE_REVIEW: boolean = false; // S-101
export const NATIVE_GAS_SYSTEM: boolean = true; // C3.1 (services/launchReadout.ts: tester builds only; draws nothing of its own)
export const NATIVE_PRIVACY_COVER: boolean = true; // S-891 (services/gasSystem.ts): the blank page over Gas in the app switcher

/**
 * A setting under which the React twin is drawn although the surface could be.
 * dark: the app is not in its light appearance. orDim: the OR-dim palette is drawn, whatever the app's own appearance.
 * systemContrast: iOS's own Increase Contrast, whatever Gas's contrast preference says; increasedContrast is that preference.
 * staticScope: inside a StaticScope (crisis routes, design rule 12).
 */
export type NativeFallback =
  | "dark"
  | "reduceTransparency"
  | "increasedContrast"
  | "systemContrast"
  | "orDim"
  | "glove"
  | "reduceMotion"
  | "staticScope";

export type NativeEntry = {
  /** The build switch. */
  on: boolean;
  /** The lowest iOS major version the surface is drawn on; 0 is every iOS the binary runs on. */
  minIOS: number;
  /** The name the native module registers under; a binary made before it was linked answers null for it. */
  module: string;
  /** The twin is drawn under any of these. */
  fallsBack: readonly NativeFallback[];
};

export const NATIVE = {
  // node_modules/expo-glass-effect/src/GlassView.ios.tsx:9. Liquid Glass is iOS 26. Spike S5: light appearance only;
  // the opaque twin in dark, OR-dim, Reduce Transparency, increased contrast (Gas's or the system's) and glove mode, and on
  // every crisis page (C3.7). No screen draws the pair: a message is opaque (GAS2-C0B-3 a, components/ui/FloatingSurface.tsx).
  glass: {
    on: NATIVE_GLASS,
    minIOS: 26,
    module: "ExpoGlassEffect",
    fallsBack: ["dark", "orDim", "reduceTransparency", "increasedContrast", "systemContrast", "glove", "staticScope"],
  },
  // node_modules/expo-keep-awake/src/ExpoKeepAwake.ts:2.
  keepAwake: { on: NATIVE_KEEP_AWAKE, minIOS: 0, module: "ExpoKeepAwake", fallsBack: [] },
  // expo-router's Stack.Toolbar: node_modules/expo-router/build/toolbar/native.ios.js:37. The bar with no background is
  // iOS 26. The React twin on its solid bar stays for glove mode, OR-dim and increased contrast (craft program §3.3) and
  // for Reduce Transparency (spike S2). C2.5 (S-850): OR-dim falls back on a dark system too, where S2 fell back on a
  // light one only, so the OR tab has one kind of bar however OR-dim came on. The lookup does not tell Build A from an
  // older binary, whose expo-router registers the same module: the runtime string (2.0.0-n1, S-843) keeps this JavaScript
  // away from those, and the minimum of iOS 26 guards the look.
  barItems: {
    on: NATIVE_BAR_ITEMS,
    minIOS: 26,
    module: "ExpoRouterToolbarModule",
    fallsBack: ["glove", "orDim", "increasedContrast", "reduceTransparency"],
  },
  // expo-router's Link.Preview and Link.Menu: node_modules/expo-router/build/link/preview/native.js:70.
  previewLink: { on: NATIVE_PREVIEW_LINK, minIOS: 0, module: "ExpoRouterNativeLinkPreview", fallsBack: [] },
  // @expo/ui's SwiftUI date picker: node_modules/@expo/ui/src/swift-ui/DatePicker/index.tsx:69.
  dateField: { on: NATIVE_DATE_FIELD, minIOS: 0, module: "ExpoUI", fallsBack: [] },
  // expo-image's SF Symbol effects: node_modules/expo-image/src/ImageModule.ts:5; Image.types.ts:351 (iOS 17).
  // Craft program §4: off in a StaticScope and under Reduce Motion.
  imageEffects: {
    on: NATIVE_IMAGE_EFFECTS,
    minIOS: 17,
    module: "ExpoImage",
    fallsBack: ["reduceMotion", "staticScope"],
  },
  // node_modules/expo-sharing/src/SharingNativeModule.ts:13.
  sharing: { on: NATIVE_SHARING, minIOS: 0, module: "ExpoSharing", fallsBack: [] },
  // node_modules/expo-store-review/src/ExpoStoreReview.native.ts:2.
  storeReview: { on: NATIVE_STORE_REVIEW, minIOS: 0, module: "ExpoStoreReview", fallsBack: [] },
  // The local module: modules/gas-system/ios/GasSystemModule.swift:9 (processStartMs, memoryFootprintBytes).
  gasSystem: { on: NATIVE_GAS_SYSTEM, minIOS: 0, module: "GasSystem", fallsBack: [] },
  // S-891 (D-151), the same module: modules/gas-system/ios/PrivacyCover.swift. The twin is the cover features/AppLock.tsx draws,
  // which is drawn under this one too. A binary whose module has no setPrivacyCover has the twin alone (services/gasSystem.ts).
  privacyCover: { on: NATIVE_PRIVACY_COVER, minIOS: 0, module: "GasSystem", fallsBack: [] },
} satisfies Record<string, NativeEntry>;

export type NativeFeature = keyof typeof NATIVE;
export const nativeFeatures = Object.keys(NATIVE) as NativeFeature[];

export type NativeEnv = {
  /** Platform.OS */
  os: string;
  /** The iOS major version (26 for "26.2"); see iosMajor. */
  iosVersion: number;
  /** The optional-module lookup: true when this binary has a native module of that name. */
  has: (module: string) => boolean;
  /** The appearance the app is drawn in, OR-dim aside. */
  scheme?: "light" | "dark";
  /** iOS Reduce Transparency. */
  reduceTransparency?: boolean;
  /** Increased contrast is drawn. */
  increasedContrast?: boolean;
  /** iOS Increase Contrast. */
  systemContrast?: boolean;
  /** The OR-dim palette is drawn here. */
  orDim?: boolean;
  /** Glove mode. */
  glove?: boolean;
  /** iOS Reduce Motion. */
  reduceMotion?: boolean;
  /** Inside a StaticScope. */
  staticScope?: boolean;
};

/**
 * True when the setting is known to be clear. A setting the caller did not give counts as set: an entry that falls
 * back on it draws its twin rather than guess.
 */
function clear(fallback: NativeFallback, env: NativeEnv): boolean {
  switch (fallback) {
    case "dark":
      return env.scheme === "light";
    default:
      return env[fallback] === false;
  }
}

/**
 * The native surface is drawn: iOS, the build switch on, the iOS version at or above the entry's minimum, the native
 * module in this binary, and none of the entry's fall-back settings set. Otherwise the twin is drawn. `registry` is
 * the table above; a test hands in its own.
 */
export function nativeOn(
  feature: NativeFeature,
  env: NativeEnv,
  registry: Record<NativeFeature, NativeEntry> = NATIVE,
): boolean {
  const entry = registry[feature];
  return (
    env.os === "ios" &&
    entry.on &&
    env.iosVersion >= entry.minIOS &&
    env.has(entry.module) &&
    entry.fallsBack.every((f) => clear(f, env))
  );
}

/** Platform.Version on iOS ("26.2", or a number) as its major version; 0 when it cannot be read. */
export function iosMajor(version: string | number | undefined): number {
  const major = Math.floor(typeof version === "number" ? version : parseFloat(String(version)));
  return Number.isFinite(major) && major > 0 ? major : 0;
}
