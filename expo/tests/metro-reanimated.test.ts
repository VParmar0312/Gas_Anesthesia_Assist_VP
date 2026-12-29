import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

// B-06i (117th run): gesture-handler requires Reanimated and Worklets in try/catch at start-up. Gas resolves those
// requests, and only those, to a module that throws, so gesture-handler takes its "not installed" path. An empty module
// would look installed: the first build that tried it crashed on every route ("reading 'createAnimatedComponent'").
const root = path.join(__dirname, "..");
// The first tests are about the default, whichever engine the gate was given.
delete process.env.GAS_MOTION_ENGINE;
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

/** metro.config.js as a build with this GAS_MOTION_ENGINE reads it. */
function configFor(engine: string | undefined) {
  const file = require.resolve(path.join(root, "metro.config.js"));
  const was = process.env.GAS_MOTION_ENGINE;
  const said = console.log;
  if (engine === undefined) delete process.env.GAS_MOTION_ENGINE;
  else process.env.GAS_MOTION_ENGINE = engine;
  delete require.cache[file];
  console.log = () => {};
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require(file).resolver.resolveRequest as typeof resolve;
  } finally {
    console.log = said;
    delete require.cache[file];
    if (was === undefined) delete process.env.GAS_MOTION_ENGINE;
    else process.env.GAS_MOTION_ENGINE = was;
  }
}
const own = (file: string) => ({ originModulePath: path.join(root, file), resolveRequest: (_c: unknown, name: unknown) => ({ type: "real", name }) });
const gesture = ctx("react-native-gesture-handler/src/handlers/gestures/reanimatedWrapper.ts");

test("C3.1: unset, empty and legacy keep the rule above and the plain engine file", () => {
  for (const engine of [undefined, "", "legacy"]) {
    const ask = configFor(engine);
    for (const name of ["react-native-reanimated", "react-native-worklets"]) assert.deepEqual(ask(gesture, name, "ios"), shim, `${engine}: ${name}`);
    assert.deepEqual(ask(own("components/motion/index.tsx"), "./engine", "ios"), { type: "real", name: "./engine" }, String(engine));
  }
});

test("C3.1: reanimated swaps the one engine file, and gesture-handler gets the real packages", () => {
  const ask = configFor("reanimated");
  for (const name of ["react-native-reanimated", "react-native-worklets"]) assert.deepEqual(ask(gesture, name, "ios"), { type: "real", name });
  const engine = { type: "sourceFile", filePath: path.join(root, "components", "motion", "engine.reanimated.tsx") };
  assert.deepEqual(ask(own("components/motion/index.tsx"), "./engine", "ios"), engine);
  assert.deepEqual(ask(own("components/ui/index.tsx"), "./engine", "ios"), { type: "real", name: "./engine" }, "another folder's file of that name");
  assert.deepEqual(ask(ctx("some-package/index.js"), "./engine", "web"), { type: "real", name: "./engine" });
});

test("C3.1: any other value stops Metro and says what to set", () => {
  for (const engine of ["Reanimated", "animated", "none", " "])
    assert.throws(() => configFor(engine), /GAS_MOTION_ENGINE is ".*"\. Set it to "legacy" or "reanimated"/, engine);
});

test("C3.1: lint refuses an engine import outside components/motion, under any subpath, and all of gesture-handler but its root view", async () => {
  const { ESLint } = await import("eslint");
  const eslint = new ESLint({ cwd: root });
  const refused = async (file: string, text: string) =>
    (await eslint.lintText(text, { filePath: path.join(root, file) }))[0].messages.filter((m) => m.ruleId === "no-restricted-imports").length;
  const names = ["react-native-reanimated", "react-native-reanimated/mock", "react-native-worklets", "react-native-keyboard-controller", "react-native-gesture-handler", "react-native-gesture-handler/ReanimatedSwipeable"];
  for (const name of names) {
    const line = `import { x } from "${name}";\nexport default x;\n`;
    for (const file of ["components/ui/Row.tsx", "app/(tabs)/or/crisis/index.tsx", "features/AppLock.tsx"]) assert.equal(await refused(file, line), 1, `${file}: ${name}`);
    assert.equal(await refused("components/motion/engine.reanimated.tsx", line), 0, name);
    assert.equal(await refused("app/_layout.tsx", line), 1, `the root layout: ${name}`);
  }
  assert.equal(await refused("app/_layout.tsx", `import { GestureHandlerRootView } from "react-native-gesture-handler";\nexport default GestureHandlerRootView;\n`), 0);
});
