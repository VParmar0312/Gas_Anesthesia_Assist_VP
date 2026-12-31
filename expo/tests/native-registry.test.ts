/**
 * C1.1 (T-C1.1, craft design rule 11): content/native.ts. One entry per native surface of Build A, each off until its
 * own unit, and nativeOn's full truth table: platform x build switch x iOS below or at the minimum x module in the
 * binary or not, then every fall-back setting of every entry, set, clear and not given.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  NATIVE,
  iosMajor,
  nativeFeatures,
  nativeOn,
  type NativeEntry,
  type NativeEnv,
  type NativeFallback,
  type NativeFeature,
} from "../content/native";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

/** The table with one entry's switch set. */
const withSwitch = (feature: NativeFeature, on: boolean): Record<NativeFeature, NativeEntry> => ({
  ...NATIVE,
  [feature]: { ...NATIVE[feature], on },
});
/** Every setting clear: nothing asks for the twin. */
const CLEAR = {
  scheme: "light",
  reduceTransparency: false,
  increasedContrast: false,
  systemContrast: false,
  orDim: false,
  glove: false,
  reduceMotion: false,
  staticScope: false,
} as const;
const env = (more: Partial<NativeEnv> = {}): NativeEnv => ({ os: "ios", iosVersion: 99, has: () => true, ...CLEAR, ...more });
/** One fall-back setting as set. */
const SET: Record<NativeFallback, Partial<NativeEnv>> = {
  dark: { scheme: "dark" },
  reduceTransparency: { reduceTransparency: true },
  increasedContrast: { increasedContrast: true },
  systemContrast: { systemContrast: true },
  orDim: { orDim: true },
  glove: { glove: true },
  reduceMotion: { reduceMotion: true },
  staticScope: { staticScope: true },
};
/** The same setting not given at all. */
const MISSING: Record<NativeFallback, Partial<NativeEnv>> = {
  dark: { scheme: undefined },
  reduceTransparency: { reduceTransparency: undefined },
  increasedContrast: { increasedContrast: undefined },
  systemContrast: { systemContrast: undefined },
  orDim: { orDim: undefined },
  glove: { glove: undefined },
  reduceMotion: { reduceMotion: undefined },
  staticScope: { staticScope: undefined },
};

test("C1.1: the registry lists every native surface of Build A, and every one is off until its unit", () => {
  assert.deepEqual(nativeFeatures, [
    "glass",
    "keepAwake",
    "barItems",
    "previewLink",
    "dateField",
    "imageEffects",
    "sharing",
    "storeReview",
    "gasSystem",
    "privacyCover",
  ]);
  for (const f of nativeFeatures) {
    // S-878, table procedure: barItems was on (C2.5). C3.1 (T-C3.1), table procedure: gasSystem was off; its one reader is
    // services/launchReadout.ts, on tester builds, and it draws nothing.
    // C3.5 (T-C3.5), table procedure: previewLink was off; its one reader is components/shell/RowMenu.ios.tsx.
    // S-891, table procedure: privacyCover is new; its one reader is services/gasSystem.ts.
    const on = f === "gasSystem" || f === "previewLink" || f === "privacyCover";
    assert.equal(NATIVE[f].on, on, `${f} is ${on ? "on" : "off"}`);
    assert.equal(nativeOn(f, env()), on, `${f} on the newest iPhone with every module`);
    assert.ok(Number.isInteger(NATIVE[f].minIOS) && NATIVE[f].minIOS >= 0, `${f}: minIOS`);
    assert.match(NATIVE[f].module, /^[A-Z]\w+$/, `${f}: a module name`);
  }
  assert.deepEqual(
    Object.fromEntries(nativeFeatures.map((f) => [f, [NATIVE[f].module, NATIVE[f].minIOS]])),
    {
      glass: ["ExpoGlassEffect", 26],
      keepAwake: ["ExpoKeepAwake", 0],
      barItems: ["ExpoRouterToolbarModule", 26],
      previewLink: ["ExpoRouterNativeLinkPreview", 0],
      dateField: ["ExpoUI", 0],
      imageEffects: ["ExpoImage", 17],
      sharing: ["ExpoSharing", 0],
      storeReview: ["ExpoStoreReview", 0],
      gasSystem: ["GasSystem", 0],
      privacyCover: ["GasSystem", 0],
    },
  );
  // Spike S5: glass in the light appearance only. Craft program §3.3 and spike S2: the React bar for glove mode, OR-dim,
  // increased contrast and Reduce Transparency. Craft program §4: symbol effects off in a StaticScope and under Reduce Motion.
  // C2.5 (S-850), table procedure: barItems was ["glove", "orDimOnLight", "reduceTransparency"].
  // C3.7 (T-C3.7), table procedure: glass was ["dark", "glove", "increasedContrast", "orDim", "reduceTransparency"]; the system's own
  // Increase Contrast is one more, and so is a crisis page.
  assert.deepEqual([...NATIVE.glass.fallsBack].sort(), ["dark", "glove", "increasedContrast", "orDim", "reduceTransparency", "staticScope", "systemContrast"]);
  assert.deepEqual([...NATIVE.barItems.fallsBack].sort(), ["glove", "increasedContrast", "orDim", "reduceTransparency"]);
  assert.deepEqual([...NATIVE.imageEffects.fallsBack].sort(), ["reduceMotion", "staticScope"]);
});

test("C1.1: each module name is the one the installed package registers", () => {
  const cited: Record<NativeFeature, [string, RegExp]> = {
    glass: ["node_modules/expo-glass-effect/src/GlassView.ios.tsx", /requireNativeView<GlassViewProps>\('ExpoGlassEffect', 'GlassView'\)/],
    keepAwake: ["node_modules/expo-keep-awake/src/ExpoKeepAwake.ts", /requireNativeModule\('ExpoKeepAwake'\)/],
    barItems: ["node_modules/expo-router/build/toolbar/native.ios.js", /requireNativeView\)\('ExpoRouterToolbarModule', 'RouterToolbarHostView'\)/],
    previewLink: ["node_modules/expo-router/build/link/preview/native.js", /requireNativeView\)\('ExpoRouterNativeLinkPreview', 'NativeLinkPreviewView'\)/],
    dateField: ["node_modules/@expo/ui/src/swift-ui/DatePicker/index.tsx", /requireNativeView\(\s*'ExpoUI',\s*'DatePickerView'\s*\)/],
    imageEffects: ["node_modules/expo-image/src/ImageModule.ts", /requireNativeModule<ImageNativeModule>\('ExpoImage'\)/],
    sharing: ["node_modules/expo-sharing/src/SharingNativeModule.ts", /requireNativeModule<SharingModule>\('ExpoSharing'\)/],
    storeReview: ["node_modules/expo-store-review/src/ExpoStoreReview.native.ts", /requireNativeModule\('ExpoStoreReview'\)/],
    gasSystem: ["modules/gas-system/ios/GasSystemModule.swift", /Name\("GasSystem"\)/],
    privacyCover: ["modules/gas-system/ios/GasSystemModule.swift", /Name\("GasSystem"\)/],
  };
  for (const f of nativeFeatures) {
    const [file, line] = cited[f];
    assert.ok(existsSync(join(root, file)), `${f}: ${file} is installed`);
    assert.match(read(file), line, f);
    assert.ok(String(line).includes(NATIVE[f].module), `${f}: the cited line names ${NATIVE[f].module}`);
  }
});

test("C1.1: nativeOn is true only on iOS, switched on, at or above the minimum iOS, with the module in the binary", () => {
  let rows = 0;
  for (const f of nativeFeatures) {
    const min = NATIVE[f].minIOS;
    const versions = min > 0 ? [min - 1, min, min + 1] : [0, 15, 26];
    for (const os of ["ios", "android", "web"])
      for (const on of [true, false])
        for (const iosVersion of versions)
          for (const present of [true, false]) {
            const asked: string[] = [];
            const got = nativeOn(f, env({ os, iosVersion, has: (m) => (asked.push(m), present) }), withSwitch(f, on));
            const want = os === "ios" && on && iosVersion >= min && present;
            assert.equal(got, want, `${f} os=${os} on=${on} iOS=${iosVersion} module=${present}`);
            // The lookup is asked for this entry's module and no other, and not at all when the answer is already no.
            assert.deepEqual(asked, os === "ios" && on && iosVersion >= min ? [NATIVE[f].module] : [], `${f}: lookup`);
            rows++;
          }
  }
  assert.equal(rows, nativeFeatures.length * 3 * 2 * 3 * 2);
  // An entry with a minimum is off one version below it and on at it.
  assert.equal(nativeOn("glass", env({ iosVersion: 25 }), withSwitch("glass", true)), false);
  assert.equal(nativeOn("glass", env({ iosVersion: 26 }), withSwitch("glass", true)), true);
  assert.equal(nativeOn("imageEffects", env({ iosVersion: 16 }), withSwitch("imageEffects", true)), false);
  assert.equal(nativeOn("imageEffects", env({ iosVersion: 17 }), withSwitch("imageEffects", true)), true);
});

test("C1.1: an entry falls back to its twin under each of its settings, and under a setting nobody gave", () => {
  const all = Object.keys(SET) as NativeFallback[];
  for (const f of nativeFeatures) {
    const table = withSwitch(f, true);
    const own: readonly NativeFallback[] = NATIVE[f].fallsBack;
    assert.equal(nativeOn(f, env(), table), true, `${f}: on with every setting clear`);
    for (const setting of all) {
      const falls = own.includes(setting);
      assert.equal(nativeOn(f, env(SET[setting]), table), !falls, `${f} with ${setting} set`);
      // Not given: an entry that depends on the setting draws its twin; any other entry does not care.
      assert.equal(nativeOn(f, env(MISSING[setting]), table), !falls, `${f} with ${setting} not given`);
    }
    // Only the bare three inputs: on exactly when the entry depends on no setting.
    assert.equal(nativeOn(f, { os: "ios", iosVersion: 99, has: () => true }, table), own.length === 0, `${f}: no settings given`);
  }
  // Spike S5, by name: glass is drawn in the light appearance only.
  const glass = withSwitch("glass", true);
  for (const more of [{ scheme: "dark" }, { orDim: true }, { reduceTransparency: true }, { increasedContrast: true }, { glove: true }, { systemContrast: true }, { staticScope: true }] as const)
    assert.equal(nativeOn("glass", env(more), glass), false, JSON.stringify(more));
  // Craft program §3.3: the React bar under OR-dim, whatever the system's appearance, and in increased contrast.
  // C2.5 (S-850), table procedure: OR-dim on a dark system and increased contrast kept the native bar (true, twice).
  const bar = withSwitch("barItems", true);
  assert.equal(nativeOn("barItems", env({ orDim: true, scheme: "dark" }), bar), false);
  assert.equal(nativeOn("barItems", env({ orDim: true, scheme: "light" }), bar), false);
  assert.equal(nativeOn("barItems", env({ orDim: true, scheme: undefined }), bar), false);
  assert.equal(nativeOn("barItems", env({ scheme: "dark" }), bar), true);
  assert.equal(nativeOn("barItems", env({ increasedContrast: true }), bar), false);
  // C3.7: the system's Increase Contrast is glass's alone; the bar's answer to it is what it was.
  assert.equal(nativeOn("barItems", env({ systemContrast: true }), bar), true);
  assert.equal(nativeOn("barItems", env({ systemContrast: undefined }), bar), true);
  assert.equal(nativeOn("barItems", env({ glove: true }), bar), false);
  assert.equal(nativeOn("barItems", env({ reduceTransparency: true }), bar), false);
});

test("C1.1: the registry asks nothing of React Native, and iosMajor reads Platform.Version", () => {
  assert.doesNotMatch(read("content/native.ts"), /^import /m);
  assert.deepEqual(
    ["26.2", "18.0", "17", 26.1, 15, "", undefined, "x", -1].map((v) => iosMajor(v as string)),
    [26, 18, 17, 26, 15, 0, 0, 0, 0],
  );
});
