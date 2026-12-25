// C0b worktree B (throwaway, never merged): expo/metro.config.js for the candidate stack.
// It is HEAD's file (B-06i) with spike S1's rules added. With no variable set it behaves exactly as HEAD's:
// engine legacy, probe "today", gesture-handler's optional requires answered by the throwing stand-in.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const GESTURE_HANDLER = `${path.sep}node_modules${path.sep}react-native-gesture-handler${path.sep}`;
const OPTIONAL = /^react-native-(reanimated|worklets)(\/|$)/;
const NOT_INSTALLED = path.join(__dirname, 'shims', 'notInstalled.js');

// Spike S1: the engine is chosen at bundle time. legacy (the default) keeps B-06i's rule exactly;
// reanimated lets gesture-handler load the real Reanimated and Worklets.
const ENGINE = process.env.GAS_MOTION_ENGINE === 'reanimated' ? 'reanimated' : 'legacy';
// Spike S1: which probe file the root layout imports: today | legacy | reanimated.
const PROBE = ['today', 'legacy', 'reanimated'].includes(process.env.GAS_SPIKE_BUNDLE)
  ? process.env.GAS_SPIKE_BUNDLE
  : 'today';
if (PROBE === 'reanimated' && ENGINE !== 'reanimated')
  throw new Error('spike S1: GAS_SPIKE_BUNDLE=reanimated needs GAS_MOTION_ENGINE=reanimated');
const PROBE_FILE = path.join(__dirname, 'spike', `probe.${PROBE}.tsx`);
// Spike files that exist once per engine: "gas-spike-engine/<name>" resolves to spike/<name>.<engine>.tsx, so a
// legacy bundle never holds a file that imports Reanimated or keyboard-controller (s3kc, root).
const ENGINE_FILE = /^gas-spike-engine\/([a-z0-9-]+)$/;
// @expo/ui loads react-native-worklets by its own optional require (build/State/optionalWorklets.js, in a try/catch
// at module scope), which B-06i's rule does not answer. GAS_LEGACY_STUB_EXPO_UI=1 makes the legacy rule answer it
// too, so S1 can measure `legacy` both ways. Off by default.
const EXPO_UI = `${path.sep}node_modules${path.sep}@expo${path.sep}ui${path.sep}`;
const STUB_EXPO_UI = process.env.GAS_LEGACY_STUB_EXPO_UI === '1';

const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const engineFile = ENGINE_FILE.exec(moduleName);
  if (engineFile)
    return { type: 'sourceFile', filePath: path.join(__dirname, 'spike', `${engineFile[1]}.${ENGINE}.tsx`) };
  if (moduleName === 'gas-spike-probe') return { type: 'sourceFile', filePath: PROBE_FILE };
  if (ENGINE === 'legacy' && OPTIONAL.test(moduleName) && context.originModulePath.includes(GESTURE_HANDLER))
    return { type: 'sourceFile', filePath: NOT_INSTALLED };
  if (ENGINE === 'legacy' && STUB_EXPO_UI && OPTIONAL.test(moduleName) && context.originModulePath.includes(EXPO_UI))
    return { type: 'sourceFile', filePath: NOT_INSTALLED };
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};
console.log(
  `metro: GAS_MOTION_ENGINE=${ENGINE} GAS_SPIKE_BUNDLE=${PROBE} GAS_LEGACY_STUB_EXPO_UI=${STUB_EXPO_UI ? 1 : 0}`,
);

module.exports = config;
