/** S-900: the router's own fault is put right in this install, after every install, and never by guess (scripts/patch-router.js). */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileText } from "./helpers/source";

const { FILE, patched } = createRequire(import.meta.url)("../scripts/patch-router.js") as {
  FILE: string;
  patched: (text: string) => string;
};

/** The effect that takes the router's mark off a page's parameters, from the file as installed. */
const effect = (text: string) => {
  const from = text.indexOf("addListener('transitionEnd'");
  return text.slice(from, text.indexOf("const hasRouteKey", from));
};

test("S-900: what a page took away from its parameters is not written back by the router", () => {
  const here = effect(readFileSync(FILE, "utf8"));
  const how = "run `npm ci`, or `node scripts/patch-router.js`, in expo/";
  assert.match(here, /CommonActions\.setParams\(\{\s*\[_navigationParams\.INTERNAL_EXPO_ROUTER_NO_ANIMATION_PARAM_NAME\]: undefined\s*\}\)/, how);
  assert.doesNotMatch(here, /replaceParams/, `it takes away its own mark and writes no copy: ${how}`);
  assert.match(here, /\}, \[\s*navigation,\s*route\?\.params\s*\]\);/, how);
  assert.match(JSON.parse(fileText("package.json")).scripts.postinstall, /^node scripts\/patch-router\.js$/);
});

test("S-900: the router's own rule for setParams keeps what is there and what is gone", () => {
  const { BaseRouter } = createRequire(FILE)("./react-navigation/routers/BaseRouter.js");
  const { CommonActions } = createRequire(FILE)("./react-navigation/routers/index.js");
  // The page took `wrap` away and a new `template` came, both after the mark was put there.
  const state = { index: 0, routes: [{ key: "index:1", name: "index", params: { template: "t", mark: true } }] };
  const { state: next } = BaseRouter().getStateForAction(state, { ...CommonActions.setParams({ mark: undefined }), source: "index:1" });
  assert.deepEqual(next.routes[0].params, { template: "t", mark: undefined });
});

test("S-900: the fix is made once, and stops where the router is not the one it was written for", () => {
  const now = readFileSync(FILE, "utf8");
  assert.equal(patched(now), now, "a second time changes nothing");
  const half = now.replace("navigation,\n            route?.params\n", "navigation\n");
  const before = half.replace(
    /setParams\(\{\s*\[(_navigationParams\.\w+)\]: undefined\s*\}\)\);/,
    (_, mark) => `replaceParams((0, _navigationParams.removeParams)(route?.params, [\n${" ".repeat(28)}${mark}\n${" ".repeat(24)}])));`,
  );
  assert.ok(half !== now && before !== half);
  assert.equal(patched(before), now, "from the router as published");
  for (const other of ["", half, before.replace("const hasRouteKey", "const hasKey"), before + before])
    assert.throws(() => patched(other), /S-900: .* is not the expo-router this fix was written for/);
});
