const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const MESSAGE = "Only components/motion may import this. Draw motion with the kit's Motion components (components/ui/Motion.tsx).";
const GLASS_MESSAGE = "Only components/native/Glass.ios.tsx may load this, behind its lookup. What floats is drawn by the kit's FloatingSurface.";
const ENGINES = ["react-native-reanimated", "react-native-worklets", "react-native-keyboard-controller"];
/** Every subpath too. `all`: gesture-handler whole; otherwise all of it, each subpath too, but GestureHandlerRootView. */
const motionOnly = (all) => ({
  paths: all ? [] : [{ name: "react-native-gesture-handler", allowImportNames: ["GestureHandlerRootView"], message: MESSAGE }],
  patterns: [
    {
      group: [...ENGINES.flatMap((name) => [name, `${name}/*`]), ...(all ? ["react-native-gesture-handler"] : []), "react-native-gesture-handler/*"],
      message: MESSAGE,
    },
    // C3.7: glass is asked for in one file, which loads it behind the lookup and imports its types only.
    { group: ["expo-glass-effect", "expo-glass-effect/*"], message: GLASS_MESSAGE, allowTypeImports: true },
  ],
});

module.exports = defineConfig([
  expoConfig,
  {
    // C3.1 (design rule 12): Reanimated and Worklets load only through components/motion, so the default bundle has
    // neither and no crisis route can reach them. react-native-keyboard-controller is not installed; its name is refused
    // before anyone adds it.
    files: ["**/*.{ts,tsx,js,jsx}"],
    ignores: ["components/motion/**", "tests/**"],
    rules: { "no-restricted-imports": ["error", motionOnly(true)] },
  },
  {
    // The root view every gesture needs is the one thing taken from gesture-handler outside components/motion.
    files: ["app/_layout.tsx"],
    rules: { "no-restricted-imports": ["error", motionOnly(false)] },
  },
  {
    ignores: ["dist/*", ".expo/types/router.d.ts"],
  }
]);
