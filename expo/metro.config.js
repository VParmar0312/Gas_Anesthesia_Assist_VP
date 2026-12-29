const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// B-06i: since SDK 56, expo-router installs react-native-reanimated and react-native-worklets, and gesture-handler then
// loads both at start-up through optional requires (reanimatedWrapper.ts, ReanimatedNativeDetector.tsx, each in a
// try/catch). Gas uses no Reanimated-driven gesture, so requests for either package made from inside gesture-handler
// resolve to shims/notInstalled.js, which throws, and gesture-handler takes its own "not installed" path (an empty
// module would look installed and crash). Any other importer still gets the real package. Measured in ops/LEDGER.md
// B-06i; tests/metro-reanimated.test.ts.
//
// C3.1: GAS_MOTION_ENGINE picks the motion engine when the bundle is made. Unset or "legacy", the default: React Native's
// Animated and the rule above. "reanimated": "./engine", asked for from components/motion, is engine.reanimated.tsx, and
// gesture-handler gets the real packages. Any other value stops Metro: a typing mistake must not ship as the default.
const ENGINE = process.env.GAS_MOTION_ENGINE || 'legacy';
if (ENGINE !== 'legacy' && ENGINE !== 'reanimated')
  throw new Error(`GAS_MOTION_ENGINE is "${ENGINE}". Set it to "legacy" or "reanimated", or leave it unset for legacy.`);
const MOTION = path.join(__dirname, 'components', 'motion') + path.sep;
const GESTURE_HANDLER = `${path.sep}node_modules${path.sep}react-native-gesture-handler${path.sep}`;
const OPTIONAL = /^react-native-(reanimated|worklets)(\/|$)/;
const NOT_INSTALLED = path.join(__dirname, 'shims', 'notInstalled.js');
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (ENGINE === 'reanimated' && moduleName === './engine' && context.originModulePath.startsWith(MOTION))
    return { type: 'sourceFile', filePath: path.join(MOTION, 'engine.reanimated.tsx') };
  if (ENGINE === 'legacy' && OPTIONAL.test(moduleName) && context.originModulePath.includes(GESTURE_HANDLER))
    return { type: 'sourceFile', filePath: NOT_INSTALLED };
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};

if (ENGINE !== 'legacy') console.log(`metro: GAS_MOTION_ENGINE=${ENGINE}`);

module.exports = config;
