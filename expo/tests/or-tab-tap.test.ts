/**
 * S-883: the OR tab leads to OR's own page. Crisis opened from a page outside the tabs (a drug, a tool), or before OR was in
 * glove mode and on the web, is the only page of OR's stack; a tab goes back only when there is a page to go back to, so the
 * tap did nothing. The layout's own code is run here (tests/helpers/screen.ts); the taps are checked on the simulators.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as data from "../services/data";
import { screen } from "./helpers/screen";

/** The pages a tap on the OR tab asks for. `or`: the pages of OR's stack, the last in front; none before it is there. */
function tapped(or: string[] | undefined, front = "or"): string[] {
  const asked: string[] = [];
  const taps = new Set<() => void>();
  const tabs = ["today", "plan", "or", "log", "library"];
  const navigation = {
    addListener: (type: string, tap: () => void) => {
      assert.equal(type, "tabPress");
      taps.add(tap);
      return () => taps.delete(tap);
    },
    isFocused: () => front === "or",
    getState: () => ({
      index: tabs.indexOf(front),
      // Plan's stack holds one page that is not `index` too: only OR's counts.
      routes: tabs.map((name) => {
        const pages = name === "or" ? or : name === "plan" ? ["review"] : ["index"];
        return pages ? { name, state: { index: pages.length - 1, routes: pages.map((page) => ({ name: page })) } } : { name };
      }),
    }),
  };
  const router = { replace: (to: string) => void asked.push(to) };
  const view = screen("app/(tabs)/or/_layout.tsx", data, { "expo-router": { useNavigation: () => navigation, useRouter: () => router } }, true);
  view.draw();
  view.draw();
  assert.equal(taps.size, 1, "one listener, however often the stack is drawn");
  for (const tap of taps) tap();
  view.close();
  assert.equal(taps.size, 0, "none is left when the tabs close");
  return asked;
}

test("S-883: a tap on the OR tab opens OR's page where the first page of its stack is another one", () => {
  assert.deepEqual(tapped(["crisis/index"]), ["/(tabs)/or"], "the crisis list alone");
  assert.deepEqual(tapped(["crisis/[protocolId]"]), ["/(tabs)/or"], "a protocol opened by a link");
});

test("S-883: a tap on the OR tab changes nothing where iOS already goes back, on OR's own page, or from another tab", () => {
  assert.deepEqual(tapped(["index"]), []);
  assert.deepEqual(tapped(["index", "crisis/index"]), [], "iOS goes back to OR's page");
  assert.deepEqual(tapped(["crisis/index", "crisis/[protocolId]"]), [], "iOS goes back to the list; the next tap opens OR's page");
  assert.deepEqual(tapped(["crisis/index"], "today"), [], "coming from another tab shows OR as it was left");
  assert.deepEqual(tapped(undefined), [], "its stack is not there yet");
});
