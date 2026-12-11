import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

// B-06i (117th run): gesture-handler requires Reanimated and Worklets in try/catch at start-up. Gas resolves those
// requests, and only those, to a module that throws, so gesture-handler takes its "not installed" path. An empty module
// would look installed: the first build that tried it crashed on every route ("reading 'createAnimatedComponent'").
const root = path.join(__dirname, "..");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require(path.join(root, "metro.config.js"));
const resolve = config.resolver.resolveRequest as (
  ctx: { originModulePath: string; resolveRequest: (...a: unknown[]) => unknown },
  name: string,
  platform: string,
) => unknown;
const ctx = (origin: string) => ({
  originModulePath: path.join(root, "node_modules", ...origin.split("/")),
  resolveRequest: (_c: unknown, name: unknown) => ({ type: "real", name }),
});
const shim = { type: "sourceFile", filePath: path.join(root, "shims", "notInstalled.js") };

test("B-06i: Reanimated and Worklets asked for by gesture-handler resolve to the throwing stand-in", () => {
  const gh = ctx("react-native-gesture-handler/src/handlers/gestures/reanimatedWrapper.ts");
  assert.deepEqual(resolve(gh, "react-native-reanimated", "ios"), shim);
  assert.deepEqual(resolve(gh, "react-native-worklets", "ios"), shim);
  const detector = ctx("react-native-gesture-handler/src/v3/detectors/ReanimatedNativeDetector.tsx");
  assert.deepEqual(
    resolve(detector, "react-native-reanimated/src/createAnimatedComponent/NativeEventsManager", "web"),
    shim,
  );
});

test("B-06i: every other request resolves as usual", () => {
  assert.deepEqual(resolve(ctx("expo-router/build/index.js"), "react-native-reanimated", "ios"), {
    type: "real",
    name: "react-native-reanimated",
  });
  const gh = ctx("react-native-gesture-handler/src/index.ts");
  assert.deepEqual(resolve(gh, "react-native", "ios"), { type: "real", name: "react-native" });
  assert.deepEqual(resolve(gh, "react-native-reanimated-extra", "ios"), {
    type: "real",
    name: "react-native-reanimated-extra",
  });
});

test("B-06i: the stand-in throws, so a try/catch around require sees 'not installed'", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  assert.throws(() => require(shim.filePath), /Not installed in Gas/);
});
