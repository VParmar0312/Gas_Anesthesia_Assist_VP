// B-06i: stands in for react-native-reanimated and react-native-worklets when gesture-handler asks for them (see
// metro.config.js). gesture-handler requires both inside try/catch and treats a throw as "not installed"; an empty
// module would instead look installed and crash on Reanimated.default.createAnimatedComponent.
throw new Error("Not installed in Gas (B-06i)");
