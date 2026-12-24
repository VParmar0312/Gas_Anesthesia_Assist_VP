// S-195: on the web a long compact bar title ran under the favourite star at iPhone SE width (107 px on /tool/lidocaine,
// 18 px on /tool/drip, measured by scripts/header-title-fit-check.js). The fix is web-only bar options in MotionStack and
// the v1.0.0 stack; iOS keeps the native bar. The browser measure is the evidence; this pins the wiring.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileText } from "./helpers/source";

const flat = (s: string) => s.replace(/\s+/g, " ");

test("S-195: MotionStack lets the web bar title shrink and keeps the right-hand group at its own width", () => {
  const stack = flat(fileText("components/ui/MotionStack.tsx"));
  assert.match(
    stack,
    /export const WEB_BAR_FIT = \{ headerTitleContainerStyle: \{ flexShrink: 1, minWidth: 0 \}, headerRightContainerStyle: \{ flexBasis: "auto", flexShrink: 0 \}, \} as const;/,
  );
  // Web only, last in screenOptions so nothing after it undoes it.
  assert.match(stack, /headerShadowVisible: false, \.\.\.\(Platform\.OS === "web" \? WEB_BAR_FIT : null\), \}\}/);
  assert.equal((stack.match(/WEB_BAR_FIT/g) ?? []).length, 2, "defined and spread once");
  assert.match(stack, /import \{ Platform \} from "react-native";/);
});

test("S-195: the v1.0.0 stack's bar (Crisis on the right) gets the same web-only fit", () => {
  const layout = flat(fileText("app/appstore/_layout.tsx"));
  assert.match(layout, /import \{ WEB_BAR_FIT \} from "\.\.\/\.\.\/components\/ui\/MotionStack";/);
  assert.match(layout, /headerRight: crisis, \/\/ [^\n]*? \.\.\.\(Platform\.OS === "web" \? WEB_BAR_FIT : null\), \}\)\}/);
});

test("S-195: the web header still reads the two container styles and still grows the right group from a zero basis", () => {
  // If expo-router's vendored header stops passing these, the fit silently goes; this says so.
  const header = readFileSync(
    join(__dirname, "..", "node_modules", "expo-router", "build", "react-navigation", "elements", "Header", "Header.js"),
    "utf8",
  );
  assert.match(header, /headerRightContainerStyle: rightContainerStyle, headerTitleContainerStyle: titleContainerStyle/);
  assert.match(header, /titleContainerStyle\s*\]/);
  assert.match(header, /styles\.expand,\s*\{\s*marginEnd: insets\.right\s*\},\s*rightContainerStyle\s*\]/);
  const view = readFileSync(
    join(__dirname, "..", "node_modules", "expo-router", "build", "react-navigation", "native-stack", "views", "NativeStackView.js"),
    "utf8",
  );
  assert.match(view, /contentStyle, \.\.\.rest \} = options;/);
});
