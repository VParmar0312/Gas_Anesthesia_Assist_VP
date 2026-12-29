#!/usr/bin/env node
// C3.1 (T-C3.1): does an iOS export hold the motion engine it was made for, and nothing else? Reads every bytecode or
// JavaScript bundle under the folder. The gate runs it inside its "ios" step.
//   legacy (GAS_MOTION_ENGINE unset): gesture-handler's stand-in (B-06i), and no Reanimated and no Worklets.
//   reanimated: both, and no stand-in.
//   either: no react-native-keyboard-controller, which is not installed, and one of Gas's two engine files, not both.
// Usage: node scripts/engine-check.js <export folder> [legacy|reanimated]
//        The engine is GAS_MOTION_ENGINE when it is not given. Exits 1 when the bundle is another one's.
const fs = require("fs");
const path = require("path");

const [dir, given] = process.argv.slice(2);
const engine = given || process.env.GAS_MOTION_ENGINE || "legacy";
if (!dir || !["legacy", "reanimated"].includes(engine)) {
  console.error("usage: node scripts/engine-check.js <export folder> [legacy|reanimated]");
  process.exit(2);
}
const bundles = fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => /\.(hbc|js|jsbundle)$/.test(f))
  : [];
if (!bundles.length) {
  console.error(`engine-check: no bundle under ${dir}`);
  process.exit(1);
}
const texts = bundles.map((f) => fs.readFileSync(path.join(dir, f)));
const has = (mark) => texts.some((t) => t.includes(mark));
const want = {
  "Not installed in Gas (B-06i)": engine === "legacy",
  ReanimatedModule: engine === "reanimated",
  WorkletsModule: engine === "reanimated",
  KeyboardController: false,
  // Gas's own two engine files: the one asked for, and never both in one bundle.
  "gas motion engine: legacy": engine === "legacy",
  "gas motion engine: reanimated": engine === "reanimated",
};
let bad = 0;
for (const [mark, there] of Object.entries(want)) {
  const ok = has(mark) === there;
  if (!ok) bad++;
  console.log(`${ok ? "OK  " : "FAIL"} ${mark}: ${there ? "expected" : "not expected"}, ${has(mark) ? "found" : "not found"}`);
}
console.log(`engine-check: ${engine}, ${bundles.length} bundle(s), ${texts.reduce((n, t) => n + t.length, 0)} bytes, ${bad ? `${bad} wrong` : "as built for"}`);
process.exit(bad ? 1 : 0);
