/**
 * U1.8 (Y-11): web and Android never render the native tab bar. app/(tabs)/_layout.tsx renders this only when
 * content/shell.ts chooseShell returns "native" (iOS only); Metro picks NativeShellTabs.ios.tsx there, so this stub keeps
 * expo-router/native-tabs (and its web Radix tabs) out of the web and Android bundles.
 */
export default function NativeShellTabs(): null {
  return null;
}
